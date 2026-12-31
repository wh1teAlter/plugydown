import type { Buffer } from 'node:buffer'
import type { DirectorySnapshot } from './snapshot.ts'
import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { snapshot } from './snapshot.ts'

// 每个产品都须提供的验收入口，不能因递归运行跳过缺失脚本而误报成功。
const requiredScripts = ['typecheck', 'test', 'build', 'validate', 'inspect', 'verify:delivery']

/** pnpm 工作区清单中用于定位产品和报告差异的字段。 */
interface Product {
  /** 诊断中使用的包名，无名称时回退到工作区相对路径。 */
  name: string
  /** 仅供进程定位的本机目录，不写入快照或报告。 */
  path: string
}

/** 同一轮构建的文件树和独立执行 inspect 得到的原始标准输出。 */
interface BuildResult {
  files: DirectorySnapshot
  /** 保留 JSON 原有缩进、键顺序和末尾换行。 */
  report: Buffer
}

/** 按工作区实际成员检查所有产品，私有包也参与，根脚本不参与。 */
function discoverProducts(): Product[] {
  // 以包目录定位，避免按名称过滤时漏掉私有包或选错同名包。
  const packages = path.resolve('packages')
  const listing: Product[] = JSON.parse(execFileSync('pnpm', ['--recursive', 'list', '--depth', '-1', '--json'], { encoding: 'utf8' }))
  // 仅排除工作区根和产品目录之外的成员，不按脚本是否存在来筛选。
  const products = listing.filter(item => path.dirname(item.path) === packages)
    .map(item => ({ path: item.path, name: item.name || `packages/${path.basename(item.path)}` }))
    .sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
  if (!products.length)
    throw new Error('No workspace products found under packages/*')

  // 一次报告全部缺项，预检失败时不启动任何构建。
  const errors: string[] = []
  for (const product of products) {
    if (!lstatSync(product.path).isDirectory())
      throw new Error(`${product.name} is not a regular product directory`)
    const { scripts } = JSON.parse(readFileSync(path.join(product.path, 'package.json'), 'utf8'))
    // 缺失和空白命令都无法执行相应门禁。
    const missing = requiredScripts.filter(name => typeof scripts?.[name] !== 'string' || !scripts[name].trim())
    if (missing.length)
      errors.push(`${product.name} missing required scripts: ${missing.join(', ')}`)
  }
  if (errors.length)
    throw new Error(errors.join('\n'))
  return products
}

/** 读取产品的完整交付目录，校验报告形状但不重新序列化或过滤字节。 */
async function capture(product: Product): Promise<BuildResult> {
  // 空目录重复两次也不能充当可复现的产物。
  const files = await snapshot(path.join(product.path, 'dist'))
  if (!Object.keys(files).length)
    throw new Error('Empty dist directory')

  // 单独在包目录执行，避免递归命令的日志前缀或并发顺序影响报告。
  const report = execFileSync('pnpm', ['--silent', 'run', 'inspect'], {
    cwd: product.path,
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  // 拒绝两次相同的空输出或失败报告，不把报告内容泄漏到诊断。
  let parsed: unknown
  try {
    parsed = JSON.parse(report.toString('utf8'))
  }
  catch {
    throw new Error('Expected JSON from inspect')
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || ('success' in parsed && parsed.success === false))
    throw new Error('Invalid or failed inspect report')
  return { files, report }
}

/** 逐路径列出增删、权限和内容差异，报告变化与产物变化分别判定。 */
function differences(first: BuildResult, second: BuildResult): string[] {
  const changes: string[] = []
  // 两次构建的文件并集，保证新增、删除和仅权限不同都不会漏检。
  const paths = new Set([...Object.keys(first.files), ...Object.keys(second.files)])
  for (const file of [...paths].sort()) {
    const before = first.files[file]
    const after = second.files[file]
    if (!before) {
      changes.push(`Added ${file}`)
    }
    else if (!after) {
      changes.push(`Removed ${file}`)
    }
    else {
      if (before.sha256 !== after.sha256)
        changes.push(`Content changed in ${file}`)
      if (before.mode !== after.mode)
        changes.push(`Permissions changed in ${file} (${before.mode.toString(8)} -> ${after.mode.toString(8)})`)
    }
  }
  if (!first.report.equals(second.report))
    changes.push('Inspect report changed')
  return changes
}

/** 仅通过现有根构建命令生成产物，两轮之间只读采样，逐包核对所有差异。 */
async function verify(products: Product[]): Promise<void> {
  // 以已验证的产品目录关联两轮结果，不拼接多个包的输出。
  const baseline = new Map<string, BuildResult>()
  const failures: string[] = []
  for (const round of [1, 2]) {
    execFileSync('pnpm', ['--silent', 'run', 'build'], { stdio: 'inherit' })
    for (const product of products) {
      try {
        const current = await capture(product)
        if (round === 1) {
          baseline.set(product.path, current)
          continue
        }
        const changes = differences(baseline.get(product.path)!, current)
        if (changes.length)
          failures.push([product.name, ...changes.map(line => `  ${line}`)].join('\n'))
        else
          process.stdout.write(`${product.name} verified ${Object.keys(current.files).length} files and inspect report\n`)
      }
      catch (error) {
        // 文件系统错误只保留错误码，避免在诊断中写入本机绝对路径。
        if (!(error instanceof Error))
          throw error
        const reason = 'code' in error ? error.code : error.message
        throw new Error(`${product.name} build ${round} could not be verified. ${reason}`)
      }
    }
  }
  if (failures.length)
    throw new Error(failures.join('\n'))
}

/** 从仓库根执行独立脚本预检或完整的双构建门禁。 */
async function main(): Promise<void> {
  const args = process.argv.slice(2)
  if (args.length && (args.length !== 1 || args[0] !== '--check-scripts'))
    throw new Error('Usage: node scripts/verify-reproducibility.ts [--check-scripts]')
  const products = discoverProducts()
  if (args.length)
    process.stdout.write(`Verified required scripts for ${products.map(item => item.name).join(', ')}\n`)
  else
    await verify(products)
}

try {
  await main()
}
catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : 'Workspace verification failed'}\n`)
  process.exitCode = 1
}
