import type { KnowledgeGraph } from './graph.js'
import { loadKnowledge } from './graph.js'
import { RuntimeFault, sha256 } from './protocol.js'
import { CONTEXT_ROOT, inspectMetadataLayout, readTree, treeFingerprint } from './repository.js'
import { compactJson } from './stable-json.js'
import { WRITING_SPEC } from './templates.js'

/**
 * 识别允许全量重建的原树，旧声明只用于盘点，不要求恢复已删除的源码。
 * @param root - 业务仓库根目录。
 * @returns 通过布局、文档和入口校验的原树。当前确认库由调用方另验。
 * @throws 空仓、损坏、混合布局或未知旧格式均拒绝。
 * @remarks 供预览、开始及重新验证使用，绝不创建、移动或改写原文件。
 */
export async function reinitSource(root: string): Promise<KnowledgeGraph> {
  const layout = await inspectMetadataLayout(root)
  if (layout !== 'current' && layout !== 'legacy')
    throw new RuntimeFault('REINIT_NOT_ELIGIBLE', 'Reinit requires an existing Context tree. Use Init only when absent.')
  const graph = await loadKnowledge(root, CONTEXT_ROOT, { sourcePolicy: 'formal-only', ...(layout === 'legacy' && { legacy: true }) })
  if (graph.formalState !== 'ready' || !graph.contextFingerprint || graph.documents.size === 0) {
    const problem = graph.issues[0]
    throw new RuntimeFault(problem?.code ?? 'REINIT_NOT_ELIGIBLE', problem?.message ?? 'Inspect the original Context tree before rebuilding.', problem?.path)
  }
  return graph
}

/**
 * 绑定重建预览的原树字节、权限与规范，不改变公开树指纹算法。
 * @param root - 业务仓库根目录。
 * @param fingerprint - 此次已读取的规范树指纹。
 * @param directory - 正式目录，或恢复时的原树备份。
 * @returns 重建独有的预览凭据，不能代替候选批准。
 * @throws 两次采样不一致或路径不安全时拒绝。
 * @remarks 在开始、切换前及恢复原件时重新核实。
 */
export async function reinitFingerprint(root: string, fingerprint: string, directory = CONTEXT_ROOT): Promise<string> {
  const files = await readTree(root, directory)
  if (treeFingerprint(files, directory) !== fingerprint)
    throw new RuntimeFault('FORMAL_CONTEXT_CONFLICT', 'Context changed during Reinit inspection.')
  return sha256(compactJson({ reinit: WRITING_SPEC, fingerprint, modes: files.map(file => file.mode) }))
}
