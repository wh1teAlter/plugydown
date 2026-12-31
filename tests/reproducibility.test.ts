import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { describe, expect, it, onTestFinished } from 'vitest'
import workspace from '../package.json' with { type: 'json' }
import { snapshot } from '../scripts/snapshot.ts'

// 测试直接调用 Node 入口，pnpm 在隔离工作区中发现并运行真实脚本。
const entry = path.resolve(import.meta.dirname, '../scripts/verify-reproducibility.ts')
// 产品脚本夹具与生产代码的必需名称列表独立，避免漏项时双方同时通过。
const scripts = {
  'typecheck': 'node --version',
  'test': 'node --version',
  'validate': 'node --version',
  'verify:delivery': 'node --version',
  'build': 'node ../../product.mjs build',
  'inspect': 'node ../../product.mjs inspect',
}

/** 创建不安装依赖的临时工作区，使用项目锁定的 pnpm 和同一条根构建命令。 */
async function createWorkspace() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'pd-ci-'))
  onTestFinished(() => fs.rm(root, { recursive: true, force: true }))
  await fs.writeFile(path.join(root, 'package.json'), JSON.stringify({
    name: 'root',
    private: true,
    packageManager: workspace.packageManager,
    scripts: { build: workspace.scripts.build },
  }))
  await fs.writeFile(path.join(root, 'pnpm-workspace.yaml'), 'packages:\n  - packages/*\n')
  await fs.copyFile(path.join(import.meta.dirname, 'fixtures/product.mjs'), path.join(root, 'product.mjs'))
  return root
}

/** 在独立的私有子包中准备同名文件和两份相同报告，供各用例定向改变第二轮。 */
async function addProduct(root: string, name: string, commands: Record<string, string> = scripts) {
  const dir = path.join(root, 'packages', name)
  await fs.mkdir(dir, { recursive: true })
  await fs.writeFile(path.join(dir, 'package.json'), JSON.stringify({ name: `@fixture/${name}`, private: true, scripts: commands }))
  for (const round of ['first', 'second']) {
    await fs.mkdir(path.join(dir, round, '.plugin'), { recursive: true })
    await fs.writeFile(path.join(dir, round, '.plugin/entry'), name)
    await fs.writeFile(path.join(dir, `${round}.json`), '{"success":true}\n')
  }
  return dir
}

/** 在夹具根目录调用门禁，禁止联网安装或自动更新 pnpm。 */
function run(root: string, ...args: string[]) {
  const result = spawnSync(process.execPath, [entry, ...args], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, npm_config_offline: 'true', COREPACK_ENABLE_NETWORK: '0' },
  })
  if (result.error)
    throw result.error
  return result
}

describe('workspace reproducibility', () => {
  it('discovers both private products, skips the root and captures each build exactly once', async () => {
    const root = await createWorkspace()
    const a = await addProduct(root, 'alpha')
    const b = await addProduct(root, 'beta')
    const preflight = run(root, '--check-scripts')
    expect(preflight.status, preflight.stderr).toBe(0)
    expect(preflight.stdout).toContain('@fixture/alpha, @fixture/beta')
    const result = run(root)
    expect(result.status, result.stderr).toBe(0)
    for (const dir of [a, b]) {
      expect(await fs.readFile(path.join(dir, 'calls'), 'utf8')).toBe('BIBI')
      expect(result.stdout).toContain(`@fixture/${path.basename(dir)}`)
    }
  }, 30_000)

  it('rejects an empty workspace and lists all missing or blank scripts before building', async () => {
    const root = await createWorkspace()
    const empty = run(root, '--check-scripts')
    expect(empty.status).toBe(1)
    expect(empty.stderr).toContain('No workspace products')
    const a = await addProduct(root, 'alpha', { build: scripts.build, inspect: '  ' })
    const b = await addProduct(root, 'beta', { inspect: scripts.inspect })
    for (const args of [['--check-scripts'], []]) {
      const result = run(root, ...args)
      expect(result.status).toBe(1)
      expect(result.stderr).toMatch(/@fixture\/alpha.*typecheck.*test.*validate.*inspect.*verify:delivery/)
      expect(result.stderr).toMatch(/@fixture\/beta.*build/)
    }
    for (const dir of [a, b])
      await expect(fs.stat(path.join(dir, 'calls'))).rejects.toMatchObject({ code: 'ENOENT' })
  }, 30_000)

  it('reports added, removed, modified and mode-only changes from the second product', async () => {
    const root = await createWorkspace()
    await addProduct(root, 'alpha')
    const b = await addProduct(root, 'beta')
    await fs.writeFile(path.join(b, 'first/left'), 'file')
    await fs.writeFile(path.join(b, 'second/right'), 'file')
    await fs.writeFile(path.join(b, 'second/.plugin/entry'), 'changed')
    for (const round of ['first', 'second']) {
      const file = path.join(b, round, 'executable')
      await fs.writeFile(file, 'same')
      await fs.chmod(file, round === 'first' ? 0o755 : 0o644)
    }
    const result = run(root)
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('@fixture/beta')
    expect(result.stderr).not.toContain('@fixture/alpha')
    expect(result.stderr).not.toContain(root)
    expect(result.stderr).toContain('Added right')
    expect(result.stderr).toContain('Removed left')
    expect(result.stderr).toContain('Content changed in .plugin/entry')
    expect(result.stderr).toContain('Permissions changed in executable (755 -> 644)')
  }, 30_000)

  it('rejects a single trailing newline difference in inspect even when dist is identical', async () => {
    const root = await createWorkspace()
    const product = await addProduct(root, 'beta')
    await fs.writeFile(path.join(product, 'second.json'), '{"success":true}')
    const result = run(root)
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('Inspect report changed')
  }, 30_000)

  it('fails on a mode change alone', async () => {
    const root = await createWorkspace()
    const dir = await addProduct(root, 'alpha')
    await fs.chmod(path.join(dir, 'first/.plugin/entry'), 0o755)
    await fs.chmod(path.join(dir, 'second/.plugin/entry'), 0o644)
    const result = run(root)
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('Permissions changed in .plugin/entry')
  }, 30_000)

  it('rejects an empty dist before invoking inspect', async () => {
    const root = await createWorkspace()
    const dir = await addProduct(root, 'alpha')
    await fs.unlink(path.join(dir, 'first/.plugin/entry'))
    const result = run(root)
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('Empty dist directory')
    expect(await fs.readFile(path.join(dir, 'calls'), 'utf8')).toBe('B')
  }, 30_000)

  it('refuses an empty report even when the command succeeds', async () => {
    const root = await createWorkspace()
    const dir = await addProduct(root, 'alpha')
    await fs.writeFile(path.join(dir, 'first.json'), '')
    const result = run(root)
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('Expected JSON from inspect')
    expect(await fs.readFile(path.join(dir, 'calls'), 'utf8')).toBe('BI')
  }, 30_000)
})

describe('directory snapshots', () => {
  it('preserves hidden paths and prototype keys in stable order and hashes exact bytes', async () => {
    const root = await createWorkspace()
    const dir = await addProduct(root, 'example')
    const files = path.join(dir, 'first')
    await fs.writeFile(path.join(files, '__proto__'), 'sample')
    await fs.chmod(path.join(files, '__proto__'), 0o644)
    const actual = await snapshot(files)
    expect(Object.keys(actual)).toEqual(['.plugin/entry', '__proto__'])
    expect(Object.entries(actual)).toContainEqual(['__proto__', { mode: 0o644, sha256: createHash('sha256').update('sample').digest('hex') }])
  })

  it('rejects links at the root and inside the tree, and rejects special files', async () => {
    const root = await createWorkspace()
    const dir = await addProduct(root, 'example')
    const files = path.join(dir, 'first')
    await fs.symlink('first', path.join(dir, 'link'), 'dir')
    await expect(snapshot(path.join(dir, 'link'))).rejects.toThrow()
    await fs.symlink('.plugin/entry', path.join(files, 'link'))
    await expect(snapshot(files)).rejects.toThrow(/symlink/)
    await fs.unlink(path.join(files, 'link'))
    execFileSync('mkfifo', [path.join(files, 'pipe')])
    await expect(snapshot(files)).rejects.toThrow(/special file/)
  })
})
