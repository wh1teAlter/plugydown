import type { ValidateFunction } from 'ajv'
import type { Nodes } from 'mdast'
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { fromMarkdown } from 'mdast-util-from-markdown'

// 命令和角色按 AAPlugin 生成的清单与目录验证，不生成任何产品文件。
const commands = ['init', 'update', 'upgrade', 'prune', 'migrate', 'compact'] as const

/** 主 Skill 的一条任务路由，仅供离线验收和成本统计使用。 */
interface Route {
  name: string
  intent: string
  authority: string
  /** 无命令的读取分支以破折号表示。 */
  command: string
  /** 仅包含该分支明确要求的参考文件名。 */
  guides: string[]
}

/** 提取 Markdown 语法节点，避免误把代码围栏里的示例当成真实链接或标题。 */
function* nodes(node: Nodes): Generator<Nodes> {
  yield node
  if ('children' in node) {
    for (const child of node.children)
      yield* nodes(child)
  }
}

/** 解析指定二级章节下的简单 Markdown 表格，拒绝缺列及重复表头。 */
function table(markdown: string, heading: string, header: string): string[][] {
  // 只检查指定章节，防止其他示例表被计入加载成本。
  const sections = markdown.split(`\n## ${heading}\n`)
  assert.equal(sections.length, 2, heading)
  // 单行表格不接受跨行合并或隐式缺列。
  const rows = sections[1]!.split('\n## ')[0]!.split('\n').filter(line => line.startsWith('|'))
  assert.equal(rows[0], header)
  const columns = header.split('|').length - 2
  assert.equal(rows[1], `|${'---|'.repeat(columns)}`)
  assert(rows.length > 2)
  return rows.slice(2).map((line) => {
    const cells = line.slice(1, -1).split('|').map(cell => cell.trim())
    assert(line.endsWith('|') && cells.length === columns && cells.every(Boolean), line)
    return cells
  })
}

/**
 * 从主 Skill 读取已声明的路由，不根据用户文字实现第二套路由器。
 * @param skill - 已交付的主 Skill 正文。
 * @returns 按文档顺序排列的路由及其授权和材料。
 * @throws 路由重复、引用缺失或表格形状错误时拒绝计量。
 * @remarks 构建完成后由离线测试和分发验收调用。
 */
export function promptRoutes(skill: string): Route[] {
  const rows = table(skill, 'Routes', '| Route | User intent | Authority | Command | Required guides |')
  // 路由名也是报告中的任务标识。
  const names = new Set<string>()
  return rows.map(([name, intent, authority, command, links]) => {
    assert(name && intent && authority && command && links)
    assert(!names.has(name), `Duplicate route: ${name}`)
    names.add(name)
    // 只统计这行明确指定的材料，相关链接不递归计价。
    const guides = links === '—'
      ? []
      : links.split(', ').map((link) => {
          const match = /^\[[^\]]+\]\(references\/([a-z-]+\.md)\)$/.exec(link)
          assert(match, `Invalid guide: ${link}`)
          return match[1]!
        })
    assert.equal(new Set(guides).size, guides.length)
    // 读请求不得引入写事务，实际写入必须先加载共同审批规则。
    assert(['Read only', 'Explicit', 'Coordinator', 'Existing run', 'Brief only'].includes(authority), name)
    const writes = authority === 'Explicit' || authority === 'Coordinator'
    assert.equal(guides.includes('transaction.md'), writes, name)
    if (writes)
      assert(command !== '—', name)
    if (name.endsWith(' preview') || name === 'Read' || name === 'Audit' || name === 'Status')
      assert.equal(authority, 'Read only', name)
    return { name, intent, authority, command, guides }
  })
}

/** 去掉平台拥有的 front matter 后比较完整 Markdown 正文。 */
function body(text: string): string {
  return text.replace(/^---\n[\s\S]*?\n---\n/, '').trim()
}

/** 从面向用户的实际定位表提取命令路径，支持表中的保留名称例外。 */
function commandPaths(runtime: string, platform: string) {
  // 区分 Claude Code 与 Codex 等相近名称。
  const rows = table(runtime, 'Find the selected workflow', '| Host | Command body relative to skills/context/ |')
  // 当前宿主必须恰好命中一个定位规则。
  const matches = rows.filter(([hosts]) => hosts!.toLowerCase().split(', ').map(host => host.replaceAll(' ', '-')).includes(platform))
  assert.equal(matches.length, 1, platform)
  const [template, exception] = matches[0]![1]!.split(', except ')
  assert(template && template.includes('NAME'))
  return commands.map((name) => {
    // OpenCode 的 init 与 Pi 的 compact 保留宿主命令名。
    const prefix = `${name} uses `
    const location = exception?.startsWith(prefix) ? exception.slice(prefix.length) : template
    assert(location.startsWith('`') && location.endsWith('`'))
    return [name, location.slice(1, -1).replace('NAME', name)] as const
  })
}

/** 参考中的 JSON 必须是合法请求、响应或明确标注的候选去向示例。 */
function checkExample(name: string, code: string, conforms: ValidateFunction): void {
  // 只校验文档中的示例数据，不执行请求。
  const value = JSON.parse(code)
  if (Array.isArray(value)) {
    // 将单独展示的 decisions 字段放入完整请求，复用公开协议校验。
    assert(name === 'examples.md' && value.length > 0)
    assert(conforms({
      protocol: 'plugydown.context.runtime',
      format: 1,
      capability: 'upgrade.preview',
      input: { scope: { kind: 'repository' }, snapshotFingerprint: 'a'.repeat(64), runId: '00000000-0000-4000-8000-000000000001', decisions: value },
    }), JSON.stringify(conforms.errors))
  }
  else {
    assert(conforms(value), JSON.stringify(conforms.errors))
  }
}

/**
 * 检查安装单元中的真实提示词路径、正文与示例，按每个文件首次整份加载计算预算。
 * @param packageRoot - 产品源码根目录。
 * @param content - 已解析的宿主内容根目录，OpenCode 使用 .opencode。
 * @param platform - delivery.json 中的宿主键。
 * @param conforms - 正式 Runtime 协议的 Ajv 校验函数。
 * @returns 按路由去重的字节和估算 token 成本，不含 Runtime 响应或模型生成内容。
 * @throws 文件缺失、越界、正文变化或示例不合法时中止。
 * @remarks 构建后只读执行。结果描述所要求的材料，不能证明模型的实际加载行为。
 */
export async function verifyPrompts(packageRoot: string, content: string, platform: string, conforms: ValidateFunction) {
  // 依据交付单元内的主 Skill 解释全部相对路径。
  const base = path.join(content, 'skills/context')
  // 原始 Skill 作为正文和参考资源的比对依据。
  const source = path.join(packageRoot, 'src/skills/context')
  // 主 Skill 保留平台元数据参与成本统计。
  const skill = await fs.readFile(path.join(base, 'SKILL.md'), 'utf8')
  assert.equal(body(skill), body(await fs.readFile(path.join(source, 'SKILL.md'), 'utf8')))
  assert(skill.includes('../../runtime/agents/index.md'))
  // 按输入名称去重，便于报告各分支实际依赖。
  const files = new Map([['SKILL.md', skill]])
  for (const name of (await fs.readdir(path.join(source, 'references'))).sort()) {
    // 只验收同目录的 Markdown 指南。
    assert.match(name, /^[a-z-]+\.md$/)
    // 指南使用主 Skill 相对路径作为身份。
    const file = `references/${name}`
    const delivered = await fs.readFile(path.join(base, file), 'utf8')
    assert.equal(delivered, await fs.readFile(path.join(source, file), 'utf8'))
    files.set(file, delivered)
  }
  // 检查真实链接和围栏，含按需加载的例子。
  const examples = new Set<string>()
  // 访问过的文件同时充当待检查队列，循环引用只检查一次。
  const reachable = new Set(['SKILL.md'])
  for (const file of reachable) {
    const text = files.get(file)
    assert(text, `Missing prompt: ${file}`)
    for (const node of nodes(fromMarkdown(body(text)))) {
      if (node.type === 'link') {
        assert.match(node.url, /^(?:references\/)?[a-z-]+\.md$/)
        reachable.add(path.posix.join(path.posix.dirname(file), node.url))
      }
      if (node.type === 'code' && node.lang === 'json') {
        checkExample(path.basename(file), node.value, conforms)
        examples.add(file)
      }
    }
  }
  assert.deepEqual(reachable, new Set(files.keys()), 'Unreachable prompt guide')
  for (const name of ['runtime', 'upgrade', 'examples', 'transaction', 'writing', 'knowledge-quality'])
    assert(examples.has(`references/${name}.md`), `Missing JSON examples in ${name}`)
  // 根据随插件交付的调用参考定位各宿主命令正文。
  const runtime = files.get('references/runtime.md')!
  for (const [name, relative] of commandPaths(runtime, platform)) {
    // 严格限制命令定位于已经过交付检查的内容目录内。
    const location = path.resolve(base, relative)
    assert(location.startsWith(content + path.sep))
    const delivered = await fs.readFile(location, 'utf8')
    assert.equal(body(delivered), body(await fs.readFile(path.join(packageRoot, 'src/commands', `${name}.md`), 'utf8')))
    files.set(name, delivered)
  }

  // 阅读角色索引中的真实链接，避免推测角色交付类型。
  const index = await fs.readFile(path.join(content, 'runtime/agents/index.md'), 'utf8')
  files.set('role-index', index)
  for (const node of nodes(fromMarkdown(index))) {
    if (node.type !== 'link')
      continue
    // 只统计索引实际指向的角色定义。
    const location = path.resolve(content, 'runtime/agents', node.url)
    assert(location.startsWith(content + path.sep))
    files.set(path.basename(node.url, '.md'), await fs.readFile(location, 'utf8'))
  }

  /** 同一条路径内只计算一次，保留可复查的文件列表。 */
  const measure = (names: string[]) => {
    // 仅记录相对职责名称，避免暴露机器路径。
    const inputs = [...new Set(names)]
    // 每次累加完整交付文件的 UTF-8 字节。
    const bytes = inputs.reduce((sum, name) => {
      const text = files.get(name)
      assert(text, `Missing prompt input: ${name}`)
      return sum + Buffer.byteLength(text)
    }, 0)
    return { bytes, estimatedTokens: Math.ceil(bytes / 3), inputs }
  }
  // 普通首轮包含主 Skill 与通用调用协议。
  const start = ['SKILL.md', 'references/runtime.md']
  // 必需材料直接读取唯一的用户意图表。
  const routes = promptRoutes(skill)
  assert.deepEqual(new Set(routes.map(route => route.command)), new Set(['—', ...commands]))
  // 不含条件分支和角色的基本成本。
  const required = Object.fromEntries(routes.map(route => [
    route.name,
    measure([...start, ...route.guides.map(name => `references/${name}`), ...(route.command === '—' ? [] : [route.command])]),
  ]))
  // 确认分支不加载写作材料，首次评估只读操作入口与检查指南。
  const preflight = Object.fromEntries(routes.map(route => [
    route.name,
    measure(required[route.name]!.inputs.filter(name => name !== 'references/transaction.md')),
  ]))
  // Deep 场景按有正文编辑计算。Migrate 无作者，经验提炼为条件分支。
  const deep = Object.fromEntries(['Init', 'Update', 'Upgrade apply', 'Prune', 'Migrate'].map(name => [
    name,
    measure([...required[name]!.inputs, 'references/roles.md', 'role-index', 'investigator', ...(name === 'Migrate' ? [] : ['references/writing.md', 'recorder'])]),
  ]))
  // 知识升级在结构升级之外追加经验提炼指南与只读 Reflector。
  const knowledgeUpgrade = measure([...deep['Upgrade apply']!.inputs, 'references/experience-extraction.md', 'reflector'])
  const experienceInit = measure([...deep.Init!.inputs, 'references/experience-extraction.md', 'reflector'])
  return { core: measure(['SKILL.md']), start: measure(start), preflight, required, deep, knowledgeUpgrade, experienceInit }
}
