import type { KnowledgeGraph } from './graph.js'
import type { Markdown } from './markdown.js'
import { Buffer } from 'node:buffer'
import { frontMatterFingerprint } from './document.js'
import { MarkdownIndex } from './markdown.js'
import { RuntimeFault } from './protocol.js'
import { readTree } from './repository.js'

/**
 * 判断旧地址是否保持可定位，区分标题与普通块。
 * @param before - 已发布文档的视图。
 * @param after - 同路径的候选视图，缺失表示原路径已失效。
 * @param strict - 原位升级也拒绝原本就有歧义的地址。
 * @returns 每个有效旧名称仍指向同类唯一目标时为真。
 * @throws 纯比较不抛出异常。
 * @remarks 普通维护和原位升级共用，语义等价仍需审阅。
 */
export function preservesAddresses(before: Markdown, after: Markdown | undefined, strict: boolean): boolean {
  for (const [name, from] of before.targets) {
    if (!strict && !from)
      continue
    const to = after?.targets.get(name)
    if (!from || !to || (from === 'block') !== (to === 'block'))
      return false
  }
  return true
}

/**
 * 按原始字节核对原位升级的授权和身份。
 * @param root - 业务根目录。
 * @param live - 原始正式知识图。
 * @param candidate - 同一事务的候选图。
 * @param ids - 允许重组正文的身份集合。
 * @param preserve - 强制保留公开地址时同时检查标题和块类型。
 * @throws 范围、权限、身份或受保护字节变化时拒绝候选。
 * @remarks 预览保留逐行诊断，严格写作事务额外拒绝失去旧地址。
 */
export async function assertInPlace(root: string, live: KnowledgeGraph, candidate: KnowledgeGraph, ids: Set<string>, preserve = false): Promise<void> {
  if (candidate.formalState !== 'ready' || live.documents.size !== candidate.documents.size)
    throw new RuntimeFault('PREVIEW_STRUCTURE_CHANGED', 'Correct candidate structure or authorize identity changes separately.')
  // 正式文件的原始字节与权限。
  const files = new Map((await readTree(root, live.contextPath)).map(file => [file.path, file]))
  // 候选路径映射回正式地址以逐文件比较。
  const copies = new Map((await readTree(root, candidate.contextPath)).map(file => [`context${file.path.slice(candidate.contextPath.length)}`, file]))
  // 仅规范升级写入门禁需要重复核查公开入口。
  const prior = new MarkdownIndex(live)
  const updated = new MarkdownIndex(candidate)
  for (const doc of live.documents.values()) {
    // 候选中应保留身份的对应文档。
    const next = candidate.documents.get(doc.id)
    // 原始文件含未规范化的 YAML。
    const before = files.get(doc.path)
    // 原位重组只允许编辑授权正文。
    const after = copies.get(doc.path)
    if (!next || !after || !before || before.mode !== after.mode || doc.path !== next.path)
      throw new RuntimeFault('PREVIEW_SCOPE_CHANGED', 'Preserve identities, paths and permissions.', doc.path)
    if (preserve && ids.has(doc.id) && !preservesAddresses(prior.view(doc), updated.view(next), true))
      throw new RuntimeFault('PUBLIC_ADDRESS_CHANGED', 'Preserve public headings and block addresses.', doc.path)
    // 仅允许正文变化，保留完整头部字节（含 BOM 和原换行）。
    const prefix = before.bytes.subarray(0, before.bytes.length - Buffer.byteLength(doc.rawBody))
    const updatedPrefix = after.bytes.subarray(0, after.bytes.length - Buffer.byteLength(next.rawBody))
    if (frontMatterFingerprint(doc) !== frontMatterFingerprint(next) || !prefix.equals(updatedPrefix)
      || (!ids.has(doc.id) && !before.bytes.equals(after.bytes))) {
      throw new RuntimeFault('PREVIEW_SCOPE_CHANGED', 'Preserve identities, paths, metadata, permissions and all unselected bytes.', doc.path)
    }
  }
}
