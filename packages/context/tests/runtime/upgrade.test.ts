import type { JsonObject } from '../../src/runtime/stable-json.js'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { fingerprintTree } from '../../src/runtime/repository.js'
import { call, CLIENT_DOMAIN, createRepository, documentSource, PROTOCOL, removeRepository, SERVICE_DOMAIN, SERVICE_GUIDE, transactionCall, writeGitEvidence } from './fixture.js'

// 隔离测试使用跨域依赖、已有确认及两个范围外调用方。
const roots: string[] = []
// 本轮只允许升级一个文档。
const scope = { kind: 'documents', ids: [SERVICE_GUIDE.id] }
// 指定的外部引用入口。
const externalPaths = ['AGENTS.md']
// 同时约束范围和入链盘点。
const plan = { scope, externalPaths }
// 需要保留的公开地址与例外。
const guide = { ...SERVICE_GUIDE, body: '<a id="old"></a>\n# Rules\nKeep the exception.\n' }
// 范围外的调用方。
const client = { ...CLIENT_DOMAIN, relations: { related: [guide.id] }, body: '[old](../service/manual/retry.md#old)' }
// 模拟 Recorder 提交的单条去向。
const mapping = { documentId: guide.id, from: 'h1-1', action: 'keep', to: ['#old'], reason: 'Retain exception and cite test.' }
afterEach(async () => Promise.all(roots.splice(0).map(removeRepository)))

/** 旧版数据只有普通 format 1 记录，预览不能新增记录。 */
async function ready(legacy = false) {
  // 独立消费端样例。
  const root = await createRepository({ documents: [SERVICE_DOMAIN, guide, client], legacy })
  roots.push(root)
  await fs.writeFile(path.join(root, 'AGENTS.md'), '[legacy](context/service/manual/retry.md#old)')
  expect((await call(root, 'repository.inspect', {})).data?.context).toMatchObject({ state: legacy ? 'legacy' : 'ready' })
  return root
}

/** 在临时仓库内启动真实 Update，候选比对始终使用相同计划。 */
async function staged(root: string) {
  // 进入事务前保存的盘点身份。
  const snapshotFingerprint = (await call(root, 'upgrade.preview', plan)).data!.snapshotFingerprint
  // 本次运行专用的 Git 证据。
  const gitEvidencePath = await writeGitEvidence(root)
  // 由 Runtime 分配候选路径。
  const result = await transactionCall(root, 'begin', { command: 'update', mode: 'deep', scope, evidencePaths: externalPaths, gitEvidencePath, dryRun: false })
  const { candidatePath, runId } = result.data!
  return {
    input: { ...plan, snapshotFingerprint, runId },
    target: path.join(root, String(candidatePath), guide.relativePath),
    candidate: path.join(root, String(candidatePath)),
  }
}

describe('upgrade review and compatibility', () => {
  it('keeps default wire shapes and negotiates only on the isolated inspect probe', async () => {
    // 旧请求与新请求共享仓库。
    const root = await ready()
    // 默认响应不得添加字段。
    const plain = await call(root, 'repository.inspect', {})
    expect(Object.keys(plain.data!).sort()).toEqual(['confirmationCount', 'context', 'counts', 'meta'])
    // 旧客户端的整篇读取。
    const legacy = await call(root, 'frontier.query', { depth: 3, selectors: { documentIds: [guide.id] } })
    expect(Object.keys(legacy.data!).sort()).toEqual(['contextFingerprint', 'items'])
    expect(Object.keys((legacy.data?.items as JsonObject[])[0]!).sort()).toEqual(['body', 'code', 'description', 'domain', 'id', 'kind', 'path', 'reasons', 'relations'])
    // 旧版封闭 Schema 只接受两个字段，新增能力须用另一种独立探测。
    const negotiated = await call(root, 'repository.inspect', { capabilities: true })
    expect(negotiated.data).toEqual({
      ...plain.data,
      capabilities: { sections: 1, upgradePreview: 1 },
    })
    for (const input of [{ capabilityVersion: 1 }, { capabilityVersion: 2, capabilities: true }, { capabilityVersion: 2, migration: true }])
      expect((await call(root, 'repository.inspect', input)).status).toBe('failed')
    // 分发物的实际客户端入口。
    const modulePath = '../../public/integrations/sections.mjs'
    const { discover, outlineOrFrontier } = await import(modulePath)
    // 旧版明确拒绝未知字段的响应。
    const rejection = { protocol: PROTOCOL, format: 1, capability: 'repository.inspect', status: 'failed', diagnostics: [{ code: 'REQUEST_FIELD_UNKNOWN' }] }
    /** 模拟只认识原始 inspect 的严格客户端组合。 */
    const send = (_: string, input: JsonObject) => input.capabilities ? rejection : plain
    // 旧版能力表不触发扩展请求。
    const features = discover(send)
    expect(features).toEqual({})
    expect(outlineOrFrontier(Array.of, features, guide.id)).toEqual(['frontier.query', { depth: 3, selectors: { documentIds: [guide.id] } }, {}])
    expect(outlineOrFrontier(Array.of, discover((_: string, input: JsonObject) => input.capabilities ? negotiated : plain), guide.id)).toEqual(['document.outline', { documentId: guide.id }, {}])
    rejection.diagnostics[0]!.code = 'REPOSITORY_IO_FAILED'
    expect(() => discover(send)).toThrow('REPOSITORY_IO_FAILED')
    expect((await call(root, 'repository.inspect', { capabilities: true, migration: true })).status).toBe('failed')
  })

  it('routes absent, invalid and legacy before attempting content review', async () => {
    // 完全没有知识目录的仓库。
    const absent = await createRepository()
    roots.push(absent)
    expect((await call(absent, 'repository.inspect', {})).data?.context).toMatchObject({ state: 'absent' })
    expect((await call(absent, 'upgrade.preview', plan)).status).toBe('failed')
    // 只能先迁移的旧布局。
    const root = await ready(true)
    // 用于验证历史原文的目标。
    const file = path.join(root, 'context', guide.relativePath)
    // 格式迁移必须原样保留的字节。
    const original = await fs.readFile(file)
    expect((await call(root, 'upgrade.preview', plan)).diagnostics?.[0]?.code).toBe('MIGRATION_REQUIRED')
    // 模拟迁移所需的宿主证据。
    const gitEvidencePath = await writeGitEvidence(root)
    // 由正式迁移事务转换历史依据。
    const run = await transactionCall(root, 'begin', { command: 'migrate', mode: 'deep', dryRun: false, migrationStrategy: 'import-trusted', scope: { kind: 'repository' }, gitEvidencePath, evidencePaths: [] })
    // 仅批准当前迁移。
    const runId = run.data!.runId
    // 已校验候选及来源指纹。
    const validated = await transactionCall(root, 'validate', { runId })
    const { candidateFingerprint, sourceEvidenceFingerprint } = validated.data!
    // 模拟转换审阅通过后的结果。
    const commit = await transactionCall(root, 'commit', { runId, approval: { approved: true, summary: 'Simulated conversion review', candidateFingerprint, sourceEvidenceFingerprint } })
    expect(commit.status).toBe('success')
    expect(await fs.readFile(file)).toEqual(original)
    expect((await call(root, 'repository.inspect', {})).data?.context).toMatchObject({ state: 'ready' })
    expect((await call(root, 'upgrade.preview', plan)).data?.summary).toMatchObject({ errors: 0 })
    await fs.writeFile(file, '# Invalid')
    expect((await call(root, 'repository.inspect', {})).data?.context).toMatchObject({ state: 'invalid' })
    expect((await call(root, 'upgrade.preview', plan)).status).toBe('failed')
  })

  it('binds the read-only plan to scope, outside callers, old addresses and source bytes', async () => {
    // 已配置的跨域样例。
    const root = await ready()
    // 预览前保留正式字节摘要。
    const tree = await fingerprintTree(root, 'context')
    // 只读范围盘点。
    const result = await call(root, 'upgrade.preview', plan)
    // 原计划关联的范围和来源。
    const snapshotFingerprint = result.data!.snapshotFingerprint
    expect(result.data?.summary).toMatchObject({ errors: 0, changed: 0, documents: 1 })
    expect(result.data?.items).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'caller', relation: 'related', documentId: 'client' }),
      expect.objectContaining({ type: 'link', direction: 'incoming', path: 'AGENTS.md', fragment: 'old' }),
      expect.objectContaining({ type: 'mapping', from: 'h1-1', action: 'keep', anchors: ['old'] }),
      expect.objectContaining({ type: 'document', sourcePaths: ['src/retry.ts'], confirmationState: 'matched' }),
    ]))
    expect(await fingerprintTree(root, 'context')).toBe(tree)
    expect(await fs.readdir(root)).not.toContain('.scratch')
    // 强制跨页。
    const budget = { items: 1 }
    // 首个可推进的计划页。
    const first = await call(root, 'upgrade.preview', plan, { budget })
    expect(first.status).toBe('incomplete')
    // 复查已审阅的快照。
    const bound = { ...plan, snapshotFingerprint }
    expect((await call(root, 'upgrade.preview', { ...bound, scope: { kind: 'repository' } })).diagnostics?.[0]?.code).toBe('PLAN_STALE')
    await fs.appendFile(path.join(root, 'AGENTS.md'), '\n')
    expect((await call(root, 'upgrade.preview', bound)).diagnostics?.[0]?.code).toBe('PLAN_STALE')
    // 外部文件改变后独立重算。
    const refreshed = await call(root, 'upgrade.preview', plan)
    // 文档声明的证据文件。
    const source = path.join(root, 'src/retry.ts')
    await fs.appendFile(source, '// new fact')
    expect((await call(root, 'upgrade.preview', { ...plan, snapshotFingerprint: refreshed.data?.snapshotFingerprint })).diagnostics?.[0]?.code).toBe('PLAN_STALE')
    expect((await call(root, 'upgrade.preview', plan, { budget, cursor: first.cursor! })).diagnostics?.[0]?.code).toBe('CURSOR_STALE')
    await fs.unlink(source)
    expect((await call(root, 'upgrade.preview', plan)).data?.summary).toMatchObject({ errors: 1 })
    for (const file of ['../outside.md', '.git/private.md', 'context/service/domain.md', 'docs/*.md', 'src/client.ts'])
      expect((await call(root, 'upgrade.preview', { scope, externalPaths: [file] })).status).toBe('failed')
  })

  it('reports missing external Context targets in repository scope only', async () => {
    const root = await ready()
    await fs.writeFile(path.join(root, 'AGENTS.md'), '[retired](./context/old/manual/gone.md#old)\n[other](missing.md)')
    const result = await call(root, 'upgrade.preview', { externalPaths, scope: { kind: 'repository' } })
    expect(result.data?.summary).toMatchObject({ errors: 1 })
    expect(result.data?.items).toContainEqual(expect.objectContaining({ direction: 'incoming', path: 'AGENTS.md', reason: 'TARGET_MISSING' }))
    expect((await call(root, 'upgrade.preview', plan)).data?.summary).toMatchObject({ errors: 0 })
  })

  it.each([
    ['CR', '# 例外\r允许\r', '# 例外\r拒绝\r'],
    ['mixed', '# 例外\r允许\nMore', '# 例外\r拒绝\nMore'],
    ['inline destination', '# [Rules](https://a.example)\nOK', '# [Rules](https://b.example)\nOK'],
    ['Setext', '规则\n====\n允许', '规则\n====\n拒绝'],
  ])('requests review when an anchored section changes (%s)', async (_, before, after) => {
    const root = await ready()
    // 保留合法的 YAML 头，正文按原始换行写入。
    const prefix = documentSource(guide).split('# Rules')[0]!
    await fs.writeFile(path.join(root, 'context', guide.relativePath), prefix + before)
    const { input, target } = await staged(root)
    await fs.writeFile(target, prefix + after)
    const result = await call(root, 'upgrade.preview', input)
    expect(result.data?.items).toContainEqual(expect.objectContaining({ action: 'review', problems: expect.arrayContaining(['MAPPING_REQUIRED']) }))
  })

  it('blocks unresolved mappings, conflicts, duplicate anchors and unauthorized candidate changes at review', async () => {
    // 受锁保护的临时候选。
    const root = await ready()
    // 正式树始终保留不变。
    const tree = await fingerprintTree(root, 'context')
    const { input, target, candidate } = await staged(root)
    expect((await call(root, 'upgrade.preview', plan)).diagnostics?.[0]?.code).toBe('PREVIEW_ACTIVE_RUN')
    await fs.appendFile(target, '\n[proof](../../../src/retry.ts)\n')
    expect((await call(root, 'upgrade.preview', input)).data?.summary).toMatchObject({ changed: 1, errors: 1 })
    // 仅调位置/标题层级而正文和公开锚点不变时自动匹配，无需手填样板 decisions。
    await fs.writeFile(target, documentSource({ ...guide, body: '# Intro\n\nLead.\n\n<a id="old"></a>\n## Rules\nKeep the exception.\n' }))
    const autoMatched = await call(root, 'upgrade.preview', input)
    expect(autoMatched.data?.summary).toMatchObject({ changed: 1, errors: 0 })
    expect(autoMatched.data?.items).toContainEqual(expect.objectContaining({ type: 'mapping', from: 'h1-1', action: 'move', to: ['#old'], reason: 'anchor-preserved', problems: [] }))
    await fs.writeFile(target, documentSource(guide))
    await fs.appendFile(target, '\n[proof](../../../src/retry.ts)\n')
    // 含明确去向的复核请求。
    const checked = { ...input, decisions: [mapping] }
    // 核实精确改动数量。
    const review = await call(root, 'upgrade.preview', checked)
    expect(review.data?.summary).toMatchObject({ changed: 1, errors: 0 })
    expect(review.data?.items).toContainEqual(expect.objectContaining({ type: 'destination', sectionId: 'h1-1', anchors: ['old'] }))
    expect(review.data?.items).toContainEqual(expect.objectContaining({ type: 'link', path: 'context/service/manual/retry.md', targetPath: 'src/retry.ts' }))
    expect((await call(root, 'upgrade.preview', { ...input, decisions: [{ ...mapping, action: 'defer' }] })).data?.summary).toMatchObject({ errors: 1 })
    expect((await call(root, 'upgrade.preview', { ...input, decisions: [mapping, mapping] })).diagnostics?.[0]?.code).toBe('MAPPING_DUPLICATE')
    expect((await call(root, 'upgrade.preview', { ...input, decisions: [{ ...mapping, documentId: 'client' }] })).diagnostics?.[0]?.code).toBe('MAPPING_UNKNOWN')
    await fs.appendFile(target, '<a id="old"></a>\n# Duplicate\n')
    expect((await call(root, 'upgrade.preview', checked)).data?.items).toContainEqual(expect.objectContaining({ type: 'mapping', problems: expect.arrayContaining(['ANCHOR_AMBIGUOUS']) }))
    await fs.writeFile(target, documentSource({ ...guide, body: '# Lost\n[bad](#none)' }))
    // 含有断链的候选结果。
    const broken = await call(root, 'upgrade.preview', checked)
    expect(broken.data?.items).toContainEqual(expect.objectContaining({ type: 'mapping', problems: expect.arrayContaining(['PUBLIC_ADDRESS_CHANGED']) }))
    expect((broken.data?.items as JsonObject[]).filter(row => row.kind === 'unresolved')).toHaveLength(3)
    await fs.writeFile(target, documentSource({ ...guide, relations: { related: ['service'] } }))
    expect((await call(root, 'upgrade.preview', checked)).diagnostics?.[0]?.code).toBe('PREVIEW_SCOPE_CHANGED')
    await fs.writeFile(target, documentSource(guide))
    await fs.appendFile(path.join(candidate, client.relativePath), '  \n')
    expect((await call(root, 'upgrade.preview', checked)).diagnostics?.[0]?.code).toBe('PREVIEW_SCOPE_CHANGED')
    expect((await transactionCall(root, 'resume', { runId: input.runId, disposition: 'abandon' })).data?.outcome).toBe('abandoned')
    expect(await fingerprintTree(root, 'context')).toBe(tree)
  })

  it('refuses stale plans after a concurrent edit and preserves the other writer', async () => {
    // 模拟并发变动的仓库。
    const root = await ready()
    const { input } = await staged(root)
    // 其他写入者修改的正式文档。
    const file = path.join(root, 'context', guide.relativePath)
    await fs.appendFile(file, 'Concurrent edit\n')
    expect((await call(root, 'upgrade.preview', input)).diagnostics?.[0]?.code).toBe('PLAN_STALE')
    expect((await transactionCall(root, 'validate', { runId: input.runId })).data?.outcome).toBe('snapshot_stale')
    expect(await fs.readFile(file, 'utf8')).toContain('Concurrent edit')
  })
})
