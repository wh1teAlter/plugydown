import type { KnowledgeGraph } from './graph.js'
import type { Markdown, Section } from './markdown.js'
import type { PreviewInput, RuntimeRequest, RuntimeResponse, SectionDecision } from './protocol.js'
import type { JsonObject, JsonValue } from './stable-json.js'
import { checkConfirmations, selectDocumentIds } from './confirmation.js'
import { loadKnowledge } from './graph.js'
import { assertInPlace } from './in-place.js'
import { MarkdownIndex, parseMarkdown } from './markdown.js'
import { RuntimeFault, sha256 } from './protocol.js'
import { assertSourcePattern, decodeUtf8, fingerprintTree, MAX_MARKDOWN_BYTES, readLockOwner, readRegularBytes } from './repository.js'
import { projectPage, VIEW_VERSION } from './sections.js'
import { compactJson } from './stable-json.js'
import { reviewCandidatePath } from './transaction.js'

/** 只读取用户点名的普通 Markdown 文件，保留字节指纹。 */
async function externalDocuments(root: string, files: readonly string[]) {
  // 用户明确授权盘点的外部 Markdown。
  const documents = []
  for (const file of files) {
    assertSourcePattern(file)
    if (file.includes('*') || !/\.md$/i.test(file))
      throw new RuntimeFault('PREVIEW_PATH_INVALID', 'Provide exact repository-relative Markdown paths.')
    // 外部文件按原始字节参与计划绑定。
    const bytes = await readRegularBytes(root, file, MAX_MARKDOWN_BYTES)
    documents.push({ path: file, fingerprint: sha256(bytes), view: parseMarkdown(decodeUtf8(bytes, file)) })
  }
  return documents
}

/** 逐项记录出站和入站引用；域外文档只提供调用方事实。 */
async function references(root: string, graph: KnowledgeGraph, index: MarkdownIndex, ids: Set<string>, repository: boolean, external: Awaited<ReturnType<typeof externalDocuments>>): Promise<JsonObject[]> {
  // 域内出站与范围外入站的可审阅事实。
  const rows: JsonObject[] = []
  // 文档只在本次盘点中参与入链检查。
  const documents = [...graph.documents.values()].map(doc => ({ path: doc.path, view: index.view(doc), selected: ids.has(doc.id) }))
  for (const { path, view, selected } of [...documents, ...external.map(doc => ({ ...doc, selected: false }))]) {
    for (const link of view.links) {
      // 仅记录与目标范围有关的引用。
      const result = await index.resolve(root, path, link)
      // 目标文档已退役时无法匹配 ID。只在全仓盘点纳入明确指向 Context 的缺失入链。
      const retired = repository && result.reason === 'TARGET_MISSING' && typeof result.path === 'string' && result.path.startsWith('context/')
      if (selected || retired || (typeof result.targetDocumentId === 'string' && ids.has(result.targetDocumentId))) {
        const { path: targetPath, ...linkFacts } = result
        rows.push({ type: 'link', path, direction: selected ? 'outgoing' : 'incoming', ...linkFacts, ...(targetPath ? { targetPath } : {}) })
      }
    }
  }
  return rows
}

/** 比较直属内容，防止子节变化导致无关父节被计为重写。 */
function directHash(view: Markdown, section: Section): string {
  return sha256(view.bytes.subarray(section.startByte, section.directEndByte))
}

/** 只忽略 ATX 标题层级，链接、行内标记、Setext 下划线和标题后的原始字节均须保持。 */
function sameHeadingAndBody(before: Markdown, old: Section, after: Markdown, next: Section): boolean {
  /** AST 止点统一处理多行标题、CR、LF 及混合换行。 */
  function source(view: Markdown, section: Section): string {
    return view.bytes.toString('utf8', section.headingByte, section.headingEndByte).replace(/^( {0,3})#{1,6}(?=[ \t]|$)/, '$1#')
  }
  return source(before, old) === source(after, next)
    && before.bytes.subarray(old.headingEndByte, old.directEndByte).equals(after.bytes.subarray(next.headingEndByte, next.directEndByte))
}

/** 仅当旧节显式锚点与直属正文均无变化时自动匹配唯一目标节，免去样板映射。 */
function anchorPreservedTarget(before: Markdown, after: Markdown, old: Section): Section | undefined {
  if (!old.level || !old.anchors.length)
    return undefined
  // 所有旧显式标题锚点必须唯一且仍指向候选中的同一标题节。
  const targets = old.anchors.map(name => after.targets.get(name))
  const first = targets[0]
  if (!first || first === 'block' || targets.some(target => target !== first))
    return undefined
  if (old.blocks.some(block => after.targets.get(block.name) !== 'block'))
    return undefined
  return old.title === first.title && sameHeadingAndBody(before, old, after, first) ? first : undefined
}

/** 旧地址到候选地址的精确映射；未能证明不变时必须由角色解释去向。 */
function mappings(documentId: string, before: Markdown, after: Markdown, decisions: Map<string, SectionDecision>): JsonObject[] {
  // 每个旧节独立占一项审查记录。
  const rows: JsonObject[] = []
  // 候选临时地址不可与原文地址混用。
  const byId = new Map(after.sections.map(section => [section.sectionId, section]))
  for (const old of before.sections) {
    // 原始文档的快照内定位符。
    const from = old.sectionId
    // 按文档和节联合匹配去向。
    const key = `${documentId}/${from}`
    // 每条决定最多使用一次。
    const decision = decisions.get(key)
    decisions.delete(key)
    // 候选中同位置的节仍需比较内容。
    const same = byId.get(from)
    // 仅相同地址及相同直属字节可默认保留。
    const unchanged = same && directHash(before, old) === directHash(after, same)
    // 正文与标题未变且公开锚点仍唯一对应时自动视为保留或移动。
    const moved = !decision && !unchanged ? anchorPreservedTarget(before, after, old) : undefined
    // 需角色核实的去向显式标为 review。
    const action = decision?.action ?? (unchanged ? 'keep' : moved ? (moved.sectionId === from ? 'keep' : 'move') : 'review')
    // 一处旧内容可转移到多个候选位置。
    const to = decision?.to ?? (unchanged ? [from] : moved ? [`#${old.anchors[0]}`] : [])
    // 逐个核实候选目的地是否存在。
    const targets = to.map(address => address.startsWith('#') ? after.targets.get(address.slice(1)) : byId.get(address))
    // 标题别名及块地址均属公开入口。
    const names = [...old.anchors, ...old.blocks.map(block => block.name)]
    // 歧义、缺失及暂缓均阻止语义批准。
    const problems: string[] = []
    if (!targets.length || targets.some(target => !target || target === 'block'))
      problems.push('MAPPING_REQUIRED')
    if (action === 'defer')
      problems.push('CONFLICT_DEFERRED')
    for (const name of names) {
      // 原文地址类型决定保留条件。
      const prior = before.targets.get(name)
      // 仅同名且类型一致的真实目标可通过。
      const target = after.targets.get(name)
      if (prior === null || target === null)
        problems.push('ANCHOR_AMBIGUOUS')
      else if (!target || (prior === 'block' ? target !== 'block' : !targets.includes(target)))
        problems.push('PUBLIC_ADDRESS_CHANGED')
    }
    rows.push({
      type: 'mapping',
      documentId,
      from,
      title: old.title,
      anchors: names,
      bytes: old.directEndByte - old.startByte,
      action,
      to: [...to],
      reason: decision?.reason ?? (unchanged ? 'identical' : moved ? 'anchor-preserved' : 'trace-required'),
      problems: [...new Set(problems)],
      targets: targets.flatMap(target => target && target !== 'block' ? [target.sectionId] : []),
    })
  }
  return rows
}

/**
 * 只读盘点或复查候选，不自动推断任务、例外或语义批准。
 * @param root - 业务仓库根目录。
 * @param request - 已验证的范围、外部清单及可选候选绑定。
 * @returns 可分页的逐篇证据、影响、旧节映射、链接和冲突统计。
 * @throws 过期、并发、越权或无效输入时抛出 RuntimeFault。
 * @remarks 预览、校验前以及最终审阅时调用；不创建锁、候选或确认。
 */
export async function upgradePreview(root: string, request: RuntimeRequest): Promise<RuntimeResponse> {
  // 只读输入不授予编辑权限。
  const input = request.input as PreviewInput
  const { runId, scope, externalPaths } = input
  if (!runId && (await readLockOwner(root)).state !== 'absent')
    throw new RuntimeFault('PREVIEW_ACTIVE_RUN', 'An active transaction blocks live preview. Inspect it and stop unless recovery is authorized.')
  // 完整来源快照覆盖跨域前置和范围外调用方。
  const snapshot = await checkConfirmations(root)
  // 整树确认检查提供稳定的原始知识图。
  const live = snapshot.graph
  // 只对所选 ID 输出完整盘点。
  const ids = new Set(selectDocumentIds(live, scope))
  // 外部规则只读且不能作为候选写入目标。
  const external = await externalDocuments(root, externalPaths)
  // 计划绑定外部清单与原始字节。
  const externalFacts = external.map(({ path, fingerprint }) => ({ path, fingerprint }))
  // 旧文档视图独立于候选。
  const original = new MarkdownIndex(live)
  // 保留旧入口及全部已知调用方。
  const originalLinks = await references(root, live, original, ids, scope.kind === 'repository', external)
  // 范围、来源与引用共同约束本轮计划。
  const snapshotFingerprint = sha256(compactJson({
    upgradePreview: 1,
    version: VIEW_VERSION,
    scope: scope as JsonValue,
    snapshot: snapshot.snapshotFingerprint,
    externalFacts,
    originalLinks,
    issues: live.sourceIssues.map(issue => [issue.code, issue.documentId, issue.sourcePattern]),
  }))
  if (input.snapshotFingerprint && input.snapshotFingerprint !== snapshotFingerprint)
    throw new RuntimeFault('PLAN_STALE', 'Scope, document, link or evidence changed. Refresh the plan and review again.')
  // 候选路径只能从匹配的事务清单取得。
  const candidate = runId
    ? await loadKnowledge(root, await reviewCandidatePath(root, runId, scope, externalPaths), { sourcePolicy: 'formal-only' })
    : live
  if (runId)
    await assertInPlace(root, live, candidate, ids)
  // 候选链接只能在同一候选图中解析。
  const index = runId ? new MarkdownIndex(candidate) : original
  // 重新检查实际候选的所有相关入口。
  const links = runId ? await references(root, candidate, index, ids, scope.kind === 'repository', external) : originalLinks
  // 仅本次角色审查提供的去向，不持久化。
  const decisions = new Map<string, SectionDecision>()
  for (const decision of input.decisions ?? []) {
    // 一个旧节的多个目的地必须合在同一行。
    const key = `${decision.documentId}/${decision.from}`
    if (decisions.has(key))
      throw new RuntimeFault('MAPPING_DUPLICATE', 'Use one decision with all destinations per old section.')
    decisions.set(key, decision)
  }
  // 稳定顺序的逐项评审材料。
  const items: JsonObject[] = externalFacts.map(fact => ({ type: 'external', ...fact }))
  // 实际变化的正文篇数。
  let changed = 0
  // 机械检查阻断项数。
  let errors = 0
  // 非强制的可读性建议数。
  let suggestions = 0
  for (const documentId of ids) {
    // 原文是身份和公开地址的权威。
    const doc = live.documents.get(documentId)!
    // 待检查的对应候选文档。
    const next = candidate.documents.get(documentId)!
    // 旧节提供追踪起点。
    const before = original.view(doc)
    // 新节提供可定位的候选目的地。
    const after = index.view(next)
    // 来源状态来自完整确认检查。
    const source = snapshot.items.find(item => item.documentId === documentId)!
    // 来源不可用时不能假定证据已核实。
    const problems = live.sourceIssues.filter(issue => issue.documentId === documentId).map(issue => issue.code)
    if (source.sourceState !== 'ready' && !problems.length)
      problems.push('SOURCE_UNAVAILABLE')
    for (const [name, target] of after.targets) {
      if (target === null && !before.targets.has(name))
        problems.push('ANCHOR_AMBIGUOUS')
    }
    // 建议独立于确定性错误。
    const advice: string[] = []
    if (doc.kind === 'domain' && [...live.documents.values()].some(other => other.domain === doc.domain && other.id !== doc.id)
      && !links.some(link => link.path === doc.path && link.kind === 'document-fragment')) {
      advice.push('REVIEW_TASK_ROUTES')
    }
    if (after.sections.length > 1 && after.sections.some(section => section.level && !section.anchors.length && section.parent))
      advice.push('CONSIDER_STABLE_ADDRESSES')
    // 按原始字节统计，不能用内容指纹掩盖空白变化。
    const modified = !before.bytes.equals(after.bytes)
    if (modified)
      changed++
    // 完整性检查覆盖前言和所有旧节。
    const rows = mappings(documentId, before, after, decisions)
    errors += problems.length + rows.filter(row => (row.problems as string[]).length).length
    suggestions += advice.length
    items.push({
      type: 'document',
      documentId,
      path: doc.path,
      modified,
      confirmationState: source.confirmationState,
      sourcePaths: [...doc.codePaths],
      requires: [...doc.relations.requires],
      related: [...doc.relations.related],
      beforeBytes: before.bytes.length,
      afterBytes: after.bytes.length,
      estimatedTokens: Math.ceil(after.bytes.length / 3),
      beforeHash: sha256(before.bytes),
      afterHash: sha256(after.bytes),
      problems,
      advice,
    })
    for (const row of rows)
      items.push(row)
    if (modified) {
      for (const { sectionId, title, anchors, startByte, directEndByte } of after.sections)
        items.push({ type: 'destination', documentId, sectionId, title, anchors, startByte, directEndByte })
    }
  }
  if (decisions.size)
    throw new RuntimeFault('MAPPING_UNKNOWN', 'Unknown or out-of-scope old section.')
  for (const doc of live.documents.values()) {
    for (const relation of ['requires', 'related'] as const) {
      for (const target of doc.relations[relation]) {
        if (!ids.has(doc.id) && ids.has(target))
          items.push({ type: 'caller', documentId: doc.id, path: doc.path, relation, targetDocumentId: target })
      }
    }
  }
  for (const link of links) {
    if (link.kind === 'unresolved')
      errors++
    items.push(link)
  }
  // 在返回前重新核验，避免把并发变动混成同一次审查。
  if (await fingerprintTree(root, candidate.contextPath) !== candidate.contextFingerprint
    || (await checkConfirmations(root)).snapshotFingerprint !== snapshot.snapshotFingerprint
    || compactJson((await externalDocuments(root, externalPaths)).map(({ path, fingerprint }) => ({ path, fingerprint }))) !== compactJson(externalFacts)) {
    throw new RuntimeFault('PLAN_STALE', 'Inputs changed during preview. Refresh and review again.')
  }
  return projectPage(request, {
    contextFingerprint: live.contextFingerprint!,
    snapshotFingerprint,
    ...(runId ? { candidateFingerprint: candidate.contextFingerprint! } : {}),
    summary: { documents: ids.size, changed, errors, suggestions },
  }, items)
}
