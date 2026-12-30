import type { KnowledgeGraph } from './graph.js'
import type { KnowledgeInput, RuntimeRequest, RuntimeResponse } from './protocol.js'
import type { JsonObject, JsonValue } from './stable-json.js'
import { Buffer } from 'node:buffer'
import { inspectWriting, sectionFindings } from './authoring.js'
import { selectDocumentIds } from './confirmation.js'
import { loadKnowledge } from './graph.js'
import { MarkdownIndex } from './markdown.js'
import { RuntimeFault, runtimeResponse, sha256 } from './protocol.js'
import { requireFormalReady } from './queries.js'
import { fingerprintTree, readLockOwner } from './repository.js'
import { projectPage, VIEW_VERSION } from './sections.js'
import { compactJson, compareCodeUnits } from './stable-json.js'
import { REPOSITORY_GUIDE, WRITING_SPEC, writingTemplate } from './templates.js'
import { writingCandidatePath } from './transaction.js'

// 仅限定启动期 Markdown 分析量，知识图加载仍受原仓库上限保护。
const STARTUP_DOMAINS = 100
// 按原始正文的 UTF-8 字节计算。
const STARTUP_BYTES = 128 * 1024

/** 仅完整且无活动写入的域样本可以触发提醒，启动时不访问业务来源。 */
async function startup(root: string, graph: KnowledgeGraph): Promise<JsonObject> {
  const ids = [...graph.domains.keys()].sort(compareCodeUnits)
  // 只保留与旧入口同等数量的完整领域身份。
  const domains = ids.slice(0, STARTUP_DOMAINS).map(id => graph.documents.get(id)!)
  // 避免序列化过长简介挤掉身份，完整截断由 Hook 按 4 KiB 再判断。
  const partial = ids.length > domains.length || domains.some(doc => Buffer.byteLength(doc.description) > 1024)
  const items = domains.map(({ id, description }) => ({ kind: 'domain', id, description: Buffer.byteLength(description) > 1024 ? '' : description }))
  // 未证明入口完整前一律不提示升级。
  const data: JsonObject = { items, partial, signal: 'unknown', recommendedSpec: WRITING_SPEC }
  if (partial || domains.reduce((bytes, doc) => bytes + Buffer.byteLength(doc.rawBody), 0) > STARTUP_BYTES
    || (await readLockOwner(root)).state !== 'absent') {
    return data
  }

  // 启动分析不展开链接和源码声明。
  const index = new MarkdownIndex(graph, true)
  // 仅在恰好一个入口存在时返回身份。
  const guides: string[] = []
  // 标记存在结构缺口，不以此断言文档是否准确。
  let missing = false
  try {
    for (const doc of domains) {
      const view = index.view(doc)
      // 无效的全仓指南不能成为宿主入口。
      const findings = sectionFindings(doc, view)
      if (view.targets.has(REPOSITORY_GUIDE) && !findings.some(item => item.anchor === REPOSITORY_GUIDE))
        guides.push(doc.id)
      if (findings.some(item => item.severity === 'error'))
        missing = true
    }
  }
  catch {
    return data
  }
  if ((await readLockOwner(root)).state !== 'absent')
    return data
  return {
    ...data,
    signal: missing || guides.length !== 1 ? 'possible' : 'no_signal',
    ...(guides.length === 1 ? { guide: guides[0]! } : {}),
  }
}

/**
 * 返回单类模板、启动发现数据或精确范围的分页结构检查。
 * @param root - 业务仓库根目录。
 * @param request - 已校验的单次规范请求。
 * @returns 未填充的模板、发现信号或范围摘要与当前页，均不代表语义批准。
 * @throws 快照过期、锁不匹配、结构无效或游标无效时拒绝。
 * @remarks 启动和检查不修改仓库、确认或个人偏好。
 */
export async function knowledgeInspect(root: string, request: RuntimeRequest): Promise<RuntimeResponse> {
  const input = request.input as KnowledgeInput
  if (input.mode === 'template')
    return runtimeResponse(request.capability, 'success', { data: writingTemplate(input.kind) })
  if (input.mode === 'startup') {
    const graph = await loadKnowledge(root, undefined, { sourcePolicy: 'formal-only' })
    requireFormalReady(graph)
    return runtimeResponse(request.capability, 'success', { data: await startup(root, graph) })
  }
  const { runId, scope, spec } = input
  /** 两次检查事务身份，避免读取跨越一次候选提交。 */
  async function locate() {
    if (runId)
      return writingCandidatePath(root, runId, scope)
    if ((await readLockOwner(root)).state !== 'absent')
      throw new RuntimeFault('PREVIEW_ACTIVE_RUN', 'Inspect the active transaction before checking formal knowledge.')
    return undefined
  }
  const graph = await loadKnowledge(root, await locate(), { sourcePolicy: 'formal-only', ...(runId ? { ignoreMeta: true, requireMeta: false } : {}) })
  requireFormalReady(graph)
  // 结构就绪时总有完整树指纹。
  const contextFingerprint = graph.contextFingerprint!
  // 候选与正式树的状态不能合并为同一个检查结果。
  const target = runId ? 'candidate' : 'live'
  // 关联入口参与检查，不计入选中文档数。
  const ids = selectDocumentIds(graph, scope)
  const { summary, documents, findings, linksFingerprint } = await inspectWriting(root, graph, ids, scope.kind === 'repository')
  // 同一选区先枚举完整文档，再按稳定顺序返回诊断。
  const items = [...documents, ...findings.map(row => ({ type: 'finding', ...row }))]
  // 一致性身份不携带用户偏好、绝对路径或时间。
  const snapshotFingerprint = sha256(compactJson({
    contextFingerprint,
    target,
    runId: runId ?? null,
    spec,
    scope: scope as JsonValue,
    linksFingerprint,
    version: VIEW_VERSION,
  }))
  await locate()
  if (await fingerprintTree(root, graph.contextPath) !== contextFingerprint)
    throw new RuntimeFault('SNAPSHOT_STALE', 'Refresh the knowledge check.')
  return projectPage(request, {
    contextFingerprint,
    snapshotFingerprint,
    target,
    spec,
    summary,
    ...(runId ? { candidateFingerprint: contextFingerprint } : {}),
  }, items)
}
