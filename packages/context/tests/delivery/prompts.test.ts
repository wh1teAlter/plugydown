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
  ['只读审查规则和证据', 'Audit', 'Read only', '—', ['reading', 'audit']],
  ['为这个空仓库初始化 Context', 'Init', 'Explicit', 'init', ['writing', 'transaction']],
  ['更新这个项目的 Context', 'Update', 'Explicit', 'update', ['reading', 'audit', 'writing', 'transaction']],
  ['预览按 Context 推荐架构升级，先不写入', 'Upgrade preview', 'Read only', '—', ['reading', 'upgrade']],
  ['按刚才的计划升级我选定的域', 'Upgrade apply', 'Explicit', 'update', ['reading', 'audit', 'upgrade', 'writing', 'transaction']],
  ['列出可合并内容，先不执行 Prune', 'Prune preview', 'Read only', '—', ['reading', 'audit']],
  ['收敛我选定的文档', 'Prune', 'Explicit', 'prune', ['reading', 'audit', 'writing', 'transaction']],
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
    expect(runtime).toContain('REQUEST_FIELD_UNKNOWN')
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

  it.each(['init', 'update', 'prune', 'migrate', 'compact'])('keeps %s executable from either entry', (name) => {
    // 命令既可由宿主直接加载，也可从主 Skill 找到。
    const command = prompt(`commands/${name}`)
    expect(headings(command)).toEqual(expect.arrayContaining(['Goal', 'Preconditions', 'Decision Table', 'Procedure', 'Output', 'Completion criteria']))
    expect(command).toContain('Context Operating Skill')
    for (const route of routes.filter(route => route.command === name))
      expect(command).toContain(`**${route.name}**`)
  })

  it('distinguishes confirmation-only review, architecture application and mechanical retention', () => {
    // 同一命令的普通维护和原位重组有不同确认条件。
    const update = prompt('commands/update')
    expect(update).toContain('stop before transaction.begin')
    expect(update).toContain('Omit confirmedDocumentIds')
    expect(update).toContain('zero summary.errors')
    expect(update).toContain('exact validated')
    // 双指纹审批由共同事务约定规定。
    const transaction = prompt('skills/context/references/transaction')
    expect(transaction).toContain('candidateFingerprint and')
    expect(transaction).toContain('sourceEvidenceFingerprint')
    expect(transaction).toContain('Recorder cannot review its own work')
    expect(prompt('commands/migrate')).toContain('without Recorder edits')
    expect(prompt('commands/compact')).toContain('retention_review')
  })

  it('preserves the Brief and distinguishes inline handoffs from stored Feedback', () => {
    // 角色交接与持久化 Feedback 格式独立。
    const roles = prompt('skills/context/references/roles')
    expect(template(roles)).toEqual(['Goal', 'Questions', 'Scope', 'Evidence', 'Allowed writes', 'Budget', 'Expected result'])
    expect(roles).toMatch(/Context, Observed behavior, Outcome or correction, Evidence and\s+Reuse boundary/)
    expect(roles).toContain('stop dependent work')
    expect(prompt('internal-roles/reflector')).toContain('five-section format')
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
