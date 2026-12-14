// 仅在本进程创建的临时目录中运行。演示数据和角色决定均为固定夹具。
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import * as fs from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { performance } from 'node:perf_hooks'
import process from 'node:process'
import { discover, outlineOrFrontier } from './sections.mjs'

/** 演练结果仅输出到终端，绝不写入正式知识。 */
function report(...values) {
  process.stdout.write(`${values.map(value => JSON.stringify(value)).join(' ')}\n`)
}

// 支持以旧版单独建立对照，通常使用交付单元自己的 Runtime。
const unit = path.dirname(import.meta.dirname)
// 对照版本可由调用者提供，默认使用当前分发入口。
const runtime = process.argv[2] ? path.resolve(process.argv[2]) : path.join(unit, fs.existsSync(path.join(unit, '.opencode/runtime')) ? '.opencode' : '', 'runtime/context/main.mjs')
assert(fs.lstatSync(runtime).isFile())
// 独立于解析器标注的任务断言，遗漏任一项即失败。
const facts = ['仅接纳同代依赖', '避免旧结果复用', '取消后释放句柄', '超时拒绝迟到结果', '先校验租约', 'cases/guard-0.spec']
// 只用于单节回归的顶层预算。
const budget = { items: 1, estimatedTokens: 1500 }
// 合成的长来源清单。
const paths = Array.from({ length: 120 }, (_, i) => `checks/contract/cases/guard-${i}.spec`)
// 用户选择的授权域。
const scope = { kind: 'domains', ids: ['view'] }
// 目标文档的正式路径。
const guide = 'context/view/manual/accept.md'
// 跨阶段保持不变的文档身份。
const documentId = 'view.accept'
// 仅盘点用户声明的外部入口。
const externalPaths = ['AGENTS.md']
// 域级审查的完整输入。
const request = { scope, externalPaths }

/** 以完整中文字符及少量标点精确补足字节。 */
function padded(text, size) {
  // 扣除末尾两个换行的填充长度。
  const n = size - Buffer.byteLength(text) - 2
  return `${text + '说明。'.repeat(Math.floor(n / 9)) + '.'.repeat(n % 9)}\n\n`
}

// 旧节混入无关配置，重组保留配置并将其移到下一标题。
const note = padded('显示参数取决于主题。\n', 6000)
// 需要直接命中的完整判断节。
const rule = padded('<a id="gate"></a>\n## 何时接纳？\n仅接纳同代依赖，避免旧结果复用。取消后释放句柄。见[例外](#late)与[反例](../../../checks/contract/cases/guard-0.spec)。\n', 1499)
// 必须另取的例外及返回链接。
const exception = '<a name="late"></a>\n## 例外\n超时拒绝迟到结果。返回[条件](#gate)。\n\n'
// 重名标题通过各自的公开地址区分。
const tail = Array.from({ length: 35 }, (_, i) => `<a id="panel-${i}"></a>\n## 显示\n${padded('其他视图。\n', 1080)}`).join('')
// 文档首个标题。
const intro = '# 视图\n\n'
// 尾部补足目标规模。
const rest = padded('末节说明。\n', 47954 - Buffer.byteLength(intro + rule + note + exception + tail))
// 升级前包含混入的主题说明。
const before = intro + rule + note + exception + tail + rest
// 升级后仅移动说明，保留全部字节。
const after = intro + rule + exception + tail.replace('## 显示\n', `## 显示\n${note}`) + rest
assert.equal(Buffer.byteLength(after), 47954)
assert.equal(Buffer.byteLength(rule), 1499)
assert.equal(after.match(/<a /g).length, 37)

/** 为隔离样例的 Recorder 提供完整原始文档。 */
function markdown(id, body, sources = [], relations = {}) {
  // 从示例身份取得所属域。
  const domain = id.split('.')[0]
  return `---\nschema: plugydown.context.document/v1\nid: ${id}\ndomain: ${domain}\nkind: ${domain === id ? 'domain' : 'guide'}\ndescription: ${id} contract\n${
    sources.length ? `code: ${JSON.stringify({ paths: sources })}\n` : ''
  }${Object.keys(relations).length ? `relations: ${JSON.stringify(relations)}\n` : ''}---\n${body}`
}

/** 独立的消费仓库，所有读取均启动真实的单请求 CLI。 */
function sandbox(run) {
  // 本次演练独占的工作目录。
  const root = fs.mkdtempSync(path.join(tmpdir(), 'context-example-'))
  /** 仅写夹具的静态相对路径或 Runtime 返回的候选。 */
  function write(file, text) {
    // 拒绝越过样例目录的写入。
    const target = path.join(root, file)
    assert(target.startsWith(root + path.sep))
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, text)
  }
  /** 记录完整树，便于发现新增文件及历史记录改写。 */
  function tree() {
    return Object.fromEntries(fs.readdirSync(root, { recursive: true }).sort().filter(file => fs.lstatSync(path.join(root, file)).isFile()).map(file => [file, createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex')]))
  }
  /** 一次请求的实测字节与估算 token 分开累计。 */
  function call(capability, input = {}, extra = {}, cost) {
    // 一次调用只传递一个 JSON 值。
    const payload = { protocol: 'plugydown.context.runtime', format: 1, capability, input, ...extra }
    // 真实 CLI 的完整序列化输出。
    const stdout = execFileSync(process.execPath, [runtime], { cwd: root, input: JSON.stringify(payload), encoding: 'utf8', maxBuffer: 2 ** 21 })
    // 传输正常后仍需检查产品状态。
    const response = JSON.parse(stdout)
    if (cost) {
      cost.bytes += Buffer.byteLength(stdout)
      cost.tokens += Math.ceil(Buffer.byteLength(JSON.stringify(response)) / 3)
      cost.calls++
    }
    return response
  }
  /** 模拟宿主的固定 Git 证据与显式授权。 */
  function begin(command, selection, evidencePaths = [], dryRun = false) {
    // 每次事务独立使用的证据叶子。
    const gitEvidencePath = '.scratch/evidence/demo'
    // 固定的模拟提交身份。
    const hash = 'a'.repeat(40)
    write(`${gitEvidencePath}/head.txt`, `${hash}\n`)
    write(`${gitEvidencePath}/mid-operation.json`, '{"active":false}')
    write(`${gitEvidencePath}/status.bin`, `# branch.oid ${hash}\0# branch.head main\0`)
    // 仅在成功取得官方候选后继续。
    const result = call('transaction', { command, scope: selection, mode: 'deep', evidencePaths, dryRun, gitEvidencePath }, { action: 'begin' })
    assert.equal(result.data?.outcome, 'staged', JSON.stringify(result.diagnostics))
    return result.data
  }
  /** 演练校验及模拟 Main 对当前双指纹的批准。 */
  function finish(runId, review) {
    // 以真实验证结果绑定模拟审阅。
    const result = call('transaction', { runId }, { action: 'validate' })
    assert.equal(result.data?.outcome, 'ready_for_review', JSON.stringify(result.diagnostics))
    const { candidateFingerprint, sourceEvidenceFingerprint } = result.data
    review?.(candidateFingerprint)
    // 本次批准仅适用于已复核的候选及来源。
    const approval = { approved: true, summary: 'Simulated fixture review only', candidateFingerprint, sourceEvidenceFingerprint }
    assert.equal(call('transaction', { runId, approval }, { action: 'commit' }).data?.outcome, 'committed')
  }
  try {
    fs.mkdirSync(path.join(root, '.git'))
    assert.equal(call('repository.inspect').data.context.state, 'absent')
    run({ call, write, begin, finish, tree })
  }
  finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
}

/** 同一任务各策略均计入检查、路由、元数据、强前置及实际引用追读。 */
function measure(call, sections) {
  // 统计整个任务的响应成本。
  const cost = { calls: 0, bytes: 0, tokens: 0 }
  // 耗时只作观测，绝不作为通过条件。
  const start = performance.now()
  /** 合并完整分页，拒绝将部分结果当作全部结果。 */
  function read(name, input) {
    // 跨页收集完整结果。
    const items = []
    // 包含下一步及快照的当前页。
    let page
    do {
      page = call(name, input, page?.cursor ? { cursor: page.cursor } : {}, cost)
      assert(['success', 'incomplete'].includes(page.status), JSON.stringify(page.diagnostics))
      items.push(...(page.data.items ?? []))
    } while (page.cursor)
    assert.equal(page.status, 'success')
    return { ...page.data, items }
  }
  /** 原有读取方式。 */
  function frontier(depth, ids) {
    return read('frontier.query', ids ? { depth, selectors: { documentIds: ids }, requiresClosure: true } : { depth })
  }
  assert.equal(read('repository.inspect', {}).context.state, 'ready')
  if (sections)
    assert.equal(read('repository.inspect', { capabilities: true }).capabilities.sections, 1)
  frontier(1)
  frontier(3, ['view'])
  // 完整文档元数据和强前置闭包。
  const meta = frontier(2, [documentId])
  // 样例中仅一个直接前置。
  const required = meta.items.find(item => item.id === documentId).relations.requires
  assert.deepEqual(required, ['lease'])
  // 仅把真实返回的正文纳入召回。
  let text = frontier(3, required).items.map(item => item.body?.text).join('')
  if (!sections) {
    text += frontier(3, [documentId]).items.map(item => item.body?.text).join('')
  }
  else {
    // 按标题发现入口。
    const outline = read('document.outline', { documentId })
    // 独立标注的目标判断。
    const gate = outline.items.find(s => s.title === '何时接纳？')
    // 绑定本次目录的临时地址。
    const selected = { documentId, snapshotFingerprint: outline.snapshotFingerprint, sectionIds: [gate.sectionId] }
    text += read('section.read', selected).items[0].text
    // 从选中章节发现例外。
    const refs = read('section.references', selected)
    // 通过实际解析出的片段继续定位。
    const target = refs.items.find(ref => ref.fragment === 'late')
    assert.equal(target.kind, 'fragment')
    text += read('section.read', { ...selected, sectionIds: [target.targetSectionId] }).items[0].text
  }
  // 核对条件、理由、例外、前置和证据去向。
  const missing = facts.filter(fact => !text.includes(fact))
  assert.deepEqual(missing, [])
  return { ...cost, ms: Math.round(performance.now() - start), recalled: facts.length, missing }
}

/** 冷、热各一次，耗时仅输出供观察，不进入离线断言或交付字节。 */
function compare({ call, tree }, sections) {
  // 读取前记录全树以检查只读约束。
  const original = tree()
  // 首次执行同一任务。
  const cold = measure(call, sections)
  // 紧接着重复完整任务。
  const warm = measure(call, sections)
  assert.deepEqual(tree(), original)
  assert.equal(cold.bytes, warm.bytes)
  report({ ...cold, warmMs: warm.ms })
  return cold
}

/** 在两种版本上建立完全相同的初始知识。 */
function seed({ write, begin, finish }) {
  for (const file of paths)
    write(file, 'reject late results\n')
  write('AGENTS.md', '[旧地址](context/view/manual/accept.md#gate)\n')
  const { candidatePath, runId } = begin('init', { kind: 'repository' })
  write(`${candidatePath}/view/domain.md`, markdown('view', '# 视图\n[文档](manual/accept.md)\n'))
  write(`${candidatePath}/lease/domain.md`, markdown('lease', '# 租约\n先校验租约。[调用者](../view/manual/accept.md#gate)\n'))
  write(`${candidatePath}/view/manual/accept.md`, markdown(documentId, before, paths, { requires: ['lease'] }))
  finish(runId)
}

sandbox((env) => {
  seed(env)
  const { call } = env
  assert.equal(call('repository.inspect').data.context.state, 'ready')
  // 旧路径在回归预算下的结果。
  const baseline = call('frontier.query', { depth: 3, selectors: { documentIds: [documentId] } }, { budget })
  assert.equal(baseline.diagnostics[0].code, 'BUDGET_TOO_SMALL')
  report('frontier.query BUDGET_TOO_SMALL')
  // 完整文档读取基准。
  const old = compare(env, false)
  // 一次独立协商的结果。
  const features = discover(call)
  // 覆盖新客户端与新旧 Runtime 配对。
  const first = outlineOrFrontier(call, features, documentId)
  if (!features.sections) {
    assert.equal(first.capability, 'frontier.query')
    assert(first.data.items[0].body.text.includes('仅接纳同代依赖'))
    report('Legacy Runtime. Use frontier.query.')
    return
  }
  assert.equal(first.capability, 'document.outline')
  assert.equal(features.sections, 1)
  assert.equal(call('section.read', { documentId, anchors: ['gate'] }, { budget }).diagnostics[0].code, 'BUDGET_TOO_SMALL')
  // 只启用章节检索。
  const native = compare(env, true)
  assert(native.bytes < old.bytes)
  upgrade(env)
  // 原位重组后的章节检索。
  const upgraded = compare(env, true)
  assert(upgraded.bytes < native.bytes)
  // 验证小预算目录可续读，完整目录成本另由 compare 统计。
  const page = call('document.outline', { documentId }, { budget })
  assert.equal(page.status, 'incomplete')
  assert.equal(page.data.total, 38)
  // 窄预算下第二页命中的目标。
  const gate = call('document.outline', { documentId }, { budget, cursor: page.cursor })
  assert.deepEqual(gate.data.items[0].anchors, ['gate'])
  assert.equal(gate.data.items[0].endByte - gate.data.items[0].startByte, 1499)
  // 已知锚点时的一次直接读取。
  const hit = call('section.read', { documentId, anchors: ['gate'] }, { budget })
  assert.equal(hit.data.items[0].text, rule)
  report('Direct hit', { bytes: Buffer.byteLength(JSON.stringify(hit, null, 2)) + 1, tokens: Math.ceil(Buffer.byteLength(JSON.stringify(hit)) / 3) })
  maintenance(env)
  sandbox(smallLibrary)
})

/** 逐页收集计划；成功只表明机械检查结束。 */
function preview(call, input) {
  // 取齐所有评审材料。
  const items = []
  // 当前计划页。
  let response
  do {
    response = call('upgrade.preview', input, response?.cursor ? { cursor: response.cursor } : {})
    assert(['success', 'incomplete'].includes(response.status), JSON.stringify(response.diagnostics))
    items.push(...response.data.items)
  } while (response.cursor)
  assert.equal(response.status, 'success')
  return { ...response.data, items }
}

/** 已标注的中文多域样本，仅由本样例模拟 Recorder 和复核者。 */
function upgrade({ call, begin, finish, write, tree }) {
  // 预览前的原始字节证据。
  const initial = tree()
  // 全仓初始盘点。
  const all = preview(call, { ...request, scope: { kind: 'repository' } })
  assert.equal(all.summary.documents, 3)
  // 按用户选域重新绑定。
  const plan = preview(call, request)
  assert.deepEqual(tree(), initial)
  assert.equal(plan.summary.errors, 0)
  assert.equal(plan.items.filter(item => item.direction === 'incoming').length, 2)
  // 人工标注变化的旧节去向。
  const decisions = [
    { documentId: 'view', from: 'h1-1', action: 'keep', to: ['h1-1'], reason: '保留原入口，增加问题路由' },
    { documentId, from: 'h2-2', action: 'move', to: ['#gate', '#panel-0'], reason: '保留接纳条件，移动主题参数' },
    { documentId, from: 'h2-4', action: 'merge', to: ['#panel-0'], reason: '合并同一显示参数的说明' },
  ]
  report('Preview', plan.summary, decisions)
  for (const dryRun of [true, false]) {
    // 复验时保持范围和原快照不变。
    const bound = { ...request, snapshotFingerprint: plan.snapshotFingerprint }
    assert.equal(preview(call, bound).summary.errors, 0)
    const { runId, candidatePath } = begin('update', scope, externalPaths, dryRun)
    // 候选审查只引用当前运行。
    const check = { ...bound, runId, decisions }
    write(`${candidatePath}/view/domain.md`, markdown('view', '# 视图\n[文档](manual/accept.md) · [何时接纳？](manual/accept.md#gate)\n'))
    write(`${candidatePath}/view/manual/accept.md`, markdown(documentId, after, paths, { requires: ['lease'] }))
    // 在 dry run 清理前提取差异。
    const diff = preview(call, check)
    assert.equal(diff.summary.changed, 2)
    assert.equal(diff.summary.errors, 0, JSON.stringify(diff.items.filter(row => row.problems?.length)))
    assert.equal(diff.items.filter(row => row.type === 'mapping').length, 39)
    if (dryRun)
      report('Mapping', diff.items.filter(row => row.type === 'mapping').map(({ documentId, from, to, action, reason }) => [documentId, from, to, action, reason]))
    if (dryRun) {
      assert.equal(call('transaction', { runId }, { action: 'validate' }).status, 'dry_run')
      assert.deepEqual(tree(), initial)
    }
    else {
      finish(runId, (fingerprint) => {
        // 正式批准前重新读取已验证候选。
        const review = preview(call, check)
        assert.equal(review.candidateFingerprint, fingerprint)
        assert.deepEqual(review.items, diff.items)
      })
    }
  }
  assert.equal(call('graph.validate').status, 'success')
  assert.equal(call('confirmation.check', { scope }).data.summary.matched, 2)
  // 成功写入后的实际文件集合。
  const committed = tree()
  // 确认旧文件改动仅限两篇正文。
  const changed = Object.keys(initial).filter(file => initial[file] !== committed[file])
  assert.deepEqual(changed, ['context/view/domain.md', guide])
  // 只允许追加新确认。
  const added = Object.keys(committed).filter(file => !initial[file])
  assert.equal(added.length, 2)
  assert(added.every(file => file.startsWith('context/.meta/confirmations/view')))
  assert.equal(call('upgrade.preview', { ...request, snapshotFingerprint: plan.snapshotFingerprint }).diagnostics[0].code, 'PLAN_STALE')
  // 第二次预览不得再次提出相同变化。
  const repeat = preview(call, request)
  assert.deepEqual(repeat.summary, { changed: 0, documents: 2, errors: 0, suggestions: 0 })
  // 重复提交前没有差异，validate 应清理并返回 no_change。
  const { runId } = begin('update', scope, externalPaths)
  assert.equal(call('transaction', { runId }, { action: 'validate' }).status, 'no_change')
  assert.deepEqual(tree(), committed)
  report('Rechecked', repeat.summary, 'no_change')
}

/** 演练中断恢复和一次普通单篇增量，保留已审查的旧记录。 */
function maintenance({ call, begin, finish, write, tree }) {
  // 中断前的全部文件摘要。
  const saved = tree()
  // 普通增量只允许一篇文档。
  const selection = { kind: 'documents', ids: [documentId] }
  // 模拟已取得锁但尚未验证的中断。
  const interrupted = begin('update', selection)
  assert.equal(call('repository.inspect').data.activeRun.runId, interrupted.runId)
  assert.equal(call('transaction', { runId: interrupted.runId, disposition: 'abandon' }, { action: 'resume' }).data.outcome, 'abandoned')
  assert.deepEqual(tree(), saved)
  const { runId, candidatePath } = begin('update', selection)
  write(`${candidatePath}/view/manual/accept.md`, markdown(documentId, after.replace('超时拒绝迟到结果。', '超时拒绝迟到结果。取消后释放句柄。'), paths, { requires: ['lease'] }))
  finish(runId)
  // 核对增量写入的实际范围。
  const current = tree()
  assert.deepEqual(Object.keys(saved).filter(file => current[file] !== saved[file]), [guide])
  assert.equal(Object.keys(current).length, Object.keys(saved).length + 1)
  assert.equal(preview(call, request).summary.errors, 0)
  report('Interrupted staging abandoned, one incremental Update committed')
}

/** 英文短文采用普通标题。控制文档已有精确证据，保持原样。 */
function smallLibrary({ call, begin, finish, write, tree }) {
  write('tests/reject.py', 'assert reject(None)\n')
  // 英文仓库从空状态执行 Init。
  const initial = begin('init', { kind: 'repository' })
  // 仅有普通标题的最小原文。
  const short = markdown('lib', '# Library\nReject absent values.\n', ['tests/reject.py'])
  // 已有证据的对照域。
  const control = markdown('codec', '# Encoding\nUse UTF-8. See [test](../../tests/reject.py).\n', ['tests/reject.py'])
  write(`${initial.candidatePath}/lib/domain.md`, short)
  write(`${initial.candidatePath}/codec/domain.md`, control)
  finish(initial.runId)
  // 改动前的字节身份。
  const saved = tree()
  assert.equal(call('repository.inspect').data.context.state, 'ready')
  // 英文样例仅授权目标文档。
  const selection = { kind: 'documents', ids: ['lib'] }
  // 单篇计划绑定来源。
  const plan = preview(call, { scope: selection })
  // 正式 Update 候选。
  const current = begin('update', selection)
  write(`${current.candidatePath}/lib/domain.md`, short.replace('Reject absent values.', 'Reject absent values. See [test](../../tests/reject.py).'))
  // 补充反例的语义去向。
  const input = { scope: selection, runId: current.runId, snapshotFingerprint: plan.snapshotFingerprint, decisions: [
    { documentId: 'lib', from: 'h1-1', action: 'keep', to: ['h1-1'], reason: 'Point to the existing negative test.' },
  ] }
  finish(current.runId, (fingerprint) => {
    // 逐项核对已验证候选的检查结果。
    const reviewed = preview(call, input)
    assert.equal(reviewed.summary.errors, 0)
    assert.equal(reviewed.candidateFingerprint, fingerprint)
  })
  // 没有公开锚点时通过目录定位。
  const outline = call('document.outline', { documentId: 'lib' }).data
  // 使用快照地址读取英文短文。
  const hit = call('section.read', { documentId: 'lib', snapshotFingerprint: outline.snapshotFingerprint, sectionIds: [outline.items[0].sectionId] })
  assert(hit.data.items[0].text.includes('Reject absent values.'))
  report('Example responses', { outline, read: hit, references: call('section.references', { documentId: 'lib', snapshotFingerprint: outline.snapshotFingerprint, sectionIds: ['h1-1'] }) })
  assert.deepEqual(Object.keys(saved).filter(file => tree()[file] !== saved[file]), ['context/lib/domain.md'])
  assert.equal(preview(call, { scope: { kind: 'repository' } }).summary.errors, 0)
  report('English Init, plain heading Update and unchanged control verified')
}
