import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fromMarkdown } from 'mdast-util-from-markdown'
import { toString as markdownText } from 'mdast-util-to-string'
import { describe, expect, it } from 'vitest'
import { promptRoutes } from '../../scripts/prompts.js'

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
  ['只读审查规则和证据', 'Audit', 'Read only', '—', ['audit']],
  ['检查当前知识规范状态', 'Status', 'Read only', '—', ['audit', 'knowledge-quality']],
  ['为这个空仓库初始化 Context', 'Init', 'Explicit', 'init', ['knowledge-planning', 'knowledge-quality', 'transaction']],
  ['更新这个项目的 Context', 'Update', 'Explicit', 'update', ['audit', 'knowledge-quality', 'transaction']],
  ['预览按 Context 推荐架构升级，先不写入', 'Upgrade preview', 'Read only', 'upgrade', ['upgrade', 'knowledge-quality']],
  ['按刚才的计划升级我选定的域', 'Upgrade apply', 'Explicit', 'upgrade', ['upgrade', 'knowledge-quality', 'transaction']],
  ['列出可合并内容，先不执行 Prune', 'Prune preview', 'Read only', '—', ['audit']],
  ['收敛我选定的文档', 'Prune', 'Explicit', 'prune', ['audit', 'knowledge-quality', 'transaction']],
  ['预览旧账本转换', 'Migrate preview', 'Read only', 'migrate', []],
  ['按 reconfirm 迁移旧账本', 'Migrate', 'Explicit', 'migrate', ['transaction']],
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

describe('published prompt contracts', () => {
  it.each(scenarios)('declares the route annotated for %s', (_, name, authority, command, guides) => {
    const actual = routes.find(route => route.name === name)
    expect(actual).toMatchObject({ authority, command, guides: guides.map(guide => `${guide}.md`) })
  })

  it('keeps inspection, authority and failure decisions ahead of optional work', () => {
    expect(routes).toHaveLength(scenarios.length)
    expect(headings(skill)).toEqual(['Goal', 'Start', 'State and authority', 'Routes', 'Boundaries', 'Finish'])
    expect(skill.indexOf('repository.inspect')).toBeLessThan(skill.indexOf('## Routes'))
    expect(skill).toContain('report it without resuming')
    expect(skill).toContain('先不写入')
    expect(skill).toContain('Never edit live Context')
    expect(skill).toContain('partial read')
    // 通用协议必须保留协商，也要避免常驻写入细节。
    const runtime = prompt('skills/context/references/runtime')
    // 即使没有 activeRun，入口也必须说明两类损坏警告。
    for (const code of ['WRITE_LOCK_INVALID', 'ACTIVE_RUN_INVALID', 'REQUEST_FIELD_UNKNOWN'])
      expect(runtime).toContain(code)
    expect(runtime).toContain('Propagate all other errors')
    expect(runtime).not.toContain('transaction.begin')
    // 不同故障的保存和清理边界。
    const recovery = prompt('skills/context/references/recovery')
    for (const outcome of ['backup_restored', 'candidate_completed', 'manual_recovery', 'no_trusted_copy', 'snapshot_stale', 'candidate_stale', 'approval_mismatch'])
      expect(recovery).toContain(outcome)
  })

  it('rejects ambiguous routes, undeclared authority and preview writes', () => {
    // 只改动测试字符串，检查不合法的表格变化。
    const read = skill.split('\n').find(line => line.startsWith('| Read |'))!
    for (const mutation of [
      skill.replace(read, `${read}\n${read}`),
      skill.replace('| Read only |', '| Automatic |'),
      skill.replace('[Upgrade](references/upgrade.md)', '[Transaction](references/transaction.md)'),
      skill.replace('[Reading](references/reading.md)', '[Broken](../outside.md)'),
      skill.replace('Explicit | init', 'Read only | init'),
    ]) {
      expect(mutation).not.toBe(skill)
      expect(() => promptRoutes(mutation)).toThrow()
    }
  })

  it.each(['init', 'update', 'upgrade', 'prune', 'migrate', 'compact'])('keeps %s executable from either entry', (name) => {
    // 命令既可由宿主直接加载，也可从主 Skill 找到。
    const command = prompt(`commands/${name}`)
    expect(headings(command)).toEqual(expect.arrayContaining(['Goal', 'Preconditions', 'Decision Table', 'Procedure', 'Output', 'Completion criteria']))
    expect(command).toContain('Context Operating Skill')
    for (const route of routes.filter(route => route.command === name))
      expect(command).toContain(`**${route.name}**`)
  })

  it('distinguishes confirmation-only review, architecture application and mechanical retention', () => {
    // 维护和升级入口复用事务，确认权限不同。
    const update = prompt('commands/update')
    expect(update).toContain('stop before transaction.begin')
    const upgrade = prompt('commands/upgrade')
    expect(upgrade).toContain('Omit confirmedDocumentIds')
    expect(upgrade).toContain('zero summary.errors')
    expect(upgrade).toContain('exact validated')
    expect(upgrade).toContain('policy: upgrade')
    expect(update).toContain('policy maintain')
    // 双指纹审批由共同事务约定规定。
    const transaction = prompt('skills/context/references/transaction')
    expect(transaction).toContain('candidateFingerprint and')
    expect(transaction).toContain('sourceEvidenceFingerprint')
    expect(transaction).toContain('Recorder cannot review its own work')
    expect(prompt('commands/migrate')).toContain('without Recorder edits')
    expect(prompt('commands/compact')).toContain('retention_review')
  })

  it('keeps the planning and experience gates in the role handoffs', () => {
    const plan = prompt('skills/context/references/knowledge-planning')
    const extraction = prompt('skills/context/references/experience-extraction')
    expect(plan.match(/^\d+\. /gm)).toHaveLength(9)
    for (const sample of ['Small parser', 'order transition', 'Workspace scripts', 'version bumps', 'without tests'])
      expect(plan).toContain(sample)
    expect(extraction).toContain('Skip harmless')
    expect(extraction).toContain('counterexample')
    expect(extraction).toContain('named IDs')
    expect(extraction).toContain('miss a relevant case')
    expect(prompt('internal-roles/reflector')).toContain('read-only')
    const investigator = prompt('internal-roles/investigator')
    const writing = prompt('skills/context/references/writing')
    expect(investigator).toContain('unsupported rules')
    for (const guide of [plan, writing, investigator])
      expect(guide).toContain('authority')
    for (const guide of [writing, investigator])
      expect(guide).toContain('code.paths')
    expect(plan).toContain('direct mode')
    expect(investigator).toContain('direct mode')
    expect(prompt('internal-roles/recorder')).toContain('Runtime template')
    expect(prompt('commands/init')).toContain('before staging')
    expect(prompt('commands/upgrade')).toContain('Never begin')
  })

  it('preserves the Brief and distinguishes inline handoffs from stored Feedback', () => {
    // 角色交接与持久化 Feedback 格式独立。
    const roles = prompt('skills/context/references/roles')
    expect(template(roles)).toEqual(['Goal', 'Questions', 'Scope', 'Evidence', 'Allowed writes', 'Budget', 'Expected result'])
    expect(roles).toContain('Main calls `feedback.match`')
    expect(roles).toContain('five nonempty H1 sections')
    expect(prompt('internal-roles/reflector')).toContain('feedback.match results supplied by Main')
    expect(roles).toContain('stop dependent work')
    expect(prompt('internal-roles/reflector')).toContain('five-section format')
  })

  it('keeps legacy negotiation and candidate review instructions distinct', () => {
    const runtime = prompt('skills/context/references/runtime')
    const quality = prompt('skills/context/references/knowledge-quality')
    const upgrade = prompt('skills/context/references/upgrade')
    // 新旧请求必须分开，避免严格旧响应混入新字段。
    const probes = fromMarkdown(runtime).children.flatMap(node => node.type === 'code' && node.lang === 'json' ? [JSON.parse(node.value)] : [])
    expect(probes.map(row => row.input)).toEqual([{}, { capabilityVersion: 2 }])
    const examples = fromMarkdown(quality).children.flatMap(node => node.type === 'code' && node.lang === 'json' ? [JSON.parse(node.value)] : [])
    expect(examples[0]).toMatchObject({ capability: 'knowledge.inspect', input: { mode: 'check', scope: { kind: 'repository' } } })
    expect(quality).toContain('AUTHORING_ROUTE_OUTSIDE_TASKS')
    expect(upgrade).toContain('Use the Upgrade command')
    expect(upgrade).toContain('Compare their candidateFingerprint')
    expect(prompt('commands/upgrade')).toContain('decisions only to upgrade.preview')
    for (const command of ['compact', 'migrate'])
      expect(prompt(`commands/${command}`)).toContain('Omit authoring')
    // 骨架由运行时提供，不能在指南中维护第二份独立锚点清单。
    const writing = fromMarkdown(prompt('skills/context/references/writing'))
    const requests = writing.children.flatMap(node => node.type === 'code' && node.lang === 'json' ? [JSON.parse(node.value)] : [])
    expect(requests.map(row => row.input)).toEqual([{ mode: 'template', kind: 'guide' }])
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
