import type { FixtureDocument } from './fixture.js'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { fingerprintTree } from '../../src/runtime/repository.js'
import { call, CLIENT_DOMAIN, createRepository, documentSource, removeRepository, SERVICE_DOMAIN, SERVICE_GUIDE, transactionCall, writeGitEvidence } from './fixture.js'

// 每个测试只清理自己创建的仓库。
const roots: string[] = []
afterEach(async () => {
  await Promise.all(roots.splice(0).map(removeRepository))
})

// 正式树规范检查请求，与版本协商分离。
const check = { mode: 'check', spec: 2, scope: { kind: 'repository' } }
// 最短合法领域同时承载全仓入口。
const domain = {
  ...SERVICE_DOMAIN,
  body: '# 开发指南\n\n先检查服务契约。\n\n<a id="ctx-tasks"></a>\n<a id="ctx-repo-guide"></a>\n## 如何验证？\n\n核对拒绝样例，检查 [服务](../../src/service.ts)。\n',
}
// 领域入口直接指向文档内的稳定标题。
const linked = { ...domain, body: `${domain.body}\n[如何重试？](manual/retry.md#old)\n` }
// 子文档不需要强制样板锚点，保留旧入口即可合规。
const guide = {
  ...SERVICE_GUIDE,
  body: '# Retry\n\nOnly transient failures may retry.\n\n<a id="old"></a>\n## Change\n\nReject cancelled requests first. See [retry](../../../src/retry.ts).\n',
}

/** 建立可分辨空仓库和旧知识的真实测试工作树。 */
async function repository(documents?: FixtureDocument[]) {
  const root = await createRepository(documents ? { documents } : {})
  roots.push(root)
  return root
}

/** 获取单次检查的结构摘要。 */
async function report(documents: FixtureDocument[]) {
  return (await call(await repository(documents), 'knowledge.inspect', check)).data!
}

/** 提交前模拟主助手已核对的精确批准。 */
async function approve(root: string, runId: string) {
  const validated = await transactionCall(root, 'validate', { runId })
  expect(validated.data?.outcome, JSON.stringify(validated.diagnostics)).toBe('ready_for_review')
  const { candidateFingerprint, sourceEvidenceFingerprint } = validated.data!
  return transactionCall(root, 'commit', { runId, approval: { approved: true, candidateFingerprint, sourceEvidenceFingerprint, summary: 'Checked fixture' } })
}

/** 用真实事务检查新版策略和冻结范围。 */
async function begin(root: string, policy: string, scope: object = check.scope, dryRun = false) {
  const input = {
    command: policy === 'init' ? 'init' : 'update',
    mode: 'deep',
    dryRun,
    scope,
    authoring: { policy, spec: 2 },
    gitEvidencePath: await writeGitEvidence(root),
    evidencePaths: [],
  }
  const started = await transactionCall(root, 'begin', input)
  expect(started.status).toBe('success')
  return { runId: String(started.data!.runId), dir: path.join(root, String(started.data!.candidatePath)) }
}

describe('knowledge specification 2', () => {
  it('p01/P02 negotiates capabilities uniformly and rejects cross-mode input', async () => {
    const root = await repository()
    expect((await call(root, 'repository.inspect', { capabilities: true })).data?.capabilities).toEqual({
      sections: 1,
      upgradePreview: 1,
      knowledgeInspect: 1,
      recommendedSpec: 2,
      authoring: [2],
      pluginVersion: expect.any(String),
    })
    for (const input of [{ mode: 'probe' }, { ...check, spec: 1 }, { mode: 'startup', runId: 'bad' }, { ...check, scope: { kind: 'paths', paths: ['src'] } }, { ...check, path: 'foreign' }])
      expect((await call(root, 'knowledge.inspect', input)).status).toBe('failed')
    expect((await call(root, 'knowledge.inspect', { mode: 'startup' }, { budget: { items: 1 } })).status).toBe('failed')
    for (const [command, policy] of [['compact', 'maintain'], ['init', 'upgrade'], ['prune', 'init'], ['update', 'unknown']]) {
      const result = await transactionCall(root, 'begin', {
        command,
        mode: 'deep',
        dryRun: false,
        scope: check.scope,
        evidencePaths: [],
        gitEvidencePath: '.scratch/evidence/example',
        authoring: { spec: 2, policy },
      })
      expect(result.diagnostics?.[0]?.code).toBe('REQUEST_FIELD_INVALID')
    }
    expect(await fs.readdir(root)).not.toContain('.scratch')
  })

  it('k01 enforces only the three retrieval invariants without forcing body role anchors', async () => {
    for (const kind of ['architecture', 'decision', 'guide', 'reference', 'reflection'] as const) {
      const category = ['architecture', 'decision'].includes(kind) ? 'design' : kind === 'reflection' ? 'reflections' : 'manual'
      const relativePath = `${category}/example.md`
      const docBody = '# Topic\n\nDirect concise summary.\n\n<a id="answer"></a>\n## Answer\n\nVerified against [service](../../../src/service.ts).\n'
      for (const content of [docBody, docBody.replace('## Answer', '## 如何处理？').replaceAll('\n', '\r\n')]) {
        const actual = await report([
          { ...domain, body: `${domain.body}\n[任务](${relativePath}#answer)\n` },
          { ...SERVICE_GUIDE, relativePath: `service/${relativePath}`, kind, body: content },
        ])
        expect(actual.summary, JSON.stringify(actual.items)).toMatchObject({ scopeStatus: 'current', errors: 0, advice: 0 })
      }
    }
  })

  it('k02/K03 rejects absent, duplicate, empty, fake or ambiguous retrieval roles', async () => {
    expect((await report([domain])).summary).toMatchObject({ errors: 0 })
    const duplicate = { ...CLIENT_DOMAIN, body: domain.body }
    expect((await report([domain, duplicate])).items).toContainEqual(expect.objectContaining({ code: 'AUTHORING_REPOSITORY_GUIDE_DUPLICATE' }))
    for (const [body, code] of [
      [domain.body.replace('ctx-repo-guide', 'other'), 'REPOSITORY_GUIDE_MISSING'],
      [domain.body.replace('ctx-tasks', 'other'), 'SECTION_MISSING'],
      [domain.body.replace('## 如何验证？', '## '), 'SECTION_MISSING'],
      [domain.body.replace('## 如何验证？', '<a id="dup"></a>\n## A\nBody\n\n<a id="dup"></a>\n## 如何验证？'), 'ANCHOR_AMBIGUOUS'],
      [domain.body.replace('核对拒绝样例，检查 [服务](../../src/service.ts)。', '<!-- hidden -->\n\nTODO'), 'SECTION_EMPTY'],
      [domain.body.replace('核对拒绝样例，检查 [服务](../../src/service.ts)。', '| fixture |\n|---|'), 'SECTION_EMPTY'],
      [domain.body.replace('<a id="ctx-tasks"></a>', '```html\n<a id="ctx-tasks"></a>\n```'), 'SECTION_MISSING'],
      [domain.body.replace('先检查服务契约。', ''), 'TITLE_INVALID'],
    ] as const) {
      expect((await report([{ ...domain, body }])).items, body).toContainEqual(expect.objectContaining({ code: `AUTHORING_${code}` }))
    }
  })

  it('k04/k05 separates real gaps from legacy navigation and advisory source scope', async () => {
    const outside = { ...linked, body: linked.body.replace('ctx-tasks', 'navigation') }
    const root = await repository([outside, guide])
    const onlyEntry = { ...check, scope: { kind: 'documents', ids: ['service'] } }
    const old = await call(root, 'knowledge.inspect', onlyEntry)
    expect(old.data?.items).toContainEqual(expect.objectContaining({ documentId: 'service', code: 'AUTHORING_ROUTE_OUTSIDE_TASKS' }))
    expect(old.data?.summary).toMatchObject({ documents: 1, repositoryStatus: 'unchecked' })
    const circle = { ...guide, body: `${guide.body}\n[Guide](../domain.md#ctx-repo-guide)\n` }
    expect((await report([{ ...linked, codePaths: ['src/**'] }, circle])).summary).toMatchObject({ errors: 0, advice: 1 })
  })

  it('n01/n02/n06 keeps startup signals conservative and independent of evidence reads', async () => {
    const root = await repository([domain])
    const current = await call(root, 'knowledge.inspect', { mode: 'startup' })
    expect(current.data).toMatchObject({ signal: 'no_signal', guide: 'service' })
    const old = await repository([SERVICE_DOMAIN])
    expect((await call(old, 'knowledge.inspect', { mode: 'startup' })).data?.signal).toBe('possible')
    await begin(old, 'upgrade')
    expect((await call(old, 'knowledge.inspect', { mode: 'startup' })).data?.signal).toBe('unknown')
    const huge = await repository([{ ...domain, body: domain.body + '字'.repeat(45000) }])
    expect((await call(huge, 'knowledge.inspect', { mode: 'startup' })).data?.signal).toBe('unknown')
  })

  it('e04 treats translated misses and weak shared words as hints only', async () => {
    const root = await repository([domain, {
      ...SERVICE_GUIDE,
      relativePath: 'service/reflections/release.md',
      kind: 'reflection',
      body: '# Version\n\nCheck the source of the version.\n',
    }])
    const before = await fingerprintTree(root, 'context')
    for (const [context, count] of [['升级发布版本', 0], ['更新 version', 1], ['the tooltip', 1]] as const) {
      const result = await call(root, 'feedback.match', { context, observedBehavior: '行为', outcomeOrCorrection: '更正', reuseBoundary: '边界' })
      expect(result.data?.matches).toHaveLength(count)
    }
    expect(await fingerprintTree(root, 'context')).toBe(before)
    expect(await fs.readdir(root)).not.toContain('.scratch')
  })

  it('k04/P03 resolves actual routes and binds every page to inputs, budget and linked files', async () => {
    for (const dest of ['', '#old-wrong', '#change']) {
      const result = await report([{ ...linked, body: linked.body.replace('#old', dest) }, guide])
      expect(result.items).toContainEqual(expect.objectContaining({ code: 'AUTHORING_DOCUMENT_UNREACHABLE' }))
    }
    const root = await repository([linked, guide, CLIENT_DOMAIN])
    const input = { ...check, scope: { kind: 'domains', ids: ['service'] } }
    const budget = { items: 1 }
    const first = await call(root, 'knowledge.inspect', input, { budget })
    expect(first.data?.summary).toMatchObject({ documents: 2, conforming: 2, errors: 0, repositoryStatus: 'unchecked' })
    expect(first.status).toBe('incomplete')
    const cursor = first.cursor!
    expect((await call(root, 'knowledge.inspect', input, { cursor, budget })).status).toBe('success')
    expect((await call(root, 'knowledge.inspect', input, { cursor })).status).toBe('failed')
    expect((await call(root, 'knowledge.inspect', input, { budget: { bytes: 10 } })).diagnostics?.[0]?.code).toBe('BUDGET_TOO_SMALL')
    await fs.rename(path.join(root, 'src/retry.ts'), path.join(root, 'src/moved.ts'))
    expect((await call(root, 'knowledge.inspect', input, { cursor, budget })).status).toBe('failed')
  })

  it('k06/P04 blocks an empty init template, preserves policy on resume, accepts a repaired candidate', async () => {
    const root = await repository()
    const { runId, dir } = await begin(root, 'init')
    const file = path.join(dir, domain.relativePath)
    await fs.mkdir(path.dirname(file))
    await fs.writeFile(file, documentSource(SERVICE_DOMAIN))
    expect((await transactionCall(root, 'validate', { runId })).data?.outcome).toBe('candidate_edit_required')
    expect(await fs.readdir(dir)).not.toContain('.meta')
    await transactionCall(root, 'resume', { runId })
    expect((await call(root, 'knowledge.inspect', { ...check, runId })).data?.summary).toMatchObject({ scopeStatus: 'upgrade_available' })
    expect((await call(root, 'knowledge.inspect', check)).status).toBe('failed')
    expect((await call(root, 'knowledge.inspect', { ...check, runId, scope: { kind: 'domains', ids: ['service'] } })).status).toBe('failed')
    await fs.writeFile(file, documentSource(domain))
    expect((await approve(root, runId)).status).toBe('success')
    expect((await call(root, 'knowledge.inspect', check)).data?.summary).toMatchObject({ repositoryStatus: 'current' })
  })

  it('u02/U03/U04/U06/U08 upgrades a single domain while preserving identities, old anchors and other bytes', async () => {
    const root = await repository([SERVICE_DOMAIN, { ...SERVICE_GUIDE, body: '# Old\n\n<a id="old"></a>\n## Public\nMeaning\n' }, CLIENT_DOMAIN])
    const scope = { kind: 'domains', ids: ['service'] }
    const input = { ...check, scope }
    const before = await fingerprintTree(root, 'context')
    const other = await fingerprintTree(root, 'context/client')
    const snapshot = await call(root, 'knowledge.inspect', input)
    // 两个正式视图读取同一棵树，各自维护独立的请求快照。
    const plan = await call(root, 'upgrade.preview', { scope })
    expect(plan.data?.contextFingerprint).toBe(snapshot.data?.contextFingerprint)
    expect(plan.data?.snapshotFingerprint).not.toBe(snapshot.data?.snapshotFingerprint)
    expect(await call(root, 'knowledge.inspect', input)).toEqual(snapshot)
    expect(await fingerprintTree(root, 'context')).toBe(before)
    expect(await fs.readdir(root)).not.toContain('.scratch')
    const { runId, dir } = await begin(root, 'upgrade', scope)
    const file = path.join(dir, guide.relativePath)
    await fs.writeFile(path.join(dir, domain.relativePath), documentSource(linked))
    await fs.writeFile(file, documentSource({ ...guide, description: 'Changed!' }))
    expect((await transactionCall(root, 'validate', { runId })).diagnostics?.[0]?.code).toBe('PREVIEW_SCOPE_CHANGED')
    await fs.writeFile(file, documentSource(guide).replace('id="old"', 'id="lost"'))
    expect((await transactionCall(root, 'validate', { runId })).diagnostics?.[0]?.code).toBe('PUBLIC_ADDRESS_CHANGED')
    await fs.writeFile(file, documentSource(guide))
    const validated = await transactionCall(root, 'validate', { runId })
    const comparison = await call(root, 'knowledge.inspect', { ...input, runId })
    // 比较器返回正式树和候选两种身份，规范检查使用候选树作为当前树。
    const reviewed = await call(root, 'upgrade.preview', { scope, runId, snapshotFingerprint: plan.data?.snapshotFingerprint })
    expect(reviewed.data?.contextFingerprint).toBe(plan.data?.contextFingerprint)
    expect(comparison.data?.contextFingerprint).not.toBe(reviewed.data?.contextFingerprint)
    expect(reviewed.data?.candidateFingerprint).toBe(comparison.data?.candidateFingerprint)
    for (const extra of [{ decisions: [] }, { externalPaths: [] }, { snapshotFingerprint: plan.data?.snapshotFingerprint }]) {
      const invalid = await call(root, 'knowledge.inspect', { ...input, runId, ...extra })
      expect(invalid.diagnostics?.[0]?.code).toBe('REQUEST_FIELD_UNKNOWN')
    }
    expect(comparison.data?.candidateFingerprint).toBe(validated.data?.candidateFingerprint)
    expect(comparison.data?.summary).toMatchObject({ scopeStatus: 'current' })
    expect((await approve(root, runId)).status).toBe('success')
    expect(await fingerprintTree(root, 'context/client')).toBe(other)
    expect((await call(root, 'knowledge.inspect', check)).data?.summary).toMatchObject({ repositoryStatus: 'partial' })
    expect((await call(root, 'knowledge.inspect', input)).data?.summary).toMatchObject({ scopeStatus: 'current' })
    const next = await begin(root, 'upgrade', scope)
    expect((await transactionCall(root, 'validate', { runId: next.runId })).status).toBe('no_change')
  })

  it('u05 rejects a stale structure check and a candidate that loses a local evidence target', async () => {
    // 链接依据不在原夹具 code.paths 中，也必须在切换时重新核实。
    const root = await repository([SERVICE_DOMAIN])
    await fs.writeFile(path.join(root, 'manual.md'), 'Manual')
    const { dir, runId } = await begin(root, 'upgrade')
    const next = { ...domain, body: `${domain.body}\n[Manual](../../manual.md)\n` }
    await fs.writeFile(path.join(dir, domain.relativePath), documentSource(next))
    const stage = await transactionCall(root, 'validate', { runId })
    expect(stage.data?.outcome).toBe('ready_for_review')
    const { candidateFingerprint, sourceEvidenceFingerprint } = stage.data!
    await fs.rename(path.join(root, 'manual.md'), path.join(root, 'moved.md'))
    const result = await transactionCall(root, 'commit', {
      runId,
      approval: { approved: true, candidateFingerprint, sourceEvidenceFingerprint, summary: 'Stale link fixture' },
    })
    expect(result.status).not.toBe('success')
    expect(await fs.readFile(path.join(root, 'context', domain.relativePath), 'utf8')).toBe(documentSource(SERVICE_DOMAIN))
  })

  it('u08 keeps a spec dry run terminal and rechecks the repaired proposal on a new run', async () => {
    const root = await repository([SERVICE_DOMAIN])
    const before = await fingerprintTree(root, 'context')
    const { runId, dir } = await begin(root, 'upgrade', check.scope, true)
    await fs.writeFile(path.join(dir, domain.relativePath), documentSource(domain))
    expect((await transactionCall(root, 'validate', { runId })).status).toBe('dry_run')
    expect(await fingerprintTree(root, 'context')).toBe(before)
    await expect(fs.stat(dir)).rejects.toMatchObject({ code: 'ENOENT' })
    const next = await begin(root, 'upgrade')
    expect((await transactionCall(root, 'validate', { runId: next.runId })).data?.outcome).toBe('candidate_edit_required')
  })

  it('e05 preserves temporary feedback through validation failure and successful promotion until host cleanup', async () => {
    // 正式图和反馈都属于本测试，模拟一次明确选中反馈的宿主流程。
    const root = await repository([domain])
    const fields = { context: 'release', observedBehavior: 'version drift', outcomeOrCorrection: 'cite source', reuseBoundary: 'release changes only' }
    const match = await call(root, 'feedback.match', fields)
    const leaf = path.join(root, '.scratch/feedback', `${match.data!.suggestedId}.md`)
    await fs.mkdir(path.dirname(leaf), { recursive: true })
    // 直接回放随插件交付的五节示例，避免测试手写另一套标题掩盖协议偏差。
    const roles = await fs.readFile(path.resolve(import.meta.dirname, '../../src/skills/context/references/roles.md'), 'utf8')
    const original = roles.split('```text\n')[1]!.split('```')[0]!
    await fs.writeFile(leaf, original)
    expect((await call(root, 'feedback.match', fields)).data?.matches).toContainEqual(
      expect.objectContaining({ kind: 'feedback', id: match.data!.suggestedId }),
    )
    const { dir, runId } = await begin(root, 'maintain')
    const note: FixtureDocument = { ...SERVICE_GUIDE, relativePath: 'service/reflections/release.md', id: 'service.release', kind: 'reflection' }
    const file = path.join(dir, note.relativePath)
    await fs.mkdir(path.dirname(file))
    await fs.writeFile(file, documentSource(note))
    expect((await transactionCall(root, 'validate', { runId })).data?.outcome).toBe('candidate_edit_required')
    expect(await fs.readFile(leaf, 'utf8')).toBe(original)
    const reflectionBody = '# Keep release guidance accurate\n\nCheck what changes when only the version changes.\n\n<a id="ctx-trigger"></a>\n## Correction\n\nExplain the forwarding mechanism and link [the service](../../../src/service.ts).\n'
    await fs.writeFile(file, documentSource({ ...note, body: reflectionBody, codePaths: domain.codePaths! }))
    await fs.writeFile(path.join(dir, domain.relativePath), documentSource({ ...domain, body: `${domain.body}\n[版本](reflections/release.md#ctx-trigger)\n` }))
    expect((await approve(root, runId)).status).toBe('success')
    expect((await call(root, 'feedback.match', fields)).data?.matches).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'feedback', id: match.data!.suggestedId }),
      expect.objectContaining({ kind: 'reflection', id: note.id }),
    ]))
    // Runtime 不凭匹配结果删除临时证据，正式成功后才由宿主处理指定叶子。
    expect(await fs.readFile(leaf, 'utf8')).toBe(original)
  })

  it('p04 rejects altered policy combinations during recovery', async () => {
    const root = await repository()
    const { runId, dir } = await begin(root, 'init')
    const manifest = path.join(dir, '../../manifest.json')
    const content = await fs.readFile(manifest, 'utf8')
    expect(JSON.parse(content).authoring).toEqual({ spec: 2, policy: 'init' })
    await fs.writeFile(manifest, content.replace('"policy": "init"', '"policy": "maintain"'))
    const response = await transactionCall(root, 'resume', { runId })
    expect(response.status).not.toBe('success')
    expect(await fs.readdir(root)).not.toContain('context')
  })

  it('u07 keeps old gaps but refuses a new unreachable guide or regression of an existing entry', async () => {
    const root = await repository([domain, CLIENT_DOMAIN])
    const { runId, dir } = await begin(root, 'maintain')
    const file = path.join(dir, guide.relativePath)
    await fs.mkdir(path.dirname(file))
    await fs.writeFile(file, documentSource(guide))
    expect((await transactionCall(root, 'validate', { runId })).diagnostics).toContainEqual(expect.objectContaining({ code: 'AUTHORING_DOCUMENT_UNREACHABLE' }))
    await fs.writeFile(path.join(dir, domain.relativePath), documentSource(linked).replace('ctx-repo-guide', 'lost'))
    expect((await transactionCall(root, 'validate', { runId })).diagnostics).toContainEqual(expect.objectContaining({ code: 'AUTHORING_REPOSITORY_GUIDE_MISSING' }))
    await fs.writeFile(path.join(dir, domain.relativePath), documentSource(linked))
    expect((await approve(root, runId)).status).toBe('success')
    expect((await call(root, 'knowledge.inspect', check)).data?.summary).toMatchObject({ repositoryStatus: 'partial', needsUpgrade: 1 })
  })
})
