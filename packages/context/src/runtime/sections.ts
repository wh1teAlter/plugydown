import type { Markdown, Section } from './markdown.js'
import type { CursorPosition, RuntimeRequest, RuntimeResponse, SectionInput } from './protocol.js'
import type { JsonObject, JsonValue } from './stable-json.js'
import { Buffer } from 'node:buffer'
import { loadKnowledge } from './graph.js'
import { MarkdownIndex } from './markdown.js'
import { decodeCursor, encodeCursor, estimateTokens, paginate, resolvedBudget, RuntimeFault, runtimeResponse, sha256 } from './protocol.js'
import { fingerprintTree } from './repository.js'
import { compactJson, stableJson } from './stable-json.js'

// 仅派生视图绑定当前发布版本；不参与旧游标、确认或持久化格式。
declare const __CONTEXT_VIEW_VERSION__: string
// AAPlugin 与测试使用相同构建输入。
export const VIEW_VERSION = __CONTEXT_VIEW_VERSION__

/**
 * 使用正式协议封套分页，任何一项和游标都计入真实返回成本。
 * @param request - 已校验请求。
 * @param metadata - 每一页必须具备的快照及投影元数据。
 * @param items - 依原始顺序排列的完整语义单元。
 * @returns 可推进的结果页，空结果为成功。
 * @throws 游标无效或单项过大时返回带操作指引的故障。
 * @remarks 只读章节与升级查询在返回结果前调用。
 */
export function projectPage(request: RuntimeRequest, metadata: JsonObject & { contextFingerprint: string }, items: JsonObject[]): RuntimeResponse {
  const { capability, input } = request
  // 对完整响应施加本次预算。
  const budget = resolvedBudget(request)
  // 绑定投影版本、精确输入、预算及文件链接的实际解析结果。
  const state = sha256(compactJson({ version: VIEW_VERSION, metadata, budget: { ...budget }, items }))
  // 游标通过校验后才允许选取结果。
  const position = decodeCursor(request.cursor, capability, input, metadata.contextFingerprint, state)
  if (request.cursor && (position.itemOffset === 0 || position.itemOffset >= items.length))
    throw new RuntimeFault('CURSOR_INVALID', 'Refresh the query. Cursor does not point to a remaining item.')
  /** 将下一个完整条目绑定到当前快照。 */
  const cursor = (next: CursorPosition): string => encodeCursor(capability, input, metadata.contextFingerprint, state, next)
  /** 构造实际传输封套，预算包含覆盖信息和下一步提示。 */
  const response = (page: readonly JsonObject[], token?: string): RuntimeResponse => runtimeResponse(capability, token ? 'incomplete' : 'success', {
    data: { ...metadata, items: [...page], total: items.length, offset: position.itemOffset, ...(token ? { nextAction: 'continue' } : {}) },
    ...(token ? { cursor: token } : {}),
  })
  try {
    // 保留完整条目的最大可推进页面。
    const page = paginate(items, position, budget, { response, cursor })
    return response(page.items, page.nextPosition ? cursor(page.nextPosition) : undefined)
  }
  catch (error) {
    if (!(error instanceof RuntimeFault) || !['BUDGET_TOO_SMALL', 'RESULT_ITEM_TOO_LARGE'].includes(error.code))
      throw error
    const next = position.itemOffset + 1
    // 构造真实的单项封套，准确报告下次所需预算。
    const single = response(items.slice(position.itemOffset, next), next < items.length ? cursor({ itemOffset: next }) : undefined) as unknown as JsonValue
    // 过大的子树可优先尝试直属内容。
    const hint = capability === 'section.read' ? 'Try direct mode or child IDs from document.outline. For oversized leaves use frontier.query.' : 'Narrow the selection or increase budget within hard limits.'
    throw new RuntimeFault(error.code, `Item ${position.itemOffset} needs ${Buffer.byteLength(stableJson(single))} bytes and ${estimateTokens(single)} estimated tokens including envelope. ${hint}`)
  }
}

/** 标题的紧凑导航投影。 */
function outline(section: Section): JsonObject {
  const { sectionId, level, title, anchors, startByte, headingByte, directEndByte, endByte, blocks } = section
  return {
    sectionId,
    level,
    title,
    anchors,
    startByte,
    headingByte,
    directEndByte,
    endByte,
    estimatedTokens: Math.ceil((endByte - startByte) / 3),
    ...(section.parent ? { parentId: section.parent.sectionId } : {}),
    ...(blocks.length ? { blockAnchors: blocks } : {}),
  }
}

/** 选择当前快照的完整区间，依文档顺序消除别名和父子覆盖。 */
function select(view: Markdown, input: SectionInput): { section: Section, matchedBy: string, endByte: number }[] {
  // 文档内同一节只能命中一次。
  const hits = new Map<Section, string>()
  // 临时地址只对当前视图有效。
  const ids = new Map(view.sections.map(section => [section.sectionId, section]))
  for (const id of input.sectionIds ?? []) {
    // 按快照内地址定位，拒绝部分成功。
    const section = ids.get(id)
    if (!section)
      throw new RuntimeFault('SECTION_NOT_FOUND', 'Refresh document.outline and select an existing sectionId.')
    hits.set(section, 'sectionId')
  }
  for (const anchor of input.anchors ?? []) {
    // 显式名称可能指向块或存在歧义。
    const target = view.targets.get(anchor)
    if (target === 'block')
      throw new RuntimeFault('ANCHOR_NOT_HEADING', 'Block anchor. See blockAnchors in document.outline and select its containing sectionId.')
    if (target === null)
      throw new RuntimeFault('ANCHOR_AMBIGUOUS', 'Duplicate explicit anchor. Resolve the ambiguity before selection.')
    if (!target)
      throw new RuntimeFault('ANCHOR_NOT_FOUND', 'Unknown explicit anchor. Refresh document.outline.')
    hits.set(target, target.anchors[0] === anchor ? 'anchor' : 'alias')
  }
  // 按原文排序的互不重叠区间。
  const result = []
  // 上一命中区间的右端字节位置。
  let covered = 0
  for (const section of view.sections) {
    // 记录调用者使用的定位方式。
    const matchedBy = hits.get(section)
    if (matchedBy && section.startByte >= covered) {
      covered = input.mode === 'direct' ? section.directEndByte : section.endByte
      result.push({ section, matchedBy, endByte: covered })
    }
  }
  return result
}

/**
 * 从 Document 选择只读派生视图，保持原始字节和确定顺序。
 * @param root - 业务仓库根目录。
 * @param request - 已校验的章节请求。
 * @returns 轻量目录、完整区间或出站引用页。
 * @throws 结构、文档、地址、旧快照或预算错误时抛出 RuntimeFault。
 * @remarks 只读分派阶段，不修改正式知识或确认记录。
 */
export async function sectionQuery(root: string, request: RuntimeRequest): Promise<RuntimeResponse> {
  // 由入口严格校验过的章节参数。
  const input = request.input as SectionInput
  // 普通读取只需要正式树，无需展开源码。
  const graph = await loadKnowledge(root, undefined, { sourcePolicy: 'formal-only' })
  if (graph.formalState !== 'ready' || !graph.contextFingerprint)
    throw new RuntimeFault(graph.issues[0]?.code ?? 'CONTEXT_NOT_READY', 'Inspect Context before reading sections.')
  // 整树变动会使原有引用失效。
  const contextFingerprint = graph.contextFingerprint
  // 本次投影的唯一正文所有者。
  const documentId = input.documentId
  // 跨能力共享文档快照，临时地址不能跨版本使用。
  const snapshotFingerprint = sha256(compactJson({ sections: 1, version: VIEW_VERSION, documentId, contextFingerprint }))
  if (input.snapshotFingerprint && input.snapshotFingerprint !== snapshotFingerprint)
    throw new RuntimeFault('SNAPSHOT_STALE', 'Refresh document.outline for the current Document and retry.')
  // 选择缺失必须明确报错。
  const doc = graph.documents.get(documentId)
  if (!doc)
    throw new RuntimeFault('DOCUMENT_NOT_FOUND', 'Unknown Document ID.')
  // 单请求复用关联文档视图。
  const index = new MarkdownIndex(graph)
  // 原文字节和派生标题共享同一快照。
  const view = index.view(doc)
  // 每页保留前置和可选关联，省略完整来源清单。
  const metadata = {
    documentId,
    contextFingerprint,
    snapshotFingerprint,
    bodyBytes: view.bytes.length,
    requires: [...doc.relations.requires],
    related: [...doc.relations.related],
  }
  // 目录、章节或引用共用的完整条目流。
  const items: JsonObject[] = []
  if (request.capability === 'document.outline') {
    for (const section of view.sections) {
      // 同时报告段落锚点与标题锚点间的名称冲突。
      const ambiguous = [...section.anchors, ...section.blocks.map(block => block.name)].filter(name => view.targets.get(name) === null)
      items.push({ ...outline(section), ...(ambiguous.length ? { ambiguousAnchors: ambiguous } : {}) })
    }
  }
  else {
    // 去除重复区间后的读取计划。
    const selected = select(view, input)
    // 直属模式下显式选择的子节不再计为遗漏。
    const loaded = new Set(selected.map(hit => hit.section))
    let linkIndex = 0
    for (const { section, matchedBy, endByte } of selected) {
      const { sectionId, startByte } = section
      // 可追读的本地片段入口。
      const links = []
      while (linkIndex < view.links.length && view.links[linkIndex]!.startByte < endByte) {
        // 只处理命中区间内的引用。
        const link = view.links[linkIndex++]!
        if (link.startByte < startByte)
          continue
        if (request.capability === 'section.references')
          items.push({ sectionId, ...await index.resolve(root, doc.path, link) })
        else if (link.href.includes('#') && !/^(?:[a-z][\w+.-]*:|\/\/)/i.test(link.href))
          links.push(link.href)
      }
      if (request.capability === 'section.read') {
        // 从根标题到实际命中的层级。
        const titlePath = []
        for (let node: Section | undefined = section; node; node = node.parent)
          titlePath.unshift(node.title)
        // 未显式选择的直接子节可按快照继续读取。
        const omitted = input.mode === 'direct' ? section.children.filter(child => !loaded.has(child)).map(child => child.sectionId) : []
        items.push({
          sectionId,
          startByte,
          endByte,
          titlePath,
          matchedBy,
          includesChildren: endByte > section.directEndByte,
          omittedChildren: omitted,
          fragmentLinks: [...new Set(links)],
          text: view.bytes.subarray(startByte, endByte).toString(),
        })
      }
    }
  }
  if (await fingerprintTree(root, graph.contextPath) !== contextFingerprint)
    throw new RuntimeFault('SNAPSHOT_STALE', 'Context changed during the read. Refresh document.outline.')
  return projectPage(request, metadata, items)
}
