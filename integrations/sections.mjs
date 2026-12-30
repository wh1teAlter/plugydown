import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, realpathSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

// 与六种交付单元共享同一协议，调用方不能注入仓库路径。
const protocol = 'plugydown.context.runtime'

/** 从成功响应取得数据，传输异常及产品故障均向上传播。 */
function data(response, capability) {
  if (response.protocol !== protocol || response.format !== 1 || response.capability !== capability
    || !response.data || (response.status !== 'success' && !(response.status === 'incomplete' && response.cursor))) {
    throw new Error(JSON.stringify(response.diagnostics ?? 'Unexpected Runtime response'))
  }
  return response.data
}

/**
 * 先检查仓库，再探测可选能力；只识别旧版对单一新字段的明确拒绝。
 * @param send - 以业务仓库为 cwd 的同步 Runtime 调用。
 * @returns 已协商的能力或旧版空能力表。
 * @throws 传输异常、未知故障、无效或活动状态均停止检查。
 * @remarks 客户端开始读取前调用。
 */
export function discover(send) {
  // 旧协议也支持的首个能力。
  const name = 'repository.inspect'
  // 按常规发现仓库状态。
  const first = data(send(name, {}), name)
  if (first.context.state !== 'ready' || first.activeRun)
    throw new Error('Inspect Context and resolve repository state or active transaction first.')
  // 只探测独立的新字段。
  const probe = send(name, { capabilities: true })
  if (probe.protocol === protocol && probe.format === 1 && probe.capability === name && probe.status === 'failed'
    && probe.diagnostics?.length === 1 && probe.diagnostics[0].code === 'REQUEST_FIELD_UNKNOWN') {
    return {}
  }
  // 协商期间仓库状态必须保持一致。
  const result = data(probe, name)
  if (result.activeRun || result.context.state !== 'ready' || result.context.fingerprint !== first.context.fingerprint || !result.capabilities)
    throw new Error('Unexpected capability response or changed snapshot. Refresh inspection.')
  return result.capabilities
}

/**
 * 在已路由的单篇文档上执行发现或兼容读取。
 * @param send - 接受能力、输入和可选顶层分页参数的调用。
 * @param features - discover 的返回值。
 * @param documentId - 已选文档身份。
 * @param page - 调用者提供的预算与游标。
 * @returns 未截断的 Runtime 响应，由调用者处理失败及续页。
 * @throws 传播调用方传输故障。
 * @remarks 先完成域路由、L2 和强前置读取。
 */
export function outlineOrFrontier(send, features, documentId, page = {}) {
  return features.sections === 1
    ? send('document.outline', { documentId }, page)
    : send('frontier.query', { depth: 3, selectors: { documentIds: [documentId] } }, page)
}

/** 独立只读检查器，逐页消费当前范围并拒绝不完整结果。 */
function check() {
  // 随发行物提供的公共资源根。
  const unit = path.dirname(import.meta.dirname)
  // 识别 OpenCode 工作区下的私有运行入口。
  const main = path.join(unit, existsSync(path.join(unit, '.opencode/runtime')) ? '.opencode' : '', 'runtime/context/main.mjs')
  if (!lstatSync(main).isFile())
    throw new Error('Invalid Runtime entry.')
  /** 只通过官方请求封套和标准输入传递参数。 */
  const send = (capability, input, extra = {}) => JSON.parse(execFileSync(process.execPath, [main], {
    input: JSON.stringify({ protocol, format: 1, capability, input, ...extra }),
    encoding: 'utf8',
    maxBuffer: 2 ** 21,
  }))
  if (discover(send).upgradePreview !== 1)
    throw new Error('Upgrade the complete distribution to run this check.')
  // 检查器复用只读升级盘点。
  const name = 'upgrade.preview'
  // 外部文件只取自命令行显式参数。
  const input = { scope: { kind: 'repository' }, externalPaths: process.argv.slice(2) }
  // 服务器提供的下一页令牌。
  let cursor
  // 全量覆盖校验的预期偏移。
  let offset = 0
  // 整次检查的计划身份。
  let snapshot
  do {
    // 保持输入不变并逐页复查。
    const response = send(name, input, cursor ? { cursor } : {})
    // 合法状态和完整响应是继续检查的前提。
    const page = data(response, name)
    snapshot ??= page.snapshotFingerprint
    if (snapshot !== page.snapshotFingerprint || offset !== page.offset || (response.cursor && !page.items.length))
      throw new Error('Stale or incomplete check.')
    offset += page.items.length
    cursor = response.cursor
    if (!cursor && (offset !== page.total || response.status !== 'success'))
      throw new Error('Incomplete check.')
    for (const row of page.items) {
      if (row.problems?.length || row.advice?.length || row.kind === 'unresolved')
        process.stdout.write(`${JSON.stringify(row)}\n`)
    }
    if (!cursor) {
      process.stdout.write(`${JSON.stringify(page.summary)}\n`)
      if (page.summary.errors)
        process.exitCode = 1
    }
  } while (cursor)
}

// macOS 临时目录存在 /var 与 /private/var 别名，按实际入口文件判断。
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url))
  check()
