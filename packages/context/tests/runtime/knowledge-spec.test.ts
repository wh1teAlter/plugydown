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
const check = { mode: 'check', scope: { kind: 'repository' } }
// 最短合法领域同时承载全仓入口。
const domain = {
  ...SERVICE_DOMAIN,
  body: '# 开发指南\n\n先检查服务契约。\n\n<a id="ctx-scope"></a>\n## 边界\n仅服务模块。\n\n<a id="ctx-repo-guide"></a>\n## 开发指南\n先运行测试。\n\n<a id="ctx-tasks"></a>\n## 如何验证？\n\n核对拒绝样例，检查 [服务](../../src/service.ts)。\n',
}
// 领域入口直接指向文档内的稳定标题。
const linked = { ...domain, body: `${domain.body}\n[如何重试？](manual/retry.md#old)\n` }
// 旧公开地址作为步骤别名保留，正文使用完整指南模板。
const guide = {
  ...SERVICE_GUIDE,
  body: '# Retry\n\nOnly transient failures may retry.\n\n<a id="ctx-applicability"></a>\n## When\nTransient failures.\n\n<a id="old"></a>\n<a id="ctx-procedure"></a>\n## Change\n\nReject cancelled requests first.\n\n<a id="ctx-acceptance"></a>\n## Check\nNo cancelled request retries.\n\n<a id="ctx-evidence"></a>\n## Evidence\nSee [retry](../../../src/retry.ts).\n',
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
    authoring: { policy },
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
    expect((await call(root, 'repository.inspect', { capabilityVersion: 2 })).data?.capabilities).toEqual({
      sections: 1,
      upgradePreview: 1,
      knowledgeInspect: 1,
      templates: 1,
      recommendedSpec: 2,
      authoring: [2],
      pluginVersion: expect.any(String),
    })
    for (const input of [{ mode: 'probe' }, { ...check, spec: 1 }, { mode: 'startup', runId: 'bad' }, { ...check, scope: { kind: 'paths', paths: ['src'] } }, { ...check, path: 'foreign' }])
      expect((await call(root, 'knowledge.inspect', input)).status).toBe('failed')
    expect((await call(root, 'knowledge.inspect', { mode: 'startup' }, { budget: { items: 1 } })).status).toBe('failed')
    for (const [command, policy, spec = 2] of [['compact', 'maintain'], ['init', 'upgrade'], ['prune', 'init'], ['update', 'unknown'], ['update', 'maintain', 1]] as const) {
      const result = await transactionCall(root, 'begin', {
        command,
        mode: 'deep',
        dryRun: false,
        scope: check.scope,
        evidencePaths: [],
        gitEvidencePath: '.scratch/evidence/example',
        authoring: { spec, policy },
      })
      expect(result.diagnostics?.[0]?.code).toBe('REQUEST_FIELD_INVALID')
    }
    expect(await fs.readdir(root)).not.toContain('.scratch')
  })

  it('initializes all kinds from the public templates without fixture placement or YAML helpers', async () => {
    const root = await repository()
    // 从空仓库取得模板，保留可选的显式版本断言。
    const templates = []
    for (const kind of ['guide', 'architecture', 'reference', 'reflection', 'decision', 'domain']) {
      const result = await call(root, 'knowledge.inspect', { mode: 'template', kind })
      expect(await call(root, 'knowledge.inspect', { mode: 'template', kind, spec: 2 })).toEqual(result)
      templates.push(result.data!)
    }
    const { runId, dir } = await begin(root, 'init')
    // 域入口末尾添加先前生成的各类任务目标。
    const routes: string[] = []
    for (const template of templates) {
      const kind = String(template.kind)
      /** 填入本仓的真实身份和示例说明。 */
      const fill = (value: string) => value.replaceAll('<domain>', 'service').replaceAll('<name>', kind).replace('<description>', 'Service contract')
      const relative = fill(String(template.pathPattern)).slice('context/'.length)
      const file = path.join(dir, relative)
      let body = String(template.body)
      if (kind === 'domain')
        body += `\n${routes.join('\n')}\n\n${template.repositoryGuide}`
      else
        routes.push(`[Read ${kind}](${relative.slice('service/'.length)}#${body.match(/id="([^"]+)"/)![1]})`)
      expect(Object.keys(template.questions as object).sort()).toEqual([...body.matchAll(/id="([^"]+)"/g)].map(match => match[1]).sort())
      await fs.mkdir(path.dirname(file), { recursive: true })
      await fs.writeFile(file, fill(String(template.frontMatter)) + body.replace('# Title', `# Service ${kind}`).replaceAll('TODO', 'Verify the cancellation result.'))
    }
    expect((await approve(root, runId)).status).toBe('success')
    const result = await call(root, 'knowledge.inspect', check)
    expect(result.data?.summary).toMatchObject({ documents: 6, repositoryStatus: 'current' })
    expect(await call(root, 'knowledge.inspect', { ...check, spec: 2 })).toEqual(result)
  })

  it('round trips every template on absent Context and rejects placeholders, reordered or combined roles', async () => {
    const root = await repository()
    for (const kind of ['domain', 'architecture', 'decision', 'guide', 'reference', 'reflection'] as const) {
      // 只用公开请求取得骨架，测试不依赖内部规则表。
      const input = { mode: 'template', kind }
      const response = await call(root, 'knowledge.inspect', input)
      expect(response.data).toMatchObject({ kind, spec: 2 })
      const skeleton = String(response.data!.body) + (kind === 'domain' ? `\n${response.data!.repositoryGuide}` : '')
      const category = ['architecture', 'decision'].includes(kind) ? 'design' : kind === 'reflection' ? 'reflections' : 'manual'
      const file = `${category}/example.md`
      /** 构造指向首个必需标题的真实域路由。 */
      function docs(body: string): FixtureDocument[] {
        if (kind === 'domain')
          return [{ ...domain, body }]
        return [
          { ...domain, body: `${domain.body}\n[任务](${file}#answer)\n` },
          { ...SERVICE_GUIDE, relativePath: `service/${file}`, kind, body: body.replace('<a id=', '<a id="answer"></a>\n<a id=') },
        ]
      }
      // 允许本地化标题、CRLF 与已有公开别名。
      const filled = skeleton.replace('# Title', '# 标题').replaceAll('TODO', '核对拒绝样例。').replace(/^## .+$/gm, '## 约束与证据').replaceAll('\n', '\r\n')
      expect((await report(docs(filled))).summary).toMatchObject({ repositoryStatus: 'current' })
      expect((await report(docs(skeleton))).items).toContainEqual(expect.objectContaining({ code: 'AUTHORING_SECTION_EMPTY' }))
      const anchors = [...filled.matchAll(/<a id="[^"]+"><\/a>/g)].map(match => match[0])
      const [first, second] = anchors as [string, string]
      for (const body of [
        filled.replace(first, ''),
        filled.replace(first, 'TEMP').replace(second, first).replace('TEMP', second),
        filled.replace(first, '').replace(second, `${first}\n${second}`),
        filled.replace('## 约束与证据', '### 约束与证据'),
      ]) {
        expect((await report(docs(body))).summary).not.toMatchObject({ repositoryStatus: 'current' })
      }
      expect((await call(root, 'knowledge.inspect', input, { budget: { items: 1 } })).status).toBe('failed')
    }
    for (const extra of [{ kind: 'unknown' }, { spec: 1 }, { scope: check.scope }, { runId: 'bad' }])
      expect((await call(root, 'knowledge.inspect', { mode: 'template', spec: 2, kind: 'domain', ...extra })).status).toBe('failed')
    expect(await fs.readdir(root)).not.toContain('.scratch')
  })

  it('blocks empty routed answers and borrowing a child paragraph to fill its parent', async () => {
    // 直属内容为空，但嵌套标题内有真实文字。
    const body = guide.body.replace('Reject cancelled requests first.', 'TODO\n\n### Subsection\n\nA valid nested answer.')
    const actual = await report([linked, { ...guide, body }])
    expect(actual.items).not.toContainEqual(expect.objectContaining({ code: 'AUTHORING_ROUTE_OUTSIDE_TASKS' }))
    expect(actual.items).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'AUTHORING_ROUTE_EMPTY' }),
      expect.objectContaining({ code: 'AUTHORING_SECTION_EMPTY', anchor: 'ctx-procedure' }),
    ]))
  })

  it('rejects placeholder-only lists, quotes, tables, and default titles', async () => {
    expect((await report([{ ...domain, description: '<description>' }])).items).toContainEqual(expect.objectContaining({ code: 'AUTHORING_DESCRIPTION_PLACEHOLDER' }))
    for (const text of ['- TODO\n- TBD', '> - TODO\n> - 暂无', '| what | why |\n|---|---|\n| TODO | TBD |', '> ```\n> example\n> ```']) {
      const actual = await report([linked, { ...guide, body: guide.body.replace('Reject cancelled requests first.', text) }])
      expect(actual.items, text).toContainEqual(expect.objectContaining({ code: 'AUTHORING_SECTION_EMPTY', anchor: 'ctx-procedure' }))
    }
    expect((await report([{ ...domain, body: domain.body.replace('# 开发指南', '# Title') }])).items).toContainEqual(expect.objectContaining({ code: 'AUTHORING_TITLE_INVALID' }))
    expect((await report([linked, { ...guide, body: guide.body.replace('Reject cancelled requests first.', '- TODO\n- Reject cancellation.') }])).summary).toMatchObject({ errors: 0 })
  })

  it.each(['empty', 'missing'])('keeps each incoming task error for a selected child (%s)', async (fault) => {
    const root = await repository([
      { ...linked, body: `${linked.body}\n[Additional](manual/retry.md#extra)\n[Other](#unknown)\n` },
      { ...guide, body: guide.body + (fault === 'empty' ? '\n<a id="extra"></a>\n## Extra\nTODO\n' : '') },
    ])
    const scope = { kind: 'documents', ids: [guide.id] }
    const result = await call(root, 'knowledge.inspect', { ...check, scope })
    expect(result.data?.summary).toMatchObject({ documents: 1, needsUpgrade: 1, errors: 1, repositoryStatus: 'unchecked' })
    expect(result.data?.items).toContainEqual(expect.objectContaining({ path: 'context/service/domain.md', code: fault === 'empty' ? 'AUTHORING_ROUTE_EMPTY' : 'AUTHORING_ROUTE_UNRESOLVED' }))
    const { runId } = await begin(root, 'upgrade', scope)
    expect((await transactionCall(root, 'validate', { runId })).data?.outcome).toBe('candidate_edit_required')
  })

  it('rechecks unauthorized modes at commit after validation even when the content fingerprint is unchanged', async () => {
    const root = await repository([linked, guide])
    const { runId, dir } = await begin(root, 'maintain', { kind: 'documents', ids: [guide.id] })
    await fs.appendFile(path.join(dir, guide.relativePath), '\nNew evidence.\n')
    const validated = await transactionCall(root, 'validate', { runId })
    expect(validated.data?.outcome).toBe('ready_for_review')
    const { candidateFingerprint, sourceEvidenceFingerprint } = validated.data!
    // 审批指纹不包含权限位，在验证之后修改范围外文件的权限。
    const file = path.join(dir, domain.relativePath)
    const before = (await fs.stat(file)).mode & 0o777
    await fs.chmod(file, before ^ 0o100)
    const result = await transactionCall(root, 'commit', {
      runId,
      approval: { approved: true, candidateFingerprint, sourceEvidenceFingerprint, summary: 'Reviewed prior mode' },
    })
    expect(result.data?.outcome).toBe('candidate_stale')
    expect((await fs.stat(path.join(root, 'context', domain.relativePath))).mode & 0o777).toBe(before)
    expect(await fs.readFile(path.join(root, 'context', guide.relativePath), 'utf8')).toBe(documentSource(guide))
  })

  it('protects public aliases on ordinary updates even without a current caller', async () => {
    const root = await repository([{ ...linked, body: linked.body.replace('#old', '#ctx-procedure') }, guide])
    const { runId, dir } = await begin(root, 'maintain')
    const file = path.join(dir, guide.relativePath)
    await fs.writeFile(file, documentSource(guide).replace('id="old"', 'id="changed"'))
    expect((await transactionCall(root, 'validate', { runId })).diagnostics).toContainEqual(expect.objectContaining({ code: 'PUBLIC_ADDRESS_CHANGED' }))
    await fs.writeFile(file, documentSource(guide).replace('Only transient', 'Only verified transient'))
    expect((await approve(root, runId)).status).toBe('success')
  })

  it('uses the shipped writing request and refuses a new incomplete Guide before deriving records', async () => {
    const root = await repository([domain])
    // 按指南真实 JSON 请求取模板，避免文档与协议漂移。
    const writing = await fs.readFile(path.resolve(import.meta.dirname, '../../src/skills/context/references/writing.md'), 'utf8')
    const request = JSON.parse(writing.split('```json\n')[1]!.split('```')[0]!)
    const response = await call(root, request.capability, request.input)
    const { runId, dir } = await begin(root, 'maintain')
    const file = path.join(dir, guide.relativePath)
    await fs.mkdir(path.dirname(file))
    await fs.writeFile(path.join(dir, domain.relativePath), documentSource({ ...linked, body: linked.body.replace('#old', '#ctx-procedure') }))
    // 只有任务目标未填写，不能从其他章节借用答案。
    const body = String(response.data!.body).replace('# Title', '# Retry').replaceAll('TODO', 'Run a test.').replace(/(id="ctx-procedure".*\n## [^\n]+\n\n)Run a test\./, '$1TODO')
    await fs.writeFile(file, documentSource({ ...guide, body }))
    const rejected = await transactionCall(root, 'validate', { runId })
    expect(rejected.data?.outcome).toBe('candidate_edit_required')
    expect(rejected.diagnostics).toContainEqual(expect.objectContaining({ code: 'AUTHORING_ROUTE_EMPTY' }))
    expect(await fs.readdir(path.join(dir, '.meta/confirmations'))).not.toContain(guide.id)
    await fs.writeFile(file, documentSource({ ...guide, body: body.replace('TODO', 'Cancel pending work first.') }))
    expect((await approve(root, runId)).data?.outcome).toBe('committed')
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
    const reflectionBody = '# Keep release guidance accurate\n\nCheck what changes when only the version changes.\n\n<a id="ctx-trigger"></a>\n## Trigger\nVersion changed.\n\n<a id="ctx-pattern"></a>\n## Outcome\nVersion is stale.\n\n<a id="ctx-cause"></a>\n## Cause\nCopied values.\n\n<a id="ctx-correction"></a>\n## Correction\n\nExplain the forwarding mechanism and link [the service](../../../src/service.ts).\n\n<a id="ctx-boundary"></a>\n## Limits\nKeep protocol constants.\n'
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

  it.each(['omit', 'version', 'downgrade', 'scope'])('rejects a frozen upgrade policy change (%s) without cleanup', async (mutation) => {
    const root = await repository([linked, guide])
    const { runId, dir } = await begin(root, 'upgrade')
    const file = path.join(dir, '../../manifest.json')
    const manifest = JSON.parse(await fs.readFile(file, 'utf8'))
    if (mutation === 'omit')
      delete manifest.authoring
    else if (mutation === 'version')
      delete manifest.authoring.spec
    else if (mutation === 'scope')
      manifest.scope = { kind: 'domains', ids: ['service'] }
    else
      manifest.authoring.policy = 'maintain'
    await fs.writeFile(file, JSON.stringify(manifest))
    for (const action of ['validate', 'resume'] as const)
      expect((await transactionCall(root, action, { runId })).diagnostics?.[0]?.code).toBe('TRANSACTION_MANIFEST_INVALID')
    expect(await fs.readdir(dir)).toContain('service')
    expect(await fs.readdir(path.join(root, '.scratch/locks'))).toContain('context-write')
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
