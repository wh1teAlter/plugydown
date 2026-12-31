import type { ContextDocument } from './document.js'
import type { KnowledgeGraph } from './graph.js'
import type { Markdown, Section } from './markdown.js'
import type { AuthoringPolicy, Diagnostic, Scope, TransactionCommand } from './protocol.js'
import type { JsonObject } from './stable-json.js'
import { selectDocumentIds } from './confirmation.js'
import { assertInPlace, preservesAddresses } from './in-place.js'
import { MarkdownIndex } from './markdown.js'
import { diagnostic, RuntimeFault, sha256 } from './protocol.js'
import { compactJson, compareCodeUnits } from './stable-json.js'
import { PLACEHOLDER_DESCRIPTION, PLACEHOLDER_TITLE, REPOSITORY_GUIDE, REQUIRED_SECTIONS } from './templates.js'

// 跨文档重复片段检出的最小共享十词片段数。
export const MIN_SHARED_SHINGLES = 8
// 跳过在过多文档中普遍出现的模板短语，避免倒排组合放大。
const MAX_SHINGLE_DOCS = 50
// 提醒消息中直接列出的重叠文档上限，其余折叠计数。
const MAX_REPORTED_PEERS = 5

/** 跨文档内容重叠事实，供结构复核提醒与增长候选共用。 */
export interface DocumentOverlap {
  /** 按码元升序排列的两篇重叠文档身份。 */
  readonly pair: readonly [string, string]
  /** 共享的十词正文片段数量。 */
  readonly sharedShingles: number
  /** 共享的长代码块数量（归一化后至少 80 UTF-8 字节）。 */
  readonly sharedCodeBlocks: number
}

/** 诊断中的目标摘要用于区分存量与新增问题，避免暴露外部链接。 */
interface Finding extends JsonObject {
  documentId: string
  path: string
  code: string
  severity: 'error' | 'warning'
  anchor: string
  /** 相对原始正文的 UTF-8 字节偏移，缺失位置记为零。 */
  startByte: number
  message: string
  targetKey: string
  /** 能确定目标身份的任务入口错误，同时影响该目标的局部检查。 */
  targetDocumentId?: string
}

/** 取唯一的二级显式标题，段落和歧义目标不能代替必需章节。 */
function heading(view: Markdown, name: string): Section | undefined {
  const hit = view.targets.get(name)
  return hit && hit !== 'block' && hit.level === 2 && hit.title ? hit : undefined
}

/** 从有序正文偏移定位首个直属内容，避免逐条路由扫描全文。 */
function hasAnswer(view: Markdown, section: Section): boolean {
  let low = 0
  let high = view.content.length
  while (low < high) {
    const mid = (low + high) >>> 1
    if (view.content[mid]! < section.headingByte)
      low = mid + 1
    else
      high = mid
  }
  return low < view.content.length && view.content[low]! < section.directEndByte
}

/** 诊断只返回仓库相对地址与稳定的修改提示。 */
function issue(doc: ContextDocument, code: string, message: string, anchor = '', startByte = 0, target = ''): Finding {
  return {
    documentId: doc.id,
    path: doc.path,
    code: `AUTHORING_${code}`,
    severity: code.startsWith('REVIEW_') ? 'warning' : 'error',
    message,
    anchor,
    startByte,
    targetKey: sha256(target),
  }
}

/**
 * 校验类型模板、直属内容与公开锚点，不读取业务源码或推断语义。
 * @param doc - 当前快照文档。
 * @param view - 带正文偏移的 Markdown 派生视图。
 * @returns 检索结构缺口与可选范围建议，空列表只说明本篇通过结构检查。
 * @throws 输入已解析，正常情况下不抛出异常。
 * @remarks 供启动初筛、独立检查和候选校验共同使用。
 */
export function sectionFindings(doc: ContextDocument, view: Markdown): Finding[] {
  // 单篇诊断，真实作用范围另外检查。
  const issues: Finding[] = []
  if (doc.description === PLACEHOLDER_DESCRIPTION)
    issues.push(issue(doc, 'DESCRIPTION_PLACEHOLDER', 'Replace the template description with a routing summary.'))
  const [first] = view.sections
  if (!first?.title || first.title === PLACEHOLDER_TITLE || /^(?:todo|tbd)$/i.test(first.title)
    || first.level !== 1 || view.sections.some(s => s !== first && s.level === 1)
    || !view.content.some(offset => offset >= first.headingByte && offset < first.directEndByte)) {
    issues.push(issue(doc, 'TITLE_INVALID', 'Start with one non-placeholder H1 and give a direct answer before the next heading.'))
  }
  // 任意显式锚点重名都会破坏稳定定位。
  const ambiguous = new Set<string>()
  for (const [name, target] of view.targets) {
    if (target === null) {
      ambiguous.add(name)
      issues.push(issue(doc, 'ANCHOR_AMBIGUOUS', 'Resolve duplicate anchor definitions.', name))
    }
  }
  // 必需角色不能共用标题或借子节内容充数。自定义标题、别名和额外业务章节不参与排序。
  let previous = -1
  for (const [anchor] of REQUIRED_SECTIONS[doc.kind]) {
    if (ambiguous.has(anchor))
      continue
    const section = heading(view, anchor)
    if (!section) {
      issues.push(issue(doc, 'SECTION_MISSING', 'Attach the required anchor to a distinct H2.', anchor))
      continue
    }
    if (section.startByte <= previous)
      issues.push(issue(doc, 'SECTION_ORDER', 'Use distinct H2 sections in template order.', anchor, section.startByte))
    previous = Math.max(previous, section.startByte)
    if (!hasAnswer(view, section))
      issues.push(issue(doc, 'SECTION_EMPTY', 'Give a direct answer before the next heading. A filled table or list is sufficient.', anchor, section.startByte))
  }
  // 全仓指南允许放在任意位置，但必须独占领域中的二级标题。
  if (view.targets.has(REPOSITORY_GUIDE) && !ambiguous.has(REPOSITORY_GUIDE)) {
    const guide = heading(view, REPOSITORY_GUIDE)
    if (doc.kind !== 'domain' || !guide || REQUIRED_SECTIONS.domain.some(([name]) => view.targets.get(name) === guide))
      issues.push(issue(doc, 'GUIDE_INVALID', 'Place the repository guide on its own Domain H2.', REPOSITORY_GUIDE))
    else if (!hasAnswer(view, guide))
      issues.push(issue(doc, 'SECTION_EMPTY', 'Give the shared development checks or link to their instructions here.', REPOSITORY_GUIDE, guide.startByte))
  }
  if (doc.relations.requires.length > 4 || doc.codePaths.some(p => p.endsWith('/**')))
    issues.push(issue(doc, 'REVIEW_SCOPE', 'Review broad code.paths coverage or the number of requires entries.'))
  return issues
}

/**
 * 利用倒排索引在当前知识图中检出跨文档重复的正文片段与长代码块。
 * @param graph - 当前正式或候选知识图。
 * @param index - 启用了正文画像的 Markdown 解析缓存。
 * @returns 按文档对稳定排序的重叠事实列表，不可解析的文档安全跳过。
 * @throws 非 Markdown 解析类的意外错误继续传播。
 * @remarks 供只读规范检查与增长分析复用，不修改文件或阻断提交。
 */
export function findDocumentOverlaps(graph: KnowledgeGraph, index: MarkdownIndex): readonly DocumentOverlap[] {
  // 正文十词片段到文档身份列表的倒排索引。
  const shingleOwners = new Map<string, string[]>()
  // 归一化长代码块到文档身份列表的倒排索引。
  const codeOwners = new Map<string, string[]>()

  for (const id of [...graph.documents.keys()].sort(compareCodeUnits)) {
    // 当前参与倒排建索引的文档。
    const doc = graph.documents.get(id)!
    let view: Markdown
    try {
      view = index.view(doc)
    }
    catch (error) {
      if (error instanceof RuntimeFault && error.code === 'MARKDOWN_PARSE_FAILED')
        continue
      throw error
    }
    if (!view.profile)
      continue
    for (const shingle of view.profile.proseShingles) {
      const owners = shingleOwners.get(shingle)
      if (owners)
        owners.push(id)
      else
        shingleOwners.set(shingle, [id])
    }
    for (const block of view.profile.codeBlocks) {
      const owners = codeOwners.get(block)
      if (owners)
        owners.push(id)
      else
        codeOwners.set(block, [id])
    }
  }

  // 按有序文档对聚合的共享正文片段和长代码块计数。
  const counts = new Map<string, { pair: readonly [string, string], sharedShingles: number, sharedCodeBlocks: number }>()
  /** 为一组有序文档身份登记两两共享计数。 */
  const record = (owners: readonly string[], field: 'sharedShingles' | 'sharedCodeBlocks'): void => {
    if (owners.length < 2 || owners.length > MAX_SHINGLE_DOCS)
      return
    for (let left = 0; left < owners.length; left++) {
      for (let right = left + 1; right < owners.length; right++) {
        const pair: readonly [string, string] = [owners[left]!, owners[right]!]
        const key = `${pair[0]}\0${pair[1]}`
        const entry = counts.get(key)
        if (entry) {
          entry[field]++
        }
        else {
          counts.set(key, {
            pair,
            sharedShingles: field === 'sharedShingles' ? 1 : 0,
            sharedCodeBlocks: field === 'sharedCodeBlocks' ? 1 : 0,
          })
        }
      }
    }
  }

  for (const owners of shingleOwners.values())
    record(owners, 'sharedShingles')
  for (const owners of codeOwners.values())
    record(owners, 'sharedCodeBlocks')

  return [...counts.values()]
    .filter(item => item.sharedShingles >= MIN_SHARED_SHINGLES || item.sharedCodeBlocks > 0)
    .sort((left, right) => compareCodeUnits(left.pair[0], right.pair[0]) || compareCodeUnits(left.pair[1], right.pair[1]))
}

/** 逐个解析链接，不递归跟随文档或加载远端。 */
async function inspectLinks(root: string, graph: KnowledgeGraph, index: MarkdownIndex, doc: ContextDocument, view: Markdown, findings: Finding[]) {
  // 只有任务子树中的显式、唯一标题链接可以覆盖子文档。
  const tasks = doc.kind === 'domain' ? heading(view, 'ctx-tasks') : undefined
  // 标题链接最终命中的文档身份。
  const reached = new Set<string>()
  // 保留历史入口的导航事实，避免把有效的旧路由误报为完全不可达。
  const linked = new Set<string>()
  // 纳入快照的解析事实包含外部目标的摘要，不返回其原文。
  const facts: JsonObject[] = []
  for (const link of view.links) {
    const result = await index.resolve(root, doc.path, link)
    facts.push(result)
    // 按子树字节范围限制任务路由，普通章节链接不替代入口。
    const inTasks = tasks && link.startByte >= tasks.startByte && link.startByte < tasks.endByte
    if (!inTasks && doc.kind === 'domain' && result.targetType === 'anchor' && typeof result.targetDocumentId === 'string')
      linked.add(result.targetDocumentId)
    // 分开记录入口所在文档和实际受影响的子文档。
    let failure: Finding | undefined
    if (result.kind === 'unresolved' || (inTasks && result.targetDocumentId && (result.targetType !== 'anchor' || (result.targetDocumentId === doc.id && result.targetSectionId === tasks?.sectionId)))) {
      failure = issue(doc, 'ROUTE_UNRESOLVED', 'Fix the reference or link to a unique explicit answer heading.', inTasks ? 'ctx-tasks' : '', link.startByte, link.href)
    }
    else if (inTasks && typeof result.targetDocumentId === 'string') {
      // 路由即使命中真实锚点也可能只指向 TODO 或空标题。
      const targetView = index.view(graph.documents.get(result.targetDocumentId)!)
      // 使用已解码一次的片段，避免把标题推断当作显式地址。
      const answer = targetView.targets.get(String(result.fragment))
      if (answer && answer !== 'block' && answer.title && hasAnswer(targetView, answer))
        reached.add(result.targetDocumentId)
      else
        failure = issue(doc, 'ROUTE_EMPTY', 'Route to a heading with a direct answer.', 'ctx-tasks', link.startByte, link.href)
    }
    if (failure) {
      if (inTasks && typeof result.targetDocumentId === 'string' && graph.documents.get(result.targetDocumentId)?.domain === doc.id)
        failure.targetDocumentId = result.targetDocumentId
      findings.push(failure)
    }
  }
  return { reached, linked, fingerprint: sha256(compactJson(facts)) }
}

/**
 * 检查范围内的完整文档以及它们所属的任务入口。
 * @param root - 业务根目录。
 * @param graph - 正式或候选知识快照。
 * @param ids - 本次实际检查的文档身份。
 * @param repository - 是否检查全仓唯一开发入口。
 * @returns 覆盖摘要、逐篇结果与独立的问题行。
 * @throws 文件系统读取失败时传播可诊断的错误。
 * @remarks 不创建持久化索引，所有链接只在当前图内求值。
 */
export async function inspectWriting(root: string, graph: KnowledgeGraph, ids: readonly string[], repository: boolean) {
  const index = new MarkdownIndex(graph, true)
  // 额外读取的域只用于路由，不扩大查询或写入范围。
  const selected = new Set(ids)
  // 计算路由所需的域入口也要解析，但不计入文档总数。
  const examined = new Set([...ids, ...ids.map(id => graph.documents.get(id)!.domain)])
  const findings: Finding[] = []
  const documents: JsonObject[] = []
  // 只在全仓模式下判断全局入口是否唯一。
  const guides: ContextDocument[] = []
  // 按域复用显式任务入口和其他历史链接。
  const routes = new Map<string, Awaited<ReturnType<typeof inspectLinks>>>()
  // 不可解析的文档及依赖其入口的文档不能计为已检查。
  const unverified = new Set<string>()
  // 链接解析事实参与检查快照，不纳入确认记录。
  const evidence: string[] = []
  for (const id of [...examined].sort(compareCodeUnits)) {
    const doc = graph.documents.get(id)!
    try {
      const view = index.view(doc)
      if (doc.kind === 'domain' && heading(view, REPOSITORY_GUIDE))
        guides.push(doc)
      const current = sectionFindings(doc, view)
      const links = await inspectLinks(root, graph, index, doc, view, current)
      if (doc.kind === 'domain')
        routes.set(id, links)
      evidence.push(links.fingerprint)
      for (const item of current) {
        if (selected.has(id) || (item.targetDocumentId && selected.has(item.targetDocumentId)))
          findings.push(item)
      }
    }
    catch (error) {
      if (!(error instanceof RuntimeFault) || error.code !== 'MARKDOWN_PARSE_FAILED')
        throw error
      unverified.add(id)
      if (selected.has(id))
        findings.push(issue(doc, 'PARSE_FAILED', 'Review unparseable Markdown before proceeding.'))
    }
  }
  // 选择入口本身时也必须能发现漏掉的子文档，但只计入入口自身的覆盖结果。
  for (const doc of graph.documents.values()) {
    if (doc.kind === 'domain' || (!selected.has(doc.id) && !selected.has(doc.domain)))
      continue
    const route = routes.get(doc.domain)
    if (route?.reached.has(doc.id))
      continue
    if (unverified.has(doc.domain) && selected.has(doc.id))
      unverified.add(doc.id)
    // 单独检查域入口时，把缺口记在选中的域上。
    const owner = selected.has(doc.id) ? doc : graph.documents.get(doc.domain)!
    const target = owner === doc ? '' : doc.id
    const outside = route?.linked.has(doc.id)
    const guidance = outside
      ? 'Keep the existing link. Add a route under ctx-tasks to an explicit heading with a direct answer.'
      : 'Link from ctx-tasks to an explicit heading with a direct answer.'
    findings.push(issue(owner, outside ? 'ROUTE_OUTSIDE_TASKS' : 'DOCUMENT_UNREACHABLE', [target, guidance].filter(Boolean).join(' '), 'ctx-tasks', 0, target))
  }
  // 跨文档重复片段提示只对选定文档发出非阻断提醒，不扩大检查计数或写入授权。
  const peerOverlaps = new Map<string, string[]>()
  for (const overlap of findDocumentOverlaps(graph, index)) {
    const [left, right] = overlap.pair
    if (selected.has(left)) {
      const list = peerOverlaps.get(left) ?? []
      list.push(right)
      peerOverlaps.set(left, list)
    }
    if (selected.has(right)) {
      const list = peerOverlaps.get(right) ?? []
      list.push(left)
      peerOverlaps.set(right, list)
    }
  }
  for (const [id, peers] of peerOverlaps) {
    // 按码元排序保证提醒文案与目标摘要完全确定。
    const sorted = [...new Set(peers)].sort(compareCodeUnits)
    // 展示前若干重叠文档并在超出时折叠计数。
    const preview = sorted.slice(0, MAX_REPORTED_PEERS).join(', ')
      + (sorted.length > MAX_REPORTED_PEERS ? ` (+${sorted.length - MAX_REPORTED_PEERS} more)` : '')
    findings.push(issue(
      graph.documents.get(id)!,
      'REVIEW_DUPLICATION',
      `Text or code overlaps with ${preview}. Check whether these documents repeat the same claim.`,
      '',
      0,
      sorted.join(','),
    ))
  }
  // 全仓入口缺失归入独立问题，避免随机挑选责任域。
  if (repository && guides.length !== 1) {
    const missing = guides.length === 0
    findings.push({
      documentId: '',
      path: 'context',
      anchor: 'ctx-repo-guide',
      startByte: 0,
      targetKey: sha256(guides.map(doc => doc.id).join(',')),
      code: missing ? 'AUTHORING_REPOSITORY_GUIDE_MISSING' : 'AUTHORING_REPOSITORY_GUIDE_DUPLICATE',
      severity: 'error',
      message: 'Designate exactly one domain as the repository development guide.',
    })
  }
  findings.sort((a, b) => compareCodeUnits(a.documentId, b.documentId) || a.startByte - b.startByte || compareCodeUnits(a.code, b.code) || compareCodeUnits(a.anchor, b.anchor))
  const errors = findings.filter(row => row.severity === 'error')
  // 每篇最多计数一次，全局缺口单列。
  const affected = new Set(errors.flatMap(row => row.targetDocumentId ? [row.documentId, row.targetDocumentId] : [row.documentId]))
  let conforming = 0
  let unchecked = 0
  for (const id of ids) {
    const doc = graph.documents.get(id)!
    const state = unverified.has(id) ? 'unverified' : affected.has(id) ? 'needs_upgrade' : 'conforming'
    if (state === 'conforming')
      conforming++
    if (state === 'unverified')
      unchecked++
    documents.push({ type: 'document', documentId: id, path: doc.path, state })
  }
  // 即便分批达标，依然不能据此推断全仓已完成。
  const scopeStatus = unchecked || !ids.length ? 'unknown' : !errors.length ? 'current' : conforming ? 'partial' : 'upgrade_available'
  const summary = {
    documents: ids.length,
    conforming,
    needsUpgrade: ids.length - unchecked - conforming,
    unverified: unchecked,
    errors: errors.length,
    advice: findings.length - errors.length,
    scopeStatus,
    repositoryStatus: repository ? scopeStatus : 'unchecked',
  }
  return { summary, documents, findings, errors, index, linksFingerprint: sha256(compactJson(evidence)) }
}

/** 仅按稳定身份、角色和目标归并问题，不依赖行号。 */
function identity(issue: Finding): string {
  return compactJson([issue.documentId, issue.code, issue.anchor, issue.targetKey])
}

/**
 * 按事务冻结的策略决定哪些结构缺口阻止本次发布。
 * @param root - 业务根目录。
 * @param live - 原始正式树。
 * @param candidate - 完整候选。
 * @param policy - 开始时冻结的写作规则，旧请求不启用。
 * @param scope - 冻结的选区。
 * @param command - 区分普通更新与获准合并文档的 Prune。
 * @returns 需要交还编写者的阻断诊断，存量缺口由只读检查完整报告。
 * @throws 候选读取失败或范围不合法时停止校验。
 * @remarks 候选派生前、重读后与切换前均调用。
 */
export async function authoringIssues(root: string, live: KnowledgeGraph, candidate: KnowledgeGraph, policy: AuthoringPolicy | undefined, scope: Scope, command: TransactionCommand): Promise<Diagnostic[]> {
  if (!policy)
    return []
  // 升级覆盖选区全部文档，维护只阻止新增缺口和已有知识退化。
  const selected = policy.policy === 'upgrade' ? new Set(selectDocumentIds(live, scope)) : new Set<string>()
  if (policy.policy === 'upgrade')
    await assertInPlace(root, live, candidate, selected, true)
  const after = await inspectWriting(root, candidate, [...candidate.documents.keys()].sort(compareCodeUnits), true)
  // 只有整仓严格采用才要求无存量问题。
  const strict = policy.policy === 'init' || (policy.policy === 'upgrade' && scope.kind === 'repository')
  // 已存在的同类问题按出现次数抵扣，不能用同名旧问题掩盖新增断链。
  const retained = new Map<string, number>()
  if (!strict && after.errors.length) {
    const before = await inspectWriting(root, live, [...live.documents.keys()].sort(compareCodeUnits), true)
    for (const item of before.errors) {
      const key = identity(item)
      retained.set(key, (retained.get(key) ?? 0) + 1)
    }
  }
  // 仅阻断需要修正的候选，不将旧文档建议转成通用图错误。
  const blockers: Diagnostic[] = []
  for (const item of after.errors) {
    const key = identity(item)
    const remaining = retained.get(key) ?? 0
    // 选中域入口也要处理其任务路由，域外既有问题不扩大授权。
    const route = item.code === 'AUTHORING_DOCUMENT_UNREACHABLE' || item.code === 'AUTHORING_ROUTE_OUTSIDE_TASKS'
    const required = selected.has(item.documentId)
      || (item.targetDocumentId && selected.has(item.targetDocumentId))
      || (route && selected.has(candidate.documents.get(item.documentId)?.domain ?? ''))
    if (remaining > 0 && !required) {
      retained.set(key, remaining - 1)
      continue
    }
    blockers.push(diagnostic(item.code, [item.anchor, item.message].filter(Boolean).join(' '), 'error', item.path))
  }
  // 普通更新保留无人引用的历史入口，显式合并与退役交给 Prune。
  if (policy.policy === 'maintain' && command === 'update') {
    // 只解析正文或路径发生变化的旧文档。
    const prior = new MarkdownIndex(live)
    for (const doc of live.documents.values()) {
      const next = candidate.documents.get(doc.id)
      if (next?.path === doc.path && next.rawBody === doc.rawBody)
        continue
      // 改名或删除会让原文件上的全部旧地址失效。
      const updated = next?.path === doc.path ? after.index.view(next) : undefined
      if (!preservesAddresses(prior.view(doc), updated, false))
        blockers.push(diagnostic('PUBLIC_ADDRESS_CHANGED', 'Preserve published anchors or review their retirement through Prune.', 'error', doc.path))
    }
  }
  return blockers
}
