import type { RuntimeResponse } from '../../src/runtime/protocol.js'
import type { JsonObject } from '../../src/runtime/stable-json.js'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import schema from '../../public/schemas/runtime.schema.json' with { type: 'json' }
import { checkConfirmations } from '../../src/runtime/confirmation.js'
import { fingerprintTree, readTree } from '../../src/runtime/repository.js'
import { call, CLIENT_DOMAIN, createRepository, documentSource, handle, PROTOCOL, removeRepository, REVISION_A, SERVICE_DOMAIN, SERVICE_GUIDE, transactionCall, writeGitEvidence } from './fixture.js'

// 只操作测试自己创建的业务仓库，不修改项目的正式树。
const roots: string[] = []
// 合法的新领域使用全新的身份、地址和来源。
const fresh = {
  ...CLIENT_DOMAIN,
  body: '# Requests\n\nValidate inputs.\n\n<a id="ctx-scope"></a>\n## Limits\nClient only.\n\n<a id="ctx-tasks"></a>\n## Try\nRead [client](../../src/client.ts).\n\n<a id="ctx-repo-guide"></a>\n## Guide\nRun offline tests.\n',
}
// 重建只能作用于整个业务仓库。
const scope = { kind: 'repository' }
// 与 Runtime 分开验证被拒绝的请求也不属于公开协议。
const conforms = new Ajv2020({ strict: true }).compile(schema)

afterEach(async () => {
  vi.restoreAllMocks()
  await Promise.all(roots.splice(0).map(removeRepository))
})

/** 创建带历史仓库基线及旧任务的正式树。 */
async function repository(legacy = false) {
  const root = await createRepository({ documents: [SERVICE_DOMAIN, SERVICE_GUIDE], baselineRevision: REVISION_A, legacy })
  roots.push(root)
  return root
}

/** 使用真实只读预览获取原树授权所需的指纹。 */
async function preview(root: string) {
  const result = await call(root, 'repository.inspect', { reinit: true })
  expect(result.status, JSON.stringify(result.diagnostics)).toBe('success')
  return (result.data!.reinit as JsonObject).planFingerprint as string
}

/** 在预览后收集独占证据，生成可以直接送入公开入口的请求。 */
async function inputs(root: string, dryRun = false) {
  return {
    command: 'reinit',
    mode: 'deep',
    dryRun,
    scope,
    authoring: { policy: 'init' },
    reinitFingerprint: await preview(root),
    gitEvidencePath: await writeGitEvidence(root),
    evidencePaths: [],
  }
}

/** 开始真实事务并确认没有将历史正文或机器记录塞入初稿。 */
async function begin(root: string, dryRun = false) {
  const started = await transactionCall(root, 'begin', await inputs(root, dryRun))
  expect(started.data?.outcome, JSON.stringify(started.diagnostics)).toBe('staged')
  const dir = path.join(root, String(started.data!.candidatePath))
  expect(await fs.readdir(dir)).toEqual([])
  return { dir, runId: String(started.data!.runId) }
}

/** 模拟获准的 bootstrap Recorder，只生成新候选的 Markdown。 */
async function draft(dir: string) {
  await fs.mkdir(path.join(dir, fresh.domain), { recursive: true })
  await fs.writeFile(path.join(dir, fresh.relativePath), documentSource(fresh))
}

/** 模拟分离审查后的批准，只使用这轮验证返回的双指纹。 */
function approval(result: RuntimeResponse) {
  expect(result.data?.outcome, JSON.stringify(result.diagnostics)).toBe('ready_for_review')
  return {
    approved: true,
    summary: 'Reviewed rebuilt fixture, original and sources.',
    candidateFingerprint: result.data!.candidateFingerprint,
    sourceEvidenceFingerprint: result.data!.sourceEvidenceFingerprint,
  }
}

describe('repository Reinit', () => {
  it('pages only inventory, keeps the original live and rejects a stale plan including mode-only drift', async () => {
    const root = await repository()
    const before = await readTree(root, 'context')
    const budget = { items: 1 }
    const first = await call(root, 'repository.inspect', { reinit: true }, { budget })
    expect(first.status).toBe('incomplete')
    const plan = first.data!.reinit as JsonObject
    expect(plan).toMatchObject({ documentCount: 2, items: [{ documentId: 'service', path: 'context/service/domain.md', kind: 'domain' }] })
    const last = await call(root, 'repository.inspect', { reinit: true }, { budget, cursor: first.cursor! })
    expect(last.data?.reinit).toMatchObject({ planFingerprint: plan.planFingerprint, items: [{ documentId: 'service.retry' }] })
    expect(await fs.readdir(root)).not.toContain('.scratch')
    expect(await readTree(root, 'context')).toEqual(before)
    const input = await inputs(root)
    const source = path.join(root, 'context/service/domain.md')
    await fs.chmod(source, (await fs.stat(source)).mode ^ 0o100)
    expect((await call(root, 'repository.inspect', { reinit: true }, { budget, cursor: first.cursor! })).status).toBe('failed')
    expect((await transactionCall(root, 'begin', input)).diagnostics?.[0]?.code).toBe('REINIT_PREVIEW_STALE')
    expect(await fs.readdir(path.join(root, '.scratch'))).toEqual(['evidence'])
  })

  it('rejects retired inputs and cross-workflow combinations at both closed interfaces without creating a lock', async () => {
    const root = await repository()
    const input = await inputs(root)
    const { reinitFingerprint, ...ordinary } = input
    for (const request of [
      ...[{ migration: true }, { reinit: false }, { reinit: true, selectedDocumentIds: ['service'] }, { reinit: true, capabilityVersion: 2 }].map(input => ({ capability: 'repository.inspect', input })),
      ...[
        { ...ordinary, command: 'migrate', migrationStrategy: 'import-trusted' },
        { ...ordinary, command: 'migrate' },
        { ...input, migrationStrategy: 'reconfirm' },
        { ...input, command: 'init' },
        { ...input, command: 'update', authoring: { policy: 'maintain' } },
        { ...input, mode: 'light' },
        { ...input, scope: { kind: 'documents', ids: ['service'] } },
        { ...input, confirmedDocumentIds: ['service'] },
        { ...input, authoring: { policy: 'maintain' } },
        { ...input, authoring: { policy: 'init', spec: 1 } },
        { ...input, authoring: undefined },
        { ...input, reinitFingerprint: reinitFingerprint.slice(1) },
        ordinary,
      ].map(input => ({ capability: 'transaction', action: 'begin', input })),
    ]) {
      const wire = JSON.parse(JSON.stringify({ protocol: PROTOCOL, format: 1, ...request }))
      expect(conforms(wire), JSON.stringify(wire)).toBe(false)
      expect((await handle(root, wire)).status).toBe('failed')
    }
    expect(await fs.readdir(path.join(root, '.scratch'))).toEqual(['evidence'])
  })

  it.each([false, true])('rebuilds an existing tree and verifies only current sources (legacy=%s)', async (legacy) => {
    const root = await repository(legacy)
    const old = path.join(root, 'context')
    // 原来源已经消失，仍可在独立复核后选择真正存活的依据。
    await fs.unlink(path.join(root, 'src/retry.ts'))
    const before = await readTree(root, 'context')
    const { dir, runId } = await begin(root)
    expect((await call(root, 'repository.inspect', {})).data?.activeRun).toEqual({ command: 'reinit', phase: 'staged', runId })
    expect((await call(root, 'repository.inspect', { reinit: true })).diagnostics?.[0]?.code).toBe('PREVIEW_ACTIVE_RUN')
    expect((await transactionCall(root, 'validate', { runId })).data?.outcome).toBe('candidate_edit_required')
    await draft(dir)
    const request = { mode: 'check', scope, runId }
    expect((await call(root, 'knowledge.inspect', request)).data?.summary).toMatchObject({ errors: 0, conforming: 1 })
    const verified = await transactionCall(root, 'validate', { runId })
    const grant = approval(verified)
    expect(verified.data?.confirmation).toMatchObject({ documentCount: 1, newRecordCount: 1 })
    expect((await call(root, 'knowledge.inspect', request)).data?.candidateFingerprint).toBe(grant.candidateFingerprint)
    expect((await transactionCall(root, 'resume', { runId })).data?.outcome).toBe('ready_for_review')
    expect(await readTree(root, 'context')).toEqual(before)
    for (const key of ['candidateFingerprint', 'sourceEvidenceFingerprint']) {
      const mismatch = await transactionCall(root, 'commit', { runId, approval: { ...grant, [key]: '0'.repeat(64) } })
      expect(mismatch.data?.outcome).toBe('approval_mismatch')
    }
    const result = await transactionCall(root, 'commit', { runId, approval: grant })
    expect(result.data?.outcome).toBe('committed')
    expect(result.data?.contextFingerprint).toBe(grant.candidateFingerprint)
    const stored = await checkConfirmations(root)
    expect(stored.items).toMatchObject([{ documentId: 'client', confirmationState: 'matched' }])
    expect(stored.store.count).toBe(legacy ? 1 : 3)
    expect(stored.graph.metadata?.convergence).toMatchObject({ source: 'init', documentCount: 1 })
    expect(stored.graph.metadata?.repository?.baseline.revision).toBe(legacy ? undefined : REVISION_A)
    expect(await fs.readdir(old)).toEqual(['.meta', 'client'])
    const current = await readTree(root, 'context')
    for (const file of before.filter(file => file.path.includes('/confirmations/')))
      expect(current).toContainEqual(file)
    expect(await fs.readdir(path.join(root, '.scratch/runs'))).toEqual([])
  })

  it('requires strict Spec 2 even on a dry run and cleans only the rehearsal', async () => {
    const root = await repository()
    const original = await readTree(root, 'context')
    const { runId, dir } = await begin(root, true)
    await draft(dir)
    await fs.writeFile(path.join(dir, fresh.relativePath), documentSource(CLIENT_DOMAIN))
    expect((await transactionCall(root, 'validate', { runId })).data?.outcome).toBe('candidate_edit_required')
    expect(await fs.readdir(dir)).not.toContain('.meta')
    await draft(dir)
    const result = await transactionCall(root, 'validate', { runId })
    expect(result.status).toBe('dry_run')
    const grant = { approved: true, summary: 'Attempt to commit rehearsal.', candidateFingerprint: result.data!.candidateFingerprint, sourceEvidenceFingerprint: result.data!.sourceEvidenceFingerprint }
    expect((await transactionCall(root, 'commit', { runId, approval: grant })).status).toBe('failed')
    expect(await readTree(root, 'context')).toEqual(original)
    expect((await call(root, 'repository.inspect', {})).data?.activeRun).toBeUndefined()
    await expect(fs.stat(dir)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('does not turn a crash during rehearsal cleanup into a commit grant', async () => {
    const root = await repository()
    const before = await readTree(root, 'context')
    const { runId, dir } = await begin(root, true)
    await draft(dir)
    // 终态清理开始时中断，磁盘上仍是 validated 清单。
    const remove = fs.rm.bind(fs)
    const spy = vi.spyOn(fs, 'rm').mockImplementation(async (file, options) => {
      if (String(file).endsWith('/evidence/request'))
        throw new TypeError('interrupted cleanup')
      return remove(file, options)
    })
    await expect(transactionCall(root, 'validate', { runId })).rejects.toThrow('interrupted cleanup')
    spy.mockRestore()
    const { candidateFingerprint, sourceEvidenceFingerprint } = JSON.parse(await fs.readFile(path.join(dir, '../../manifest.json'), 'utf8'))
    const grant = { approved: true, summary: 'Attempt to commit rehearsal.', candidateFingerprint, sourceEvidenceFingerprint }
    expect((await transactionCall(root, 'commit', { runId, approval: grant })).diagnostics?.[0]?.code).toBe('TRANSACTION_PHASE_INVALID')
    expect((await transactionCall(root, 'resume', { runId })).status).toBe('dry_run')
    expect(await readTree(root, 'context')).toEqual(before)
  })

  it('rejects absence, interrupted Git operations and an altered frozen plan', async () => {
    const empty = await createRepository()
    roots.push(empty)
    expect((await call(empty, 'repository.inspect', { reinit: true })).diagnostics?.[0]?.code).toBe('REINIT_NOT_ELIGIBLE')
    const root = await repository()
    const input = await inputs(root)
    await writeGitEvidence(root, { midOperation: 'rebase' })
    expect((await transactionCall(root, 'begin', input)).diagnostics?.[0]?.code).toBe('REINIT_GIT_OPERATION_ACTIVE')
    expect(await fs.readdir(path.join(root, '.scratch'))).toEqual(['evidence'])
    const { dir, runId } = await begin(root)
    const file = path.join(dir, '../../manifest.json')
    const original = JSON.parse(await fs.readFile(file, 'utf8'))
    for (const change of [{ command: 'migrate' }, { authoring: undefined }, { authoring: { policy: 'init' } }, { mode: 'light' }, { reinitFingerprint: '0'.repeat(64) }, { scope: { kind: 'documents', ids: ['service'] } }]) {
      await fs.writeFile(file, JSON.stringify({ ...original, ...change }))
      const result = await transactionCall(root, 'resume', { runId })
      expect(result.diagnostics?.[0]?.code, JSON.stringify(change)).toBe('TRANSACTION_MANIFEST_INVALID')
      expect(await fs.readdir(dir)).toEqual([])
    }
  })

  it('distinguishes original and candidate permission drift after validation', async () => {
    const root = await repository()
    const { dir, runId } = await begin(root)
    await draft(dir)
    const grant = approval(await transactionCall(root, 'validate', { runId }))
    const candidate = path.join(dir, fresh.relativePath)
    const mode = (await fs.stat(candidate)).mode
    await fs.chmod(candidate, mode ^ 0o100)
    expect((await transactionCall(root, 'commit', { runId, approval: grant })).data?.outcome).toBe('candidate_stale')
    await fs.chmod(candidate, mode)
    const live = path.join(root, 'context/service/domain.md')
    await fs.chmod(live, (await fs.stat(live)).mode ^ 0o100)
    expect((await transactionCall(root, 'commit', { runId, approval: grant })).data?.outcome).toBe('snapshot_stale')
    expect(await fs.readdir(path.join(root, 'context'))).toContain('service')
  })

  it('reviews reused IDs against fresh sources even when Markdown is identical', async () => {
    const root = await createRepository({ documents: [fresh] })
    roots.push(root)
    await fs.appendFile(path.join(root, 'src/client.ts'), '\n// changed\n')
    const { dir, runId } = await begin(root)
    await draft(dir)
    const verified = await transactionCall(root, 'validate', { runId })
    expect(verified.data?.confirmation).toMatchObject({ documentCount: 1, newRecordCount: 1 })
    expect((await transactionCall(root, 'commit', { runId, approval: approval(verified) })).data?.outcome).toBe('committed')
    expect((await checkConfirmations(root)).store.count).toBe(2)
    const repeat = await begin(root)
    await draft(repeat.dir)
    expect((await transactionCall(root, 'validate', { runId: repeat.runId })).status).toBe('no_change')
  })

  it('invalidates the old approval on source drift and refuses changed history', async () => {
    const root = await repository()
    const { dir, runId } = await begin(root)
    await draft(dir)
    const old = approval(await transactionCall(root, 'validate', { runId }))
    await fs.appendFile(path.join(root, 'src/client.ts'), '\n// later\n')
    expect((await transactionCall(root, 'commit', { runId, approval: old })).data?.outcome).toBe('candidate_stale')
    const next = approval(await transactionCall(root, 'validate', { runId }))
    expect(next.sourceEvidenceFingerprint).not.toEqual(old.sourceEvidenceFingerprint)
    const history = path.join(dir, '.meta/confirmations/service')
    await fs.unlink(path.join(history, (await fs.readdir(history))[0]!))
    expect((await transactionCall(root, 'commit', { runId, approval: next })).data?.outcome).toBe('candidate_stale')
    expect((await transactionCall(root, 'validate', { runId })).data?.outcome).toBe('candidate_edit_required')
  })

  it.each(['layout', 'extra', 'unknown', 'conflict', 'duplicate', 'symlink'])('refuses unsafe originals (%s)', async (kind) => {
    const root = await repository(true)
    const meta = path.join(root, 'context/meta.json')
    if (kind === 'layout')
      await fs.mkdir(path.join(root, 'context/.meta'))
    if (kind === 'extra')
      await fs.writeFile(path.join(root, 'context/business.txt'), 'do not remove')
    if (kind === 'unknown')
      await fs.writeFile(meta, '{}')
    if (kind === 'conflict')
      await fs.appendFile(path.join(root, 'context/service/domain.md'), '\n<<<<<<< HEAD\n')
    if (kind === 'duplicate')
      await fs.writeFile(meta, '{"documents": {}, "documents": {}}')
    if (kind === 'symlink')
      await fs.symlink('service', path.join(root, 'context/other'))
    expect((await call(root, 'repository.inspect', { reinit: true })).status).toBe('failed')
    expect(await fs.readdir(root)).not.toContain('.scratch')
  })

  it('recognizes old review markers only in the supported layout without trusting them', async () => {
    const root = await repository(true)
    const file = path.join(root, 'context/meta.json')
    const entry = JSON.parse(await fs.readFile(file, 'utf8'))
    entry.documents.service.reviewRequired = true
    await fs.writeFile(file, JSON.stringify(entry))
    expect((await call(root, 'repository.inspect', {})).data?.context).toMatchObject({ state: 'invalid' })
    expect((await call(root, 'repository.inspect', { reinit: true })).status).toBe('failed')
    entry.$schema = 'plugydown.context.meta/v2'
    await fs.writeFile(file, JSON.stringify(entry))
    const { runId, dir } = await begin(root)
    await draft(dir)
    const grant = approval(await transactionCall(root, 'validate', { runId }))
    expect((await transactionCall(root, 'commit', { runId, approval: grant })).data?.outcome).toBe('committed')
    expect((await checkConfirmations(root)).store.count).toBe(1)
  })

  it.each(['backup_restored', 'candidate_completed', 'manual_recovery'])('recovers from a process crash with %s', async (outcome) => {
    const root = await repository()
    const before = await readTree(root, 'context')
    const { dir, runId } = await begin(root)
    await draft(dir)
    const grant = approval(await transactionCall(root, 'validate', { runId }))
    // 分别在第二次改名前、后模拟无法就地恢复的进程退出。
    const rename = fs.rename.bind(fs)
    const spy = vi.spyOn(fs, 'rename').mockImplementation(async (from, to) => {
      if (String(from) !== dir)
        return rename(from, to)
      if (outcome !== 'backup_restored')
        await rename(from, to)
      throw new TypeError('simulated exit')
    })
    await expect(transactionCall(root, 'commit', { runId, approval: grant })).rejects.toThrow('simulated exit')
    spy.mockRestore()
    const backup = path.join(dir, '../../backup/context/service/domain.md')
    if (outcome === 'manual_recovery')
      await fs.appendFile(backup, '\nDo not discard.\n')
    expect((await transactionCall(root, 'resume', { runId })).data?.outcome).toBe(outcome)
    if (outcome === 'backup_restored')
      expect(await readTree(root, 'context')).toEqual(before)
    else
      expect(await fingerprintTree(root, 'context')).toBe(grant.candidateFingerprint)
    if (outcome === 'manual_recovery') {
      expect(await fs.readFile(backup, 'utf8')).toContain('Do not discard.')
      expect((await call(root, 'repository.inspect', {})).data?.activeRun).toMatchObject({ runId, phase: 'recovery_required' })
    }
  })

  it.each([false, true])('restores the exact pre-switch tree on a failed second rename (legacy=%s)', async (legacy) => {
    const root = await repository(legacy)
    const original = await readTree(root, 'context')
    const { dir, runId } = await begin(root)
    await draft(dir)
    const grant = approval(await transactionCall(root, 'validate', { runId }))
    // 只在候选落到正式位置时模拟可恢复的文件系统错误。
    const rename = fs.rename.bind(fs)
    vi.spyOn(fs, 'rename').mockImplementation(async (from, to) => {
      if (String(from) === dir)
        throw Object.assign(new Error('Injected switch failure'), { code: 'EIO' })
      return rename(from, to)
    })
    const result = await transactionCall(root, 'commit', { runId, approval: grant })
    expect(result.data?.outcome).toBe('backup_restored')
    expect(await readTree(root, 'context')).toEqual(original)
    expect(await fingerprintTree(root, 'context')).toBe(result.data?.contextFingerprint)
  })
})
