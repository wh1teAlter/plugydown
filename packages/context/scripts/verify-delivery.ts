import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { parse } from 'yaml'
import { snapshot } from '../../../scripts/snapshot.ts'
import deliveries from '../delivery.json' with { type: 'json' }
import pkg from '../package.json' with { type: 'json' }
import runtimeSchema from '../public/schemas/runtime.schema.json' with { type: 'json' }
import { verifyPrompts } from './prompts.ts'

export { snapshot }

// 交付验收要求完整保留的三种内部角色身份。
const roleIds = ['investigator', 'recorder', 'reflector']
// 用于验证真实 Runtime 响应的公开协议 Schema 校验器。
const conforms = new Ajv2020({ strict: true }).compile(runtimeSchema)
// 交付验收使用的 Runtime 请求协议标识。
const protocol = 'plugydown.context.runtime'

/** 在业务仓库 cwd 启动已构建 Runtime，验证唯一响应且限制进程时间和输出大小。 */
function request(file: string, cwd: string, capability = 'repository.inspect', input: object = {}, action?: 'begin' | 'validate'): Promise<unknown> {
  // 同时核对发送给交付入口的请求和实际响应。
  const payload = { protocol, format: 1, capability, input, ...(action && { action }) }
  assert(conforms(payload), JSON.stringify(conforms.errors))
  return new Promise((resolve, reject) => {
    // 当前目录下的实际子路径或受控启动的子进程。
    const child = execFile(process.execPath, [file], { cwd, timeout: 10_000, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
      if (error !== null) {
        reject(error)
        return
      }
      try {
        assert.equal(stderr, '')
        // 真实子进程返回并通过公开 Schema 校验的唯一 JSON 响应。
        const response: unknown = JSON.parse(stdout)
        assert(conforms(response), JSON.stringify(conforms.errors))
        resolve(response)
      }
      catch (error) {
        reject(error)
      }
    })
    child.stdin!.end(JSON.stringify(payload))
  })
}

/** 用固定测试证据调用交付后的事务入口，验证代码去向可用且演练不切换正式树。 */
async function rehearseRetirement(main: string, root: string): Promise<void> {
  // 在已通过 Spec 2 检查的样本中加入可直接查到的配置事实。
  const file = 'demo/domain.md'
  const original = await fs.readFile(path.join(root, 'context', file), 'utf8')
  await fs.writeFile(path.join(root, 'options.json'), '{"retries":2}\n')
  await fs.writeFile(path.join(root, 'context', file), original
    .replace('kind: domain', 'kind: domain\ncode:\n  paths: [options.json]')
    .replace('# Development', '# Development\nRetries default to two.'))
  const before = await snapshot(path.join(root, 'context'))
  // 固定 Git 证据仅用于隔离夹具，交付验证不访问开发仓库的 Git。
  const gitEvidencePath = '.scratch/evidence/retirement'
  const evidence = path.join(root, gitEvidencePath)
  const head = 'a'.repeat(40)
  await fs.mkdir(path.join(root, '.git'))
  await fs.mkdir(evidence, { recursive: true })
  await fs.writeFile(path.join(evidence, 'head.txt'), `${head}\n`)
  await fs.writeFile(path.join(evidence, 'mid-operation.json'), '{"active":false}')
  await fs.writeFile(path.join(evidence, 'status.bin'), `# branch.oid ${head}\0# branch.head main\0`)
  const result = await request(main, root, 'transaction', {
    command: 'prune',
    mode: 'deep',
    authoring: { policy: 'maintain' },
    dryRun: true,
    scope: { kind: 'documents', ids: ['demo'] },
    gitEvidencePath,
    evidencePaths: [],
    codeRetirements: [{ documentId: 'demo', basis: 'restatement', releasedPaths: ['options.json'], replacementPaths: ['options.json'] }],
  }, 'begin')
  assert.partialDeepStrictEqual(result, { status: 'success', data: { outcome: 'staged' } })
  const { runId, candidatePath } = (result as { data: { runId: string, candidatePath: string } }).data
  assert.equal(candidatePath, `.scratch/runs/${runId}/candidate/context`)
  await fs.writeFile(path.join(root, candidatePath, file), original)
  assert.partialDeepStrictEqual(await request(main, root, 'transaction', { runId }, 'validate'), {
    status: 'dry_run',
    data: { outcome: 'validated' },
  })
  assert.deepEqual(await snapshot(path.join(root, 'context')), before)
  await assert.rejects(fs.stat(path.join(root, '.scratch/runs', runId)), { code: 'ENOENT' })
}

/** 若本机 PATH 存在 agy CLI，则执行官方严格校验；缺失时显式报告跳过而不破坏离线 CI。 */
function verifyAntigravityCli(pluginDir: string): Promise<'verified' | 'skipped'> {
  return new Promise((resolve, reject) => {
    execFile('agy', ['plugin', 'validate', '--strict', '--json', pluginDir], { timeout: 15_000, maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
      if (error !== null) {
        // 区分 CLI 未安装（ENOENT）与官方校验失败。
        const code = 'code' in error ? error.code : undefined
        if (code === 'ENOENT') {
          resolve('skipped')
          return
        }
        reject(new Error(`agy plugin validate failed: ${stderr || stdout || error.message}`))
        return
      }
      resolve('verified')
    })
  })
}

/**
 * 从 Codex 清单定位 Context 的实际安装来源。
 * @param distribution - 构建完成的 Marketplace 根目录。
 * @returns 安装来源的绝对路径。
 * @throws 清单缺失、条目不唯一或来源越界时停止验收。
 */
export async function codexPluginRoot(distribution: string): Promise<string> {
  // 新构建只接受独立插件目录，避免宿主安装时再次复制市场仓库的 Git 元数据。
  const catalog = JSON.parse(await fs.readFile(path.join(distribution, '.agents/plugins/marketplace.json'), 'utf8'))
  const entries = catalog.plugins.filter((entry: { name: string }) => entry.name === 'context')
  assert.equal(entries.length, 1)
  const { source } = entries[0]
  assert.equal(source.source, 'local')
  assert.equal(source.path, './plugins/context')
  return path.resolve(distribution, source.path)
}

/**
 * 只读验证发布工作流选择的完整交付单元，包括角色、许可证和真实 Runtime 响应。
 *
 * @param packageRoot - 插件源码包根目录。
 * @param platform - 待验证或贡献资源的宿主平台标识。
 * @param businessRoot - 用于真实 Runtime 试运行的隔离业务仓库根目录。
 * @returns 真实 Runtime 文件和第三方许可证的原始字节，供跨平台等价比较。
 * @throws 缺失文件、权限、Schema 或字节不一致触发断言失败；进程和文件系统错误继续抛出。
 * @remarks 调用阶段：aaplugin build 完成后的交付验收；只读访问已构建产物。
 */
export async function verifyDelivery(packageRoot: string, platform: keyof typeof deliveries, businessRoot: string) {
  // Codex 按市场清单安装插件，交付校验也从同一入口定位资源。
  const distribution = path.join(packageRoot, 'dist', platform, deliveries[platform])
  const unit = platform === 'codex' ? await codexPluginRoot(distribution) : distribution
  // 当前平台放置 Runtime 与 Skill 的内容根目录。
  const content = platform === 'opencode' ? path.join(unit, '.opencode') : unit
  // 当前文档或交付单元实际包含的文件快照。
  const files = await snapshot(unit)
  // 交付单元中唯一可执行 Runtime 入口的绝对路径。
  const main = path.join(content, 'runtime/context/main.mjs')
  assert.equal((await fs.lstat(main)).mode & 0o777, 0o755)
  // 必须随 Runtime 保留的第三方许可证原始文本。
  const license = await fs.readFile(path.join(content, 'runtime/context/THIRD_PARTY_LICENSES.txt'), 'utf8')
  assert.match(license, /yaml/)
  assert.match(license, /mdast-util-from-markdown/)
  assert.match(license, /micromark-core-commonmark/)
  for (const name of ['runtime', 'document', 'meta', 'confirmation']) {
    assert.deepEqual(await fs.readFile(path.join(unit, `schemas/${name}.schema.json`)), await fs.readFile(path.join(packageRoot, `public/schemas/${name}.schema.json`)))
  }
  for (const name of ['sections.mjs', 'sections-demo.mjs', 'retention.mjs', 'retention.md', 'retention-proposal.yml', 'retention-guard.yml'])
    assert.deepEqual(await fs.readFile(path.join(unit, 'integrations', name)), await fs.readFile(path.join(packageRoot, 'public/integrations', name)))
  // 交付单元公开的 Skill 目录集合。
  const skills = Object.keys(files).filter(file => file.endsWith('/SKILL.md'))
  assert(skills.length > 0)
  for (const skill of skills) {
    assert.equal(path.resolve(unit, path.dirname(skill), '../../runtime/context/main.mjs'), main)
    assert.equal((await fs.lstat(path.resolve(unit, path.dirname(skill), '../../runtime/agents/index.md'))).isFile(), true)
  }
  // 从主 Skill 的路由逐个验证指南、命令和正式调用样例。
  await verifyPrompts(packageRoot, content, platform, conforms)
  if (platform === 'codex' || platform === 'antigravity') {
    // 推荐请求必须能分别引导只读查询、显式建库和无写入预览。
    const manifest = JSON.parse(await fs.readFile(path.join(unit, platform === 'codex' ? '.codex-plugin/plugin.json' : 'plugin.json'), 'utf8'))
    // 核对真实宿主字段而非仅检查源配置。
    const prompts = platform === 'codex' ? manifest.interface.defaultPrompt : manifest.suggestedPrompts
    assert(Array.isArray(prompts) && prompts.length === 3)
    assert.match(prompts[0], /evidence.*without editing/i)
    assert.match(prompts[1], /initialize.*sources.*tests/i)
    assert.match(prompts[2], /preview.*upgrade.*without writing/i)
  }
  // 已构建的内部角色调用索引文本。
  const index = await fs.readFile(path.join(content, 'runtime/agents/index.md'), 'utf8')
  assert(index.includes(`Platform: ${platform}.`))
  // 当前宿主是否使用原生 Agent 而非私有 Markdown 资源。
  const native = ['claude-code', 'cursor', 'antigravity', 'opencode'].includes(platform)
  for (const id of roleIds) {
    // 当前文件相对所属根目录的稳定路径。
    const relative = native ? `../../agents/${id}.md` : `./${id}.md`
    assert(index.includes(`[${id}](${relative})`))
    // 当前角色在交付目录中的实际资源路径。
    const roleFile = path.resolve(content, 'runtime/agents', relative)
    // 当前角色的已构建 Markdown 正文或元数据对象。
    const role = await fs.readFile(roleFile, 'utf8')
    // 当前安全读取或待生成的资源文本。
    const source = await fs.readFile(path.join(packageRoot, `src/internal-roles/${id}.md`), 'utf8')
    assert.equal(role.slice(role.indexOf('\n---\n') + 5).trim(), source.trim())
    // 从规范角色文件名或 front matter 取得的交付元数据。
    const metadata = parse(role.split('\n---\n')[0]!.slice(4))
    if (!native) {
      assert.equal(metadata.delivery, 'private-runtime-resource')
      assert(!skills.some(skill => skill.includes(id)), 'Private roles must not become public Skills')
    }
    if (platform === 'antigravity') {
      assert.equal(metadata.name, id)
      assert.equal(metadata.mainAgent, false)
      assert.equal(metadata.subagent, true)
      assert.equal(metadata.model, id === 'reflector' ? 'inherit' : 'pro')
      assert(Array.isArray(metadata.tools) && metadata.tools.length > 0)
    }
    if (platform === 'opencode') {
      assert.equal(metadata.mode, 'subagent')
      assert.deepEqual(metadata.permission, { edit: id === 'investigator' ? 'deny' : 'allow', bash: id === 'investigator' ? 'allow' : 'deny', task: 'deny', webfetch: 'deny' })
    }
    if (platform === 'cursor')
      assert.deepEqual(Object.keys(metadata).sort(), ['description', 'name'])
  }
  if (platform === 'antigravity') {
    // 源码包的元数据清单，用于核对 Antigravity Manifest 与包身份一致。
    const pkg = JSON.parse(await fs.readFile(path.join(packageRoot, 'package.json'), 'utf8'))
    // Antigravity 官方 Manifest 必须携带完整元数据和推荐启动提示词。
    const manifest = JSON.parse(await fs.readFile(path.join(unit, 'plugin.json'), 'utf8'))
    assert.equal(manifest.$schema, 'https://antigravity.google/schemas/v1/plugin.json')
    assert.equal(manifest.name, 'context')
    assert.equal(manifest.displayName, 'Plugydown Context')
    assert.equal(manifest.version, pkg.version)
    assert.equal(manifest.description, pkg.description)
    assert.deepEqual(manifest.author, pkg.author)
    assert.equal(manifest.homepage, pkg.homepage)
    assert.equal(manifest.repository, pkg.repository)
    assert.equal(manifest.license, pkg.license)
    assert.deepEqual(manifest.keywords, pkg.keywords)
    // Antigravity hooks.json 必须采用扁平 SessionStart 处理器与相对路径命令。
    const hooksText = await fs.readFile(path.join(unit, 'hooks.json'), 'utf8')
    assert(!hooksText.includes('ANTIGRAVITY_PLUGIN_ROOT'))
    // 解析后的 Antigravity Hook 组配置对象。
    const hooksConfig = JSON.parse(hooksText)
    assert.deepEqual(Object.keys(hooksConfig), ['aaplugin-hooks'])
    assert.deepEqual(hooksConfig['aaplugin-hooks'].SessionStart, [{
      type: 'command',
      command: 'node ./hooks/session-start/handler.mjs antigravity',
      timeout: 3,
    }])
    // 所有转换后的命令 Skill 均带插件前缀并禁止模型隐式误触发。
    for (const command of ['compact', 'init', 'prune', 'reinit', 'update', 'upgrade']) {
      // 当前命令转换后的 Antigravity Skill 正文。
      const skillText = await fs.readFile(path.join(unit, `skills/context-${command}/SKILL.md`), 'utf8')
      // 当前命令转换后的 Antigravity Skill front matter。
      const skillMeta = parse(skillText.split('\n---\n')[0]!.slice(4))
      assert.equal(skillMeta.name, `context-${command}`)
      assert.equal(skillMeta['disable-model-invocation'], true)
    }
  }
  if (platform === 'claude-code') {
    // 已解析的事务阶段、冻结输入和恢复事实。
    const manifest = JSON.parse(await fs.readFile(path.join(unit, '.claude-plugin/plugin.json'), 'utf8'))
    assert.deepEqual(manifest.agents, roleIds.map(id => `./agents/${id}.md`))
    assert.equal(JSON.parse(await fs.readFile(path.join(unit, '.claude-plugin/marketplace.json'), 'utf8')).plugins[0].source, './')
  }
  if (platform === 'cursor') {
    // 已解析的事务阶段、冻结输入和恢复事实。
    const manifest = JSON.parse(await fs.readFile(path.join(unit, '.cursor-plugin/plugin.json'), 'utf8'))
    assert.equal(manifest.agents, './agents/*.md')
  }
  if (platform === 'opencode') {
    assert(files['.opencode/plugins/aaplugin-hooks.js'])
    assert(files['.opencode/commands/context-init.md'])
    assert(!files['.opencode/commands/init.md'])
  }
  if (platform === 'pi') {
    assert(files['prompts/context-compact.md'])
    assert(!files['prompts/compact.md'])
    // 已解析的事务阶段、冻结输入和恢复事实。
    const manifest = JSON.parse(await fs.readFile(path.join(unit, 'package.json'), 'utf8'))
    assert.deepEqual(manifest.pi, { skills: ['./skills'], prompts: ['./prompts'], extensions: ['./extensions/aaplugin-hooks.mjs'] })
  }
  // 真实子进程返回并通过公开 Schema 校验的唯一 JSON 响应。
  const response = await request(main, businessRoot)
  assert.deepEqual(response, {
    protocol,
    format: 1,
    capability: 'repository.inspect',
    status: 'success',
    data: { context: { state: 'absent', sourceState: 'unchecked' }, meta: { state: 'absent', layout: 'absent' } },
  })
  // 全部交付单元均实际执行统一能力协商和只读结构检查。
  assert.deepEqual(await request(main, businessRoot, 'repository.inspect', { capabilityVersion: 2 }), {
    protocol,
    format: 1,
    capability: 'repository.inspect',
    status: 'success',
    data: {
      capabilities: { sections: 1, upgradePreview: 1, knowledgeInspect: 1, templates: 1, recommendedSpec: 2, authoring: [2], pluginVersion: pkg.version },
      context: { state: 'absent', sourceState: 'unchecked' },
      meta: { state: 'absent', layout: 'absent' },
    },
  })
  // 新增探测不能把新字段泄漏给验证封闭响应的旧客户端。
  assert.partialDeepStrictEqual(await request(main, businessRoot, 'repository.inspect', { capabilityVersion: 3 }), {
    status: 'success',
    data: { capabilities: { codeRetirements: 1, recommendedSpec: 2, pluginVersion: pkg.version } },
  })
  // 空仓库也必须能在 Init 前按类型读取模板。
  assert.partialDeepStrictEqual(await request(main, businessRoot, 'knowledge.inspect', { mode: 'template', kind: 'guide' }), {
    status: 'success',
    data: { kind: 'guide', spec: 2, pathPattern: 'context/<domain>/manual/<name>.md' },
  })
  // 独享子目录，不能改动宿主验收正在使用的根。
  const sample = await fs.mkdtemp(path.join(businessRoot, 'check-'))
  try {
    await fs.mkdir(path.join(sample, 'context/.meta'), { recursive: true })
    await fs.mkdir(path.join(sample, 'context/demo'))
    await fs.writeFile(path.join(sample, 'context/.meta/manifest.json'), '{\n  "format": 1\n}\n')
    await fs.writeFile(path.join(sample, 'context/demo/domain.md'), [
      '---',
      'schema: plugydown.context.document/v1',
      'id: demo',
      'domain: demo',
      'description: Development',
      'kind: domain',
      '---',
      '# Development',
      'Check library changes here.',
      '',
      '<a id="ctx-scope"></a>',
      '## Scope',
      'Library checks only.',
      '',
      '<a id="ctx-tasks"></a>',
      '## Tasks',
      '[Check](#ctx-repo-guide)',
      '',
      '<a id="ctx-repo-guide"></a>',
      '## Check',
      'Verify invalid inputs are rejected.',
      '',
    ].join('\n'))
    // 独立探测必须从每个交付单元读取实际正式树，预览不能创建运行现场。
    const original = await snapshot(sample)
    const preview = await request(main, sample, 'repository.inspect', { reinit: true })
    assert.partialDeepStrictEqual(preview, {
      status: 'success',
      data: { reinit: { documentCount: 1, items: [{ documentId: 'demo', kind: 'domain', path: 'context/demo/domain.md' }] } },
    })
    assert.match((preview as { data: { reinit: { planFingerprint: string } } }).data.reinit.planFingerprint, /^[a-f0-9]{64}$/)
    assert.deepEqual(await snapshot(sample), original)
    assert.deepEqual(await fs.readdir(sample), ['context'])
    const result = await request(main, sample, 'knowledge.inspect', { mode: 'check', scope: { kind: 'repository' } })
    assert.partialDeepStrictEqual(result, { status: 'success', data: { summary: { repositoryStatus: 'current', documents: 1 } } })
    await rehearseRetirement(main, sample)
  }
  finally {
    await fs.rm(sample, { recursive: true, force: true })
  }
  return { main: await fs.readFile(main), license }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // 待验收的插件源码包根目录。
  const packageRoot = path.resolve(import.meta.dirname, '..')
  if (process.argv[2] === '--snapshot') {
    process.stdout.write(`${JSON.stringify(await snapshot(path.join(packageRoot, 'dist')))}\n`)
  }
  else if (process.argv[2] === '--prompts') {
    // 与交付验收使用相同的公开单元映射，报告中不写入环境路径。
    const report: Record<string, Awaited<ReturnType<typeof verifyPrompts>>> = {}
    for (const [platform, delivery] of Object.entries(deliveries)) {
      const distribution = path.join(packageRoot, 'dist', platform, delivery)
      const unit = platform === 'codex' ? await codexPluginRoot(distribution) : distribution
      const content = platform === 'opencode' ? path.join(unit, '.opencode') : unit
      report[platform] = await verifyPrompts(packageRoot, content, platform, conforms)
    }
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
  }
  else {
    const { tmpdir } = await import('node:os')
    // 交付测试独占的临时业务仓库，在 finally 中清理。
    const business = await fs.mkdtemp(path.join(tmpdir(), 'plugydown-delivery-business-'))
    try {
      await fs.mkdir(path.join(business, '.git'))
      // 首个平台验收返回的 Runtime 与许可证字节，作为跨平台比较基准。
      let first: Awaited<ReturnType<typeof verifyDelivery>> | undefined
      for (const platform of Object.keys(deliveries) as (keyof typeof deliveries)[]) {
        // 本次处理累积的结果集合。
        const result = await verifyDelivery(packageRoot, platform, business)
        if (first !== undefined)
          assert.deepEqual(result, first, 'Runtime and license bytes must agree across Platforms')
        first = result
        process.stdout.write(`${platform}: delivery verified\n`)
      }
      // 若环境已安装 agy CLI，补充执行 Antigravity 官方严格插件校验。
      const agyStatus = await verifyAntigravityCli(path.join(packageRoot, 'dist/antigravity', deliveries.antigravity))
      process.stdout.write(
        agyStatus === 'verified'
          ? 'antigravity: official agy plugin validate --strict passed\n'
          : 'antigravity: [skip] agy CLI not on PATH; skipped official plugin validator\n',
      )
    }
    finally {
      await fs.rm(business, { recursive: true, force: true })
    }
  }
}
