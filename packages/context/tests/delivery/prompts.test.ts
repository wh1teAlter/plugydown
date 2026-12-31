import type { PreviewInput, TransactionBeginInput } from '../../src/runtime/protocol.js'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fromMarkdown } from 'mdast-util-from-markdown'
import { toString as markdownText } from 'mdast-util-to-string'
import { describe, expect, it } from 'vitest'
import { promptRoutes } from '../../scripts/prompts.js'
import { parseRequest } from '../../src/runtime/protocol.js'

// 仅从源文件加载，不假定单测前已有构建产物。
const root = path.resolve(import.meta.dirname, '../..')

/** 读取产品唯一 Markdown 源并略过交给 AAPlugin 的元数据。 */
function prompt(name: string): string {
  return readFileSync(path.join(root, 'src', `${name}.md`), 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '')
}

// 按实际声明的路由验收，用户示例的意图由人工标注。
const skill = prompt('skills/context/SKILL')
// 由主 Skill 导出的实际路由声明。
const routes = promptRoutes(skill)
// 每条用例独立声明预期授权、命令和按需材料，不假设模型一定能选中它。
const scenarios = [
  ['解释这段代码的例外，别改文件', 'Read', 'Read only', '—', ['reading']],
  ['只读审查规则和证据', 'Audit', 'Read only', '—', ['audit', 'knowledge-quality']],
  ['检查当前知识规范状态', 'Status', 'Read only', '—', ['audit', 'knowledge-quality']],
  ['为这个空仓库初始化 Context', 'Init', 'Explicit', 'init', ['knowledge-planning', 'knowledge-quality', 'transaction']],
  ['更新这个项目的 Context', 'Update', 'Explicit', 'update', ['audit', 'knowledge-quality', 'transaction']],
  ['预览按 Context 推荐架构升级，先不写入', 'Upgrade preview', 'Read only', 'upgrade', ['upgrade', 'knowledge-quality']],
  ['按刚才的计划升级我选定的域', 'Upgrade apply', 'Explicit', 'upgrade', ['upgrade', 'knowledge-quality', 'transaction']],
  ['列出可合并内容，先不执行 Prune', 'Prune preview', 'Read only', '—', ['audit', 'knowledge-quality']],
  ['收敛我选定的文档', 'Prune', 'Explicit', 'prune', ['audit', 'knowledge-quality', 'transaction']],
  ['预览从零重建 Context', 'Reinit preview', 'Read only', 'reinit', ['knowledge-planning', 'knowledge-quality']],
  ['按已审计划重建整个仓库的 Context', 'Reinit', 'Explicit', 'reinit', ['knowledge-planning', 'knowledge-quality', 'transaction']],
  ['估算可淘汰的确认数', 'Compact preview', 'Read only', 'compact', []],
  ['由已授权主线协调器执行保留计划', 'Compact', 'Coordinator', 'compact', ['transaction']],
  ['继续刚才中断的已授权事务', 'Recovery', 'Existing run', '—', ['recovery']],
  ['判断这次纠正能否复用', 'Feedback', 'Brief only', '—', ['roles']],
] as const

/** 只取实际二级标题，正文里的示例不能冒充章节。 */
function headings(text: string): string[] {
  return fromMarkdown(text).children.flatMap(node => node.type === 'heading' && node.depth === 2 ? [markdownText(node)] : [])
}

/** 角色输入与内联输出各自只有一份有序标题模板。 */
function template(text: string): string[] {
  // 仅采集内嵌 Markdown 模板的标题。
  const templates = fromMarkdown(text).children.flatMap(node => node.type === 'code' && node.lang === 'markdown' ? [node.value] : [])
  expect(templates).toHaveLength(1)
  return headings(templates[0]!)
}

/** 只取本节的真实内容，让其他章节或围栏里的同名示例无法代替工作流约束。 */
function section(text: string, name: string) {
  // 首个 H2 的位置可能是零，缺失时明确失败。
  const nodes = fromMarkdown(text).children
  const start = nodes.findIndex(node => node.type === 'heading' && node.depth === 2 && markdownText(node) === name)
  expect(start, name).toBeGreaterThanOrEqual(0)
  const end = nodes.findIndex((node, index) => index > start && node.type === 'heading' && node.depth <= 2)
  const content = nodes.slice(start + 1, end < 0 ? undefined : end).filter(node => node.type !== 'code')
  expect(content, name).not.toHaveLength(0)
  return content
}

/** 用正式解析器检查示例请求的跨字段约束，排除响应和单独的去向数组。 */
function requests(guide: string) {
  return fromMarkdown(prompt(`skills/context/references/${guide}`)).children.flatMap((node) => {
    if (node.type !== 'code' || node.lang !== 'json')
      return []
    // 参考中既有请求又有响应，只有请求带 input。
    const value = JSON.parse(node.value)
    return value.input === undefined ? [] : [parseRequest(value)]
  })
}

describe('published prompt contracts', () => {
  it.each(scenarios)('declares the route annotated for %s', (_, name, authority, command, guides) => {
    const actual = routes.find(route => route.name === name)
    expect(actual).toMatchObject({ authority, command, guides: guides.map(guide => `${guide}.md`) })
  })

  it('places inspection and read-only limits before routing and preserves recovery outcomes', () => {
    expect(routes).toHaveLength(scenarios.length)
    // 只检查有执行顺序要求的章节，不固定其余说明的标题或排版。
    const order = headings(skill).filter(name => ['Start', 'State and authority', 'Routes'].includes(name))
    expect(order).toEqual(['Start', 'State and authority', 'Routes'])
    expect(markdownText(section(skill, 'Start'))).toContain('repository.inspect')
    // 只读限制必须独立可见，后文的演练授权不能替代预览边界。
    const limits = section(skill, 'State and authority').find(node => markdownText(node).includes('先不写入'))
    expect(limits).toBeDefined()
    for (const term of ['staging', 'Git evidence', 'Feedback', 'resume', 'dry run'])
      expect(markdownText(limits!)).toContain(term)
    // 即使没有 activeRun，也必须识别两种损坏告警。只有协商拒绝允许降级。
    const runtime = prompt('skills/context/references/runtime')
    const negotiation = markdownText(section(runtime, 'Negotiate extensions'))
    for (const code of ['WRITE_LOCK_INVALID', 'ACTIVE_RUN_INVALID', 'REQUEST_FIELD_UNKNOWN', 'activeRun', '{"capabilities":true}'])
      expect(negotiation).toContain(code)
    expect(requests('runtime').map(({ capability, input }) => [capability, input])).toEqual([
      ['repository.inspect', {}],
      ['repository.inspect', { capabilityVersion: 2 }],
    ])
    // 各结局在决策表中有处置说明，不能仅在场景示例里提及。
    const recovery = markdownText(section(prompt('skills/context/references/recovery'), 'Decision Table'))
    for (const outcome of ['backup_restored', 'candidate_completed', 'manual_recovery', 'no_trusted_copy', 'snapshot_stale', 'candidate_stale', 'approval_mismatch', 'abandoned', 'dry_run', 'no_change'])
      expect(recovery).toContain(outcome)
  })

  it('rejects ambiguous routes, undeclared authority and preview writes', () => {
    // 对指定路由行做变异，不依赖链接显示名或首次提到某文件的位置。
    const rows = skill.split('\n')
    const read = rows.find(line => line.startsWith('| Read |'))!
    const preview = rows.find(line => line.startsWith('| Upgrade preview |'))!
    const init = rows.find(line => line.startsWith('| Init |'))!
    for (const mutation of [
      skill.replace(read, `${read}\n${read}`),
      skill.replace(read, read.replace('Read only', 'Automatic')),
      skill.replace(preview, preview.replace('references/upgrade.md', 'references/transaction.md')),
      skill.replace(read, read.replace('references/reading.md', '../outside.md')),
      skill.replace(init, init.replace('Explicit', 'Read only')),
    ]) {
      expect(mutation).not.toBe(skill)
      expect(() => promptRoutes(mutation)).toThrow()
    }
  })

  it.each(['init', 'update', 'upgrade', 'prune', 'reinit', 'compact'])('keeps %s executable from either entry', (name) => {
    const command = prompt(`commands/${name}`)
    expect(headings(command)).toEqual(expect.arrayContaining(['Goal', 'Preconditions', 'Decision Table', 'Procedure', 'Output', 'Completion criteria']))
    // 宿主直调和自然语言入口必须在前提中指向同一路由，不限定是否加粗。
    const preconditions = markdownText(section(command, 'Preconditions'))
    expect(preconditions).toContain('Skill')
    for (const route of routes.filter(route => route.command === name))
      expect(preconditions).toContain(route.name)
  })

  it('binds confirmation-only Update to reviewed IDs and approval to both fingerprints', () => {
    const begin = requests('transaction').find(request => request.action === 'begin')
    expect(begin).toMatchObject({
      capability: 'transaction',
      action: 'begin',
      input: { command: 'update', authoring: { policy: 'maintain' }, scope: { kind: 'documents' }, confirmedDocumentIds: expect.any(Array) },
    })
    // 直接核对示例的选区与确认对象，不锁定示例 ID。
    const input = begin!.input as TransactionBeginInput
    expect(input.scope).toEqual({ kind: 'documents', ids: input.confirmedDocumentIds })
    // 两个指纹必须与批准字段出现在同一步，不能由不同示例拼凑通过。
    const procedure = section(prompt('skills/context/references/transaction'), 'Procedure')
    const steps = procedure.flatMap(node => node.type === 'list' ? node.children : [])
    const commit = steps.find(step => markdownText(step).includes('candidateFingerprint'))
    expect(commit).toBeDefined()
    for (const field of ['commit', 'approved=true', 'summary', 'sourceEvidenceFingerprint'])
      expect(markdownText(commit!)).toContain(field)
    expect(markdownText(section(prompt('commands/compact'), 'Procedure'))).toContain('retention_review')
  })

  it('binds full rebuild to its own preview and strict policy', () => {
    const flow = markdownText(section(prompt('commands/reinit'), 'Procedure'))
    for (const field of ['repository.inspect', 'planFingerprint', 'reinitFingerprint', 'knowledge.inspect', 'ready_for_review'])
      expect(flow).toContain(field)
    const examples = requests('examples')
    expect(examples).toContainEqual(expect.objectContaining({ capability: 'repository.inspect', input: { reinit: true } }))
    expect(examples.find(item => item.action === 'begin' && 'reinitFingerprint' in item.input)?.input).toMatchObject({
      command: 'reinit',
      scope: { kind: 'repository' },
      mode: 'deep',
      authoring: { policy: 'init' },
      dryRun: true,
    })
  })

  it('keeps planning, quality and source coverage on their intended paths', () => {
    // 调查问题是覆盖契约，示例场景的名称和文案可独立演进。
    const plan = prompt('skills/context/references/knowledge-planning')
    const questions = section(plan, 'Investigation').flatMap(node => node.type === 'list' && node.ordered ? node.children : [])
    expect(questions).toHaveLength(9)
    // 规划和写作共用质量准则。正文效果由宿主回放评估，不按英文短语重复次数判断。
    const writing = prompt('skills/context/references/writing')
    for (const guide of [plan, writing]) {
      const links = fromMarkdown(guide).children.flatMap(node => node.type === 'paragraph' ? node.children.filter(child => child.type === 'link') : [])
      expect(links).toContainEqual(expect.objectContaining({ url: 'knowledge-quality.md' }))
    }
    expect(writing).toContain('code.paths')
    const quality = prompt('skills/context/references/knowledge-quality')
    // 分类规则只维护一份，独立于九项调查和文档级的确认状态。
    const classification = section(quality, 'Classify each claim').map(node => markdownText(node)).join('\n')
    expect(classification.split('\n').filter(line => line.startsWith('| ')).slice(1).map(line => line.split('|')[1]!.trim()))
      .toEqual(['Restatement', 'Enforceable', 'Judgment'])
    const coverage = markdownText(section(quality, 'Coverage and Status'))
    for (const field of ['AUTHORING_ROUTE_OUTSIDE_TASKS', 'AUTHORING_REVIEW_*', 'summary.advice', 'repositoryStatus'])
      expect(coverage).toContain(field)
    // 策略示例须与工作流配对。语义准则的措辞不参与匹配。
    const policies = markdownText(section(quality, 'Writing')).split('\n').filter(row => row.includes('"policy"'))
    for (const [workflow, policy] of [['Init', 'init'], ['Update', 'maintain'], ['Prune', 'maintain'], ['Upgrade', 'upgrade']] as const) {
      const row = policies.find(line => line.includes(workflow) && JSON.parse(line.split('|')[2]!).policy === policy)
      expect(row, workflow).toBeDefined()
    }
    // 只读入口不加载 Prune 命令，仍须给出增长和写作检查的入口。
    const audit = prompt('skills/context/references/audit')
    expect(markdownText(section(audit, 'Claim inventory'))).toContain('Prune preview')
    for (const field of ['growth.measure', 'knowledge.inspect', 'AUTHORING_REVIEW_*'])
      expect(audit).toContain(field)
    const prune = markdownText(section(prompt('commands/prune'), 'Procedure'))
    for (const field of ['PRUNE_COVERAGE_LOST', 'code.paths', 'evidencePaths', 'codeRetirements', 'capabilityVersion', 'releasedPaths', 'replacementPaths', 'verificationPaths'])
      expect(prune).toContain(field)
  })

  it('carries the same task replay through planning, writing and semantic review', () => {
    // 三个复核问题由同一份指南维护，不在角色中复制答案。
    const quality = prompt('skills/context/references/knowledge-quality')
    const replay = section(quality, 'Task replay').map(node => markdownText(node)).join('\n')
    expect(replay.split('\n').filter(row => row.startsWith('| ')).slice(1).map(row => row.split('|')[1]!.trim()))
      .toEqual(['Decision', 'Destination', 'Source'])
    expect(replay).toContain('direct')
    expect(replay).toContain('code.paths')
    expect(replay).toContain('section.read')
    expect(replay).toContain('candidateFingerprint')
    // 复验只针对仍有候选的语义审查阶段，不能在演练清理后复用旧稿。
    const steps = section(prompt('skills/context/references/transaction'), 'Procedure').flatMap(node => node.type === 'list' ? node.children : [])
    const review = steps.find(step => markdownText(step).includes('ready_for_review'))
    expect(review).toBeDefined()
    expect(markdownText(review!)).toMatch(/task replay/i)
    for (const name of ['Init', 'Reinit', 'Update', 'Prune']) {
      const route = routes.find(row => row.name === name)!
      expect(route.guides).toContain('knowledge-quality.md')
      expect(markdownText(section(prompt(`commands/${route.command}`), 'Procedure')), name).toMatch(/task replay/i)
    }
    // 独立角色只收到交接中的相关材料，不能假定已加载主会话的指南。
    for (const name of ['investigator', 'recorder'])
      expect(prompt(`internal-roles/${name}`)).toMatch(/task replay/i)
    for (const name of ['knowledge-planning', 'roles', 'audit', 'writing'])
      expect(prompt(`skills/context/references/${name}`)).toMatch(/task replay/i)
  })

  it('pairs the retirement probe and both kinds of exact replacement in the published rehearsal', () => {
    // 先以生产解析器读取示例，再独立核对策略、探测与用途。
    const examples = requests('examples')
    const probe = examples.find(item => item.capability === 'repository.inspect' && 'capabilityVersion' in item.input && item.input.capabilityVersion === 3)
    expect(probe).toBeDefined()
    const begin = examples.find(item => item.action === 'begin' && 'codeRetirements' in item.input)
    expect(begin?.input).toMatchObject({
      command: 'prune',
      mode: 'deep',
      dryRun: true,
      authoring: { policy: 'maintain' },
      codeRetirements: expect.arrayContaining([
        expect.objectContaining({ basis: 'restatement', replacementPaths: [expect.any(String)] }),
        expect.objectContaining({ basis: 'enforced', replacementPaths: [expect.any(String)], verificationPaths: [expect.any(String)] }),
      ]),
    })
  })

  it('preserves the Brief and distinguishes inline handoffs from stored Feedback', () => {
    const roles = prompt('skills/context/references/roles')
    expect(template(roles)).toEqual(['Goal', 'Questions', 'Scope', 'Evidence', 'Allowed writes', 'Budget', 'Expected result'])
    const feedback = markdownText(section(roles, 'Feedback'))
    for (const field of ['feedback.match', 'context', 'observedBehavior', 'outcomeOrCorrection', 'reuseBoundary', 'suggestedId'])
      expect(feedback).toContain(field)
    // 直接检查交付的 Feedback 范例。五个存储标题独立于 Reflector 的六个交接标题。
    const blocks = fromMarkdown(roles).children.flatMap(node => node.type === 'code' && node.lang === 'text' ? [node.value] : [])
    expect(blocks).toHaveLength(1)
    const nodes = fromMarkdown(blocks[0]!).children
    expect(nodes.filter(node => node.type === 'heading' && node.depth === 1).map(node => markdownText(node)))
      .toEqual(['Context', 'Observed behavior', 'Outcome or correction', 'Evidence', 'Reuse boundary'])
    // 每个 H1 后有内容即可，允许列表等非段落形式。
    for (const [index, node] of nodes.entries()) {
      if (node.type === 'heading' && node.depth === 1) {
        expect(nodes[index + 1]?.type).not.toBe('heading')
        expect(markdownText(nodes[index + 1]!).trim()).not.toBe('')
      }
    }
  })

  it('distinguishes live checks, templates and the two candidate requests', () => {
    expect(requests('writing')).toMatchObject([{ capability: 'knowledge.inspect', input: { mode: 'template', kind: 'guide' } }])
    expect(requests('knowledge-quality')).toMatchObject([{ capability: 'knowledge.inspect', input: { mode: 'check', scope: { kind: 'repository' } } }])
    // 两个请求共用运行和选区，只有升级盘点接受原计划指纹、外部路径和去向。
    const candidates = requests('examples').filter(row => ['upgrade.preview', 'knowledge.inspect'].includes(row.capability) && 'runId' in row.input)
    expect(candidates).toHaveLength(2)
    const preview = candidates.find(row => row.capability === 'upgrade.preview')!.input as PreviewInput
    const check = candidates.find(row => row.capability === 'knowledge.inspect')!.input
    const live = requests('upgrade').find(row => row.capability === 'upgrade.preview')!.input as PreviewInput
    expect(preview).toMatchObject({
      runId: expect.any(String),
      snapshotFingerprint: expect.any(String),
      scope: live.scope,
      externalPaths: live.externalPaths,
    })
    expect(check).toMatchObject({ mode: 'check', scope: preview.scope, runId: preview.runId })
    for (const field of ['snapshotFingerprint', 'externalPaths', 'decisions'])
      expect(check).not.toHaveProperty(field)
    expect(markdownText(section(prompt('skills/context/references/upgrade'), 'Candidate comparison'))).toContain('candidateFingerprint')
  })

  it.each([
    ['investigator', ['Findings', 'Evidence', 'Conflicts', 'Unverified', 'Affected Documents', 'Review Verdict']],
    ['recorder', ['Changed Documents', 'Section Mapping', 'Preserved Decisions', 'Evidence Coverage', 'Deferred Changes', 'Validation Required']],
    ['reflector', ['Pattern', 'Trigger', 'Supporting Evidence', 'Counterexamples', 'Reuse Boundary', 'Recommendation']],
  ] as const)('checks the %s output separately from the instructions', (name, expected) => {
    // 交接模板只能来自该角色的规范定义。
    const role = prompt(`internal-roles/${name}`)
    expect(headings(role)).toEqual(['Goal', 'Authority', 'Decision Table', 'Stop conditions', 'Output'])
    expect(template(role)).toEqual(expected)
  })
})
