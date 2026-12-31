import type { BuildReport } from '@aaplugin/kit'
import { Buffer } from 'node:buffer'
import { execFile, execFileSync } from 'node:child_process'
import { promises as fs, globSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { runProject } from '@aaplugin/kit'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { parse } from 'yaml'
import deliveries from '../../delivery.json' with { type: 'json' }
import runtimeSchema from '../../public/schemas/runtime.schema.json' with { type: 'json' }
import { verifyPrompts } from '../../scripts/prompts.js'
import { codexPluginRoot, snapshot, verifyDelivery } from '../../scripts/verify-delivery.js'
import sessionStart from '../../src/hooks/session-start/hook.js'
import { SERVICE_DOMAIN, SERVICE_GUIDE, writeContext } from '../runtime/fixture.js'

// 待验收的插件源码包根目录。
const packageRoot = path.resolve(import.meta.dirname, '../..')
// 0.12 重构前各宿主交付物的 UTF-8 字节上界，包含平台元数据。仅约束插件常驻提示词。
const promptLimits = {
  'claude-code': { core: 5200, start: 8709, read: 12992 },
  'codex': { core: 5147, start: 8656, read: 12939 },
  'cursor': { core: 5179, start: 8688, read: 12971 },
  'antigravity': { core: 5147, start: 8656, read: 12939 },
  'opencode': { core: 5147, start: 8656, read: 12939 },
  'pi': { core: 5147, start: 8656, read: 12939 },
} satisfies Record<keyof typeof deliveries, { core: number, start: number, read: number }>
// 当前测试拥有的隔离仓库根目录，由测试清理钩子回收。
let root: string
// 交付测试独占的临时业务仓库，在 finally 中清理。
let business: string
// 本轮构建返回的完整结果，供平台交付断言复用。
let build: BuildReport
// 当前测试使用的完整 AAPlugin 配置文本。
let config: string
// 只包含初始平台集合的配置，供验证扩展平台后字节不变。
let twoPlatforms: Awaited<ReturnType<typeof snapshot>>

/** 由宿主声明的工作目录、插件根和原生输入启动独立 Handler。 */
function runHandler(command: string, args: string[], cwd: string, env: NodeJS.ProcessEnv, input: object) {
  return JSON.parse(execFileSync(command, args, {
    cwd,
    env: { ...process.env, PLUGIN_DATA: '', CLAUDE_PLUGIN_DATA: '', ...env },
    input: JSON.stringify(input),
    encoding: 'utf8',
    timeout: 5000,
  }))
}

/** 从市场清单读取实际命令和参数，校验 Claude Code 与 Codex 的共同输出协议。 */
async function startMarketplace(platform: 'claude-code' | 'codex', cwd: string): Promise<string> {
  // Codex 的安装目录取决于市场清单中的相对来源。
  const marketplace = path.join(root, 'dist', platform, 'marketplace')
  const plugin = platform === 'codex' ? await codexPluginRoot(marketplace) : marketplace
  const hooks = JSON.parse(await fs.readFile(path.join(plugin, 'hooks/hooks.json'), 'utf8'))
  const handler = hooks.hooks.SessionStart[0].hooks[0]
  expect(handler.timeout).toBe(3)
  const input = { session_id: 'context-test', cwd, source: 'startup', hook_event_name: 'SessionStart' }
  const { hookSpecificOutput } = platform === 'codex'
    ? runHandler('sh', ['-c', handler.command], cwd, { PLUGIN_ROOT: plugin }, input)
    : runHandler(handler.command, handler.args.map((arg: string) => arg.replace(/^\$\{CLAUDE_PLUGIN_ROOT\}/, plugin)), cwd, { CLAUDE_PLUGIN_ROOT: plugin }, input)
  expect(hookSpecificOutput.hookEventName).toBe('SessionStart')
  return hookSpecificOutput.additionalContext
}

/** Cursor 在插件目录启动，通过 workspace_roots 传入业务目录。 */
async function startCursor(roots: string[]): Promise<string> {
  const plugin = path.join(root, 'dist/cursor/plugin')
  const hooks = JSON.parse(await fs.readFile(path.join(plugin, 'hooks/hooks.json'), 'utf8'))
  const { command } = hooks.hooks.sessionStart[0]
  return runHandler('sh', ['-c', command], plugin, { CURSOR_PLUGIN_ROOT: plugin }, {
    conversation_id: 'context-session',
    workspace_roots: roots,
    hook_event_name: 'sessionStart',
  }).additional_context
}

/** 以原生 camelCase 载荷运行 Antigravity 的相对路径命令。 */
async function startAntigravity(cwd: string): Promise<string> {
  const plugin = path.join(root, 'dist/antigravity/plugin')
  const hooks = JSON.parse(await fs.readFile(path.join(plugin, 'hooks.json'), 'utf8'))
  const { command } = hooks['aaplugin-hooks'].SessionStart[0]
  const output = runHandler('sh', ['-c', command], plugin, { PLUGIN_ROOT: plugin }, {
    conversationId: 'context-session',
    workspacePaths: [cwd],
    hookEventName: 'SessionStart',
  })
  return output.injectSteps[0].systemMessage.systemMessage
}

/** 按 OpenCode 1.x 的发现规则加载桥接入口，验证同一会话的系统提示去重。 */
async function startOpenCode(cwd: string): Promise<string> {
  const workspace = path.join(root, 'dist/opencode/workspace/.opencode')
  const entries = globSync('{plugin,plugins}/*.{ts,js}', { cwd: workspace })
  expect(entries).toEqual(['plugins/aaplugin-hooks.js'])
  const plugin = await import(pathToFileURL(path.join(workspace, entries[0]!)).href)
  const callbacks = await plugin.default({ directory: cwd })
  const output = { system: [] as string[] }
  for (let i = 0; i < 2; i++)
    await callbacks['experimental.chat.system.transform']({ sessionID: 'context-session' }, output)
  await callbacks.event({ event: { type: 'server.instance.disposed' } })
  expect(output.system).toHaveLength(1)
  return output.system[0]!
}

/** 通过 Pi 的会话事件读取隐藏消息，验证启动时不会发起新的模型请求。 */
async function startPi(cwd: string): Promise<string> {
  const plugin = await import(pathToFileURL(path.join(root, 'dist/pi/package/extensions/aaplugin-hooks.mjs')).href)
  const events = new Map<string, (event: unknown, context: unknown) => Promise<unknown>>()
  const messages: { content: string }[] = []
  plugin.default({
    /** 注册测试会话的事件回调。 */
    on: (name: string, callback: (event: unknown, context: unknown) => Promise<unknown>) => events.set(name, callback),
    /** 记录宿主收到的隐藏消息及其触发选项。 */
    sendMessage(message: { content: string }, options: unknown) {
      expect(options).toEqual({ triggerTurn: false })
      expect(message).toMatchObject({ customType: 'aaplugin-hook', details: { hookId: 'context:session-start' }, display: false })
      messages.push(message)
    },
  })
  await events.get('session_start')!({}, { cwd, sessionManager: {
    /** 返回当前测试会话的固定身份。 */
    getSessionId: () => 'context-session',
    /** 新会话没有可用于去重的历史消息。 */
    buildContextEntries: () => [],
  } })
  expect(messages).toHaveLength(1)
  return messages[0]!.content
}

beforeAll(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'plugydown-platforms-'))
  for (const entry of ['src', 'public', 'extension', 'aaplugin.config.ts', 'package.json'])
    await fs.cp(path.join(packageRoot, entry), path.join(root, entry), { recursive: true })
  // 使用注册表实际安装的依赖路径，不导入上游源码或私有 Core。
  await fs.symlink(path.join(packageRoot, 'node_modules'), path.join(root, 'node_modules'), 'dir')
  config = await fs.readFile(path.join(root, 'aaplugin.config.ts'), 'utf8')
  business = path.join(root, 'business')
  await fs.mkdir(path.join(business, '.git'), { recursive: true })
  const original = await runProject({ cwd: root, command: 'build', platforms: ['claude-code', 'codex'] })
  expect(original.success, JSON.stringify(original.diagnostics)).toBe(true)
  twoPlatforms = await snapshot(path.join(root, 'dist'))
  build = await runProject({ cwd: root, command: 'build' })
  expect(build.success, JSON.stringify(build.diagnostics)).toBe(true)
}, 60_000)

afterAll(async () => {
  if (root !== undefined)
    await fs.rm(root, { recursive: true, force: true })
})

describe('published six-platform Context delivery', () => {
  it('exercises the delivered read-only checker and both isolated upgrade examples', async () => {
    // 始终从官方分发入口解析插件根目录。
    const unit = await codexPluginRoot(path.join(root, 'dist/codex/marketplace'))
    // 随交付单元提供的离线检查器。
    const checker = path.join(unit, 'integrations/sections.mjs')
    // 校验检查器退出状态的最小消费端仓库。
    const sample = await fs.mkdtemp(path.join(root, 'sections-'))
    await fs.mkdir(path.join(sample, 'src'))
    await fs.writeFile(path.join(sample, 'src/service.ts'), 'example')
    await writeContext(sample, [SERVICE_DOMAIN])
    /** 使用样例仓库作为 cwd，不向 Runtime 传入根路径。 */
    const check = () => execFileSync(process.execPath, [checker], { cwd: sample, encoding: 'utf8', stdio: 'pipe' })
    expect(JSON.parse(check())).toMatchObject({ errors: 0 })
    await fs.appendFile(path.join(sample, 'context/service/domain.md'), '[missing](#missing)')
    expect(check).toThrow()
    // 打包后的样例在独立临时目录执行完整事务。
    const output = execFileSync(process.execPath, [path.join(unit, 'integrations/sections-demo.mjs')], { cwd: sample, encoding: 'utf8', timeout: 90000 })
    expect(output).toContain('no_change')
    expect(output).toContain('English Init')
  }, 100000)

  it.each(Object.keys(deliveries) as (keyof typeof deliveries)[])('%s ships usable Runtime, roles, Skills and licenses', async (platform) => {
    // 检查各宿主真实的命令路径，旧入口不得与重建命令一起残留。
    const unit = path.join(root, 'dist', platform, deliveries[platform])
    const files = Object.keys(await snapshot(unit))
    expect(files.filter(file => /(?:^|\/)(?:context-)?reinit(?:\.md|\/SKILL\.md)$/.test(file))).toHaveLength(1)
    expect(files.some(file => /(?:^|\/)(?:context-)?migrate(?:\.md|\/SKILL\.md)$/.test(file))).toBe(false)
    const result = await verifyDelivery(root, platform, business)
    const original = await verifyDelivery(root, 'claude-code', business)
    expect(result).toEqual(original)
    // 当前平台对应的能力兼容性说明。
    const compatibility = build.compatibility.filter(entry => entry.platform === platform)
    expect(compatibility.find(entry => entry.subject === 'runtime:context')?.level).toBe('native')
    for (const id of ['investigator', 'recorder', 'reflector']) {
      expect(compatibility.find(entry => entry.subject === `internal-role:${id}` && entry.capability === 'role-delivery')?.level)
        .toBe(['claude-code', 'cursor', 'antigravity', 'opencode'].includes(platform) ? 'native' : 'transform')
    }
    expect(compatibility.every(entry => entry.level === 'native' || entry.level === 'transform')).toBe(true)
  })

  it.each(Object.keys(deliveries) as (keyof typeof deliveries)[])('%s keeps startup within budget and counts shared prompts once', async (platform) => {
    // 从实际交付根找到包含 Skill 的目录，保留宿主头部。
    const distribution = path.join(root, 'dist', platform, deliveries[platform])
    const unit = platform === 'codex' ? await codexPluginRoot(distribution) : distribution
    const content = platform === 'opencode' ? path.join(unit, '.opencode') : unit
    // 用正式 Schema 验证随指南交付的请求与响应。
    const conforms = new Ajv2020({ strict: true }).compile(runtimeSchema)
    const actual = await verifyPrompts(root, content, platform, conforms)
    // 三项独立比较，避免通过压缩后续材料掩盖主入口增长。
    const limits = promptLimits[platform]
    expect(actual.core.bytes).toBeLessThanOrEqual(limits.core)
    expect(actual.start.bytes).toBeLessThanOrEqual(limits.start)
    expect(actual.preflight.Read!.bytes).toBeLessThanOrEqual(limits.read)
    // 比较完整必读材料，不把单个核心文件当作完整任务开销。
    const base = path.join(content, 'skills/context')
    const expected = (await Promise.all(['SKILL.md', 'references/runtime.md', 'references/reading.md'].map(file => fs.readFile(path.join(base, file)))))
      .reduce((sum, file) => sum + file.length, 0)
    expect(actual.required.Read?.bytes).toBe(expected)
    expect(actual.required.Read?.estimatedTokens).toBe(Math.ceil(expected / 3))
    expect(actual.preflight.Read).toEqual(actual.required.Read)
    expect(actual.required['Upgrade preview']!.inputs).not.toContain('references/transaction.md')
    expect(actual.deep['Upgrade apply']!.inputs).toEqual(expect.arrayContaining(['upgrade', 'recorder', 'investigator', 'references/roles.md']))
    expect(actual.deep.Init!.inputs).not.toContain('reflector')
    expect(actual.experienceInit.inputs).toEqual(expect.arrayContaining(['reflector', 'references/experience-extraction.md']))
    expect(actual.preflight.Update!.inputs).not.toContain('references/transaction.md')
    expect(actual.required.Update!.inputs).toContain('references/transaction.md')
    expect(actual.required.Update!.inputs).not.toContain('references/writing.md')
    expect(actual.deep.Update!.inputs).toContain('references/writing.md')
    expect(actual.knowledgeUpgrade.bytes).toBeGreaterThan(actual.deep['Upgrade apply']!.bytes)
    expect(actual.required['Reinit preview']!.inputs).not.toContain('references/transaction.md')
    expect(actual.deep.Reinit!.inputs).toEqual(expect.arrayContaining(['reinit', 'recorder', 'investigator', 'references/writing.md', 'references/transaction.md']))
    expect(actual.deep.Update!.inputs).not.toContain('references/upgrade.md')
    for (const row of Object.values(actual.deep))
      expect(row.inputs).toEqual([...new Set(row.inputs)])
  })

  it('detects missing references and invalid examples without touching built output', async () => {
    // 最小故障夹具只改变临时输入，正式目录和构建产物保持不变。
    const fixture = await fs.mkdtemp(path.join(root, 'bad-prompt-'))
    // 只使用当前测试拥有的临时源输入。
    const source = path.join(fixture, 'src/skills/context')
    await fs.cp(path.join(root, 'src/skills/context'), source, { recursive: true })
    const conforms = new Ajv2020({ strict: true }).compile(runtimeSchema)
    // 检查前置路径与 Schema 的失败分支，不需要构造平台清单。
    const check = () => verifyPrompts(fixture, path.join(fixture, 'src'), 'codex', conforms)
    // 分别注入不合法的格式代号和不存在的指南路径。
    const file = path.join(source, 'references/runtime.md')
    const original = await fs.readFile(file, 'utf8')
    await fs.writeFile(file, original.replace('"format":1', '"format":2'))
    await expect(check()).rejects.toThrow(/must be equal to constant/)
    await fs.writeFile(file, original.replace('](reading.md)', '](missing.md)'))
    await expect(check()).rejects.toThrow(/Missing prompt: references\/missing/)
  })

  it('validates and preserves bytes, modes and reports on repeated builds and platform expansion', async () => {
    const first = await snapshot(path.join(root, 'dist'))
    const repeated = await runProject({ cwd: root, command: 'build' })
    expect(repeated).toEqual(build)
    expect(await snapshot(path.join(root, 'dist'))).toEqual(first)
    expect((await runProject({ cwd: root, command: 'validate' })).success).toBe(true)
    expect(twoPlatforms).toEqual(Object.fromEntries(Object.entries(first).filter(([file]) => file.startsWith('claude-code/') || file.startsWith('codex/'))))
  })

  it('fails explicitly for missing Contributors and preserves the last complete output', async () => {
    const before = await snapshot(path.join(root, 'dist'))
    // 移除 Cursor 角色贡献器的故障配置，用于验证 strict 构建失败。
    const noCursor = `import { defineExtension } from '@aaplugin/kit/sdk'
${config.replace('internalRoles()]', 'withoutCursorRoles()]')}
function withoutCursorRoles() {
  const extension = internalRoles()
  return defineExtension({ ...extension, async createSession(context) {
    const session = await extension.createSession(context)
    return { ...session, contributors: session.contributors.filter(item => item.platform !== 'cursor') }
  } })
}
`
    await fs.writeFile(path.join(root, 'aaplugin.config.ts'), noCursor)
    try {
      const report = await runProject({ cwd: root, command: 'build' })
      expect(report.success).toBe(false)
      expect(report.compatibility).toEqual(expect.arrayContaining([
        expect.objectContaining({ platform: 'cursor', subject: 'internal-role:recorder', level: 'unsupported' }),
      ]))
      expect(report.compatibility.find(entry => entry.platform === 'cursor' && entry.subject === 'internal-role:recorder')?.reason).toMatch(/no compatible contributor/i)
      expect(report.diagnostics).toEqual(expect.arrayContaining([expect.objectContaining({ code: 'COMPATIBILITY_STRICT_FAILURE', platform: 'cursor' })]))
      expect(await snapshot(path.join(root, 'dist'))).toEqual(before)
    }
    finally {
      await fs.writeFile(path.join(root, 'aaplugin.config.ts'), config)
    }
  })

  it('locates the installed Runtime and retention adapter via both pinned workflow templates', async () => {
    const distribution = path.join(root, 'dist/codex/marketplace')
    const plugin = await codexPluginRoot(distribution)
    for (const name of ['guard', 'proposal']) {
      const workflow = parse(await fs.readFile(path.join(plugin, `integrations/retention-${name}.yml`), 'utf8'))
      const steps = name === 'guard' ? workflow.jobs['retention-guard'].steps : workflow.jobs.propose.steps
      const locate = steps.find((step: { run?: string }) => step.run?.includes('CONTEXT_PLUGIN_ROOT='))
      expect(locate['working-directory']).toBe('.scratch/evidence/context-distribution')
      const envFile = path.join(root, `env-${name}`)
      execFileSync('bash', ['-ec', locate.run], { cwd: distribution, env: { ...process.env, GITHUB_ENV: envFile } })
      const installed = (await fs.readFile(envFile, 'utf8')).trim().replace(/^CONTEXT_PLUGIN_ROOT=/, '')
      expect(await fs.realpath(installed)).toBe(await fs.realpath(plugin))
      for (const file of ['integrations/retention.mjs', 'runtime/context/main.mjs'])
        expect((await fs.stat(path.join(installed, file))).isFile()).toBe(true)
    }
  })

  it('n02 falls back safely on a timeout or malformed envelope without a second call', async () => {
    // 在真实插件根上只注入传输故障，不依赖实际用时。
    const pluginRoot = await codexPluginRoot(path.join(root, 'dist/codex/marketplace'))
    const cwd = await fs.mkdtemp(path.join(root, 'timeout-'))
    await fs.mkdir(path.join(cwd, '.git'))
    await writeContext(cwd, [SERVICE_DOMAIN])
    const before = await snapshot(cwd)
    const runner = vi.spyOn(process.getBuiltinModule('node:child_process'), 'execFileSync')
    try {
      runner.mockImplementationOnce(() => {
        throw Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' })
      })
      runner.mockImplementationOnce(() => '{')
      for (const hint of ['timed out', 'unavailable']) {
        const result = await sessionStart.run(
          { event: 'SessionStart', source: 'startup', sessionId: 'offline', cwd },
          { platform: 'codex', pluginData: '', pluginRoot },
        )
        expect(result).toEqual({ decision: 'continue', additionalContext: expect.stringContaining(hint) })
      }
      expect(runner).toHaveBeenCalledTimes(2)
      expect(runner.mock.calls[0]![2]).toMatchObject({ timeout: 1500 })
      expect(await snapshot(cwd)).toEqual(before)
    }
    finally {
      runner.mockRestore()
    }
  })

  it('n01/n04/n05 emits a stateless maintenance hint when upgradeable and never writes files', async () => {
    // 真实交付处理器，校验旧结构提示、合规静默、控制字符清洗与零磁盘写入。
    const plugin = await codexPluginRoot(path.join(root, 'dist/codex/marketplace'))
    const repo = await fs.realpath(await fs.mkdtemp(path.join(root, 'notice-')))
    const data = await fs.realpath(await fs.mkdtemp(path.join(root, 'private-')))
    await fs.mkdir(path.join(repo, '.git'))
    await writeContext(repo, [{ ...SERVICE_DOMAIN, description: 'Partial index. Service\nInjected\u0001text' }])
    const before = await snapshot(repo)
    /** 启动真实交付的 SessionStart 处理器。 */
    async function launch(cwd: string) {
      const result = promisify(execFile)(process.execPath, [path.join(plugin, 'hooks/session-start/handler.mjs'), 'codex'], {
        cwd,
        env: { ...process.env, PLUGIN_ROOT: plugin, PLUGIN_DATA: data },
        timeout: 5000,
      })
      result.child.stdin!.end(JSON.stringify({ session_id: 'example', cwd, source: 'startup', hook_event_name: 'SessionStart' }))
      return JSON.parse((await result).stdout)
    }
    const legacy = await launch(repo)
    expect(legacy.systemMessage).toBeUndefined()
    expect(legacy.hookSpecificOutput.additionalContext).toContain('Possible knowledge upgrade')
    expect(legacy.hookSpecificOutput.additionalContext).not.toContain('\nInjected')
    expect(Buffer.byteLength(legacy.hookSpecificOutput.additionalContext)).toBeLessThanOrEqual(4096)
    expect(await fs.readdir(data)).toEqual([])
    expect(await snapshot(repo)).toEqual(before)
    // 符合规范 2 的仓库不附加升级提示。
    const clean = await fs.realpath(await fs.mkdtemp(path.join(root, 'clean-')))
    await fs.mkdir(path.join(clean, '.git'))
    await writeContext(clean, [{
      ...SERVICE_DOMAIN,
      body: '# Service\n\nCheck service rules here.\n\n<a id="ctx-scope"></a>\n## Scope\nService only.\n\n<a id="ctx-tasks"></a>\n## Tasks\n[Check](#ctx-repo-guide)\n\n<a id="ctx-repo-guide"></a>\n## Verify\n\nCheck [service](../../src/service.ts).\n',
    }])
    const current = await launch(clean)
    expect(current.systemMessage).toBeUndefined()
    expect(current.hookSpecificOutput.additionalContext).toContain('Repository guide: service#ctx-repo-guide')
    expect(current.hookSpecificOutput.additionalContext).not.toContain('Possible knowledge upgrade')
    expect(await fs.readdir(data)).toEqual([])
  })

  it('stops at the nearest nested Git repository', async () => {
    const repo = path.join(root, 'outer')
    const nested = path.join(repo, 'nested')
    await fs.mkdir(path.join(nested, '.git'), { recursive: true })
    await fs.mkdir(path.join(repo, '.git'))
    await writeContext(repo, [SERVICE_DOMAIN, SERVICE_GUIDE])
    expect(await startMarketplace('codex', nested)).toContain('No Plugydown Context')
  })

  it('bounds Codex startup by UTF-8 bytes and marks a partial domain index', async () => {
    const repo = path.join(root, 'codex-large')
    await fs.mkdir(path.join(repo, '.git'), { recursive: true })
    const domains = Array.from({ length: 101 }, (_, index) => {
      const id = `domain-${String(index).padStart(3, '0')}`
      return { ...SERVICE_DOMAIN, relativePath: `${id}/domain.md`, id, domain: id, description: '知识领域'.repeat(4) }
    })
    await writeContext(repo, domains)
    const hint = await startMarketplace('codex', repo)
    expect(Buffer.byteLength(hint)).toBeLessThanOrEqual(4096)
    expect(hint).toContain('domain-000')
    expect(hint).toContain('domain-099')
    expect(hint).not.toContain('知识领域')
    expect(hint).toContain('Partial index')
    expect(hint).toContain('frontier.query')
  })

  it.each(['current', 'absent', 'legacy', 'incomplete'])('routes %s Context consistently across six host entry points', async (layout) => {
    // 每次从工作树子目录启动，避免将已安装插件误当成业务仓库。
    const repo = path.join(root, `startup-${layout}`)
    const nested = path.join(repo, 'packages/views')
    await fs.mkdir(nested, { recursive: true })
    await fs.writeFile(path.join(repo, '.git'), 'gitdir: ../worktrees/example')
    if (layout === 'current')
      await writeContext(repo, [SERVICE_DOMAIN, SERVICE_GUIDE])
    if (layout === 'legacy' || layout === 'incomplete')
      await fs.mkdir(path.join(repo, 'context'))
    if (layout === 'legacy')
      await fs.writeFile(path.join(repo, 'context/meta.json'), '{}')
    const before = await snapshot(repo)
    const expected = await startMarketplace('codex', nested)
    const actual = await Promise.all([
      startMarketplace('claude-code', nested),
      startCursor([nested]),
      startAntigravity(nested),
      startOpenCode(nested),
      startPi(nested),
    ])
    for (const hint of actual)
      expect(hint).toBe(expected)
    if (layout === 'current') {
      expect(expected).toContain('../..')
      expect(expected).toContain(SERVICE_DOMAIN.description)
      expect(expected).not.toContain(SERVICE_GUIDE.description)
      expect(expected).not.toContain('src/service.ts')
    }
    if (layout === 'absent')
      expect(expected).toContain('No Plugydown Context')
    if (layout === 'legacy')
      expect(expected).toContain('Legacy Context')
    if (layout === 'incomplete')
      expect(expected).toContain('repository.inspect')
    expect(await snapshot(repo)).toEqual(before)
  }, 30_000)

  it('asks for a workspace when Cursor supplies multiple roots without a cwd', async () => {
    const repo = path.join(root, 'cursor-first')
    await writeContext(repo, [SERVICE_DOMAIN, SERVICE_GUIDE])
    const hint = await startCursor([repo, business])
    expect(hint).toContain('select a workspace')
    expect(hint).not.toContain(SERVICE_DOMAIN.description)
  })

  it('rejects a canonical Agent collision before publishing', async () => {
    const before = await snapshot(path.join(root, 'dist'))
    await fs.mkdir(path.join(root, 'src/agents'), { recursive: true })
    await fs.writeFile(path.join(root, 'src/agents/recorder.md'), '---\ndescription: Conflicting canonical Agent.\n---\nCollision fixture.\n')
    try {
      const report = await runProject({ cwd: root, command: 'build' })
      expect(report.success).toBe(false)
      expect(report.diagnostics).toEqual(expect.arrayContaining([expect.objectContaining({ code: 'CONTEXT_ROLE_AGENT_COLLISION' })]))
      expect(await snapshot(path.join(root, 'dist'))).toEqual(before)
    }
    finally {
      await fs.rm(path.join(root, 'src/agents/recorder.md'))
    }
  })
})
