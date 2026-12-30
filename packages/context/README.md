# Plugydown Context

Plugydown Context 为 AI 编码助手提供可路由、可验证、可收敛的仓库知识。正式知识保存在仓库的
`context/` 中，并通过有预算的渐进读取服务普通工程任务。

## 产品入口

| 入口 | 用途 |
|---|---|
| Context Operating Skill | L0–L3 渐进读取、状态处理、角色与事务共用规则 |
| `upgrade` | 默认只读预览知识规范差异，确认计划和选区后通过 Deep Update 原位升级 |
| `init` | 首次建立最小完整的 Domain 与 Document 体系 |
| `update` | 同步获得授权范围内的持久工程事实 |
| `prune` | 在保留唯一知识和源码覆盖的前提下收敛知识 |
| `migrate` | 将旧账本显式迁移为不可变确认，保留历史依据和基线 |
| `compact` | 由单一主线维护流程淘汰部分历史确认，保留当前判断及存活文件原字节 |

产品支持 Claude Code、Codex、Cursor、Antigravity、OpenCode 与 Pi。Investigator 建立工程事实，Reflector 整理可复用的临时反馈，
Recorder 是 transaction candidate 的唯一语义作者；Main Assistant 负责授权边界和最终批准。

## 如何发起任务

用户只需说明任务和范围。Codex、Antigravity 的推荐入口分别面向只读调查、初始化和无写入的升级预览。
从主 Skill 发起自然语言请求和执行宿主命令共用同一份工作流。指定“先不写入”时只做盘点，
不会开始 dry run、写入 Feedback 或恢复已有事务。

| 我想做什么 | 可以直接发送 |
|---|---|
| 了解项目 | 用 Context 找出当前任务的约束、例外和实现依据，注明未核实项。 |
| 初始化 | 根据真实代码和测试初始化最小完整的 Context，保留外部规则。 |
| 日常维护 | 根据本次变更更新受影响的 Context 文档，保留已有决定并验证来源。 |
| 知识审查 | 只读检查过时、冲突、重复和缺少证据的内容，说明影响和修正建议。 |
| 收敛预览 | 列出可合并内容、独有知识的去向和来源覆盖，先不执行 Prune。 |

主 Skill 先检查仓库状态和授权，再按任务选择指南。普通读取不会要求加载事务流程、角色定义或升级示例。
角色沿用七项 Brief，交接使用各角色的六项输出。交接结果只在会话中传递，正式反馈文件仍遵守原有五节格式。
结构说明、计量方法和行为验收边界见 `prompts.md`。使用完整交付单元，勿混用不同版本的命令与指南。

## 从 0.11 升到 0.12

各宿主的升级验证步骤见 [宿主验收](./host-validation.md#012-规范升级专项)。

安装完整交付单元后刷新会话并复核 Hook 信任。**已有工程无需重新 Init**。旧版 `format: 1`、
文档头和确认记录继续有效。新规范 2 通过当前 Markdown 推导，补丁版本变化本身不会触发提示。
如果有活动事务，先用支持该运行清单的版本处理现场。历史 `context/meta.json` 属于格式迁移，
需要单独预览和授权 Migrate。不要把缺少新模板章节理解成仓库损坏。

| 现在想做什么 | 建议请求 |
|---|---|
| 看看状态 | 检查本项目的 Context 状态，区分规范缺口、源码变化和未核实内容。 |
| 只做盘点 | 预览 Context 知识升级，列出可保留、补结构、提炼经验和另需授权的内容。先不要写入。 |
| 先试一个域 | 按刚才的结构方案，只升级我选定的域，保留原有锚点与正文含义。 |
| 继续补充经验 | 预览知识升级，核对历史案例、决定理由和反例，先列出计划。 |

状态检查和手动 Upgrade 不依赖启动提醒。直接调用 Upgrade 默认只读。结构升级复用已有内容，
知识升级还调查决策和经验。二者都可按域或文档分批。原位操作保护文档集合、ID、原始文档头、
权限及公开地址。新增文档、跨篇调整、修改来源或决定需要单独授权。普通 Update 检查新增文档
和退化，保留旧结构。恢复旧插件不会撤销已写入的知识，回退内容需自行审阅反向变更。
旧客户端仍能写 format 1，团队如需统一检查可在既有 CI 主动调用新检查，安装不改 CI。

### 新项目的写作规范

正式文档沿用 Markdown、YAML 和 `document/v1`。在业务仓库先执行普通 `repository.inspect`，
再单独发送 `{"capabilityVersion":2}` 作为 input。确认支持 `templates: 1` 后，按所需类型取一次模板。

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"knowledge.inspect","input":{"mode":"template","kind":"guide"}}
```

`kind` 可选 domain、architecture、decision、guide、reference 或 reflection。
新建文档时按 `pathPattern` 和 `frontMatter` 填入路径、身份和说明，按需声明来源与关系。
把 `body` 接在头部之后，替换默认标题和全部 TODO，依据 `questions` 按锚点填写答案。
原位升级保留原始路径和头部字节。必填 H2 以独立锚点识别，顺序固定，
标题可翻译。每节在子标题之前要有实质正文，可追加业务章节和旧地址别名。全仓仅一个领域
附加 `repositoryGuide`。每个域的 `ctx-tasks` 直达每篇子文档中有答案的显式标题。

模板与检查共用 `src/runtime/templates.ts`。协商成功后可省略 `spec`，显式指定时必须匹配。
事务在开始时冻结写作规范。Init 严格检查全仓，Update 与 Prune 拒绝新增问题。
普通 Update 还保护没有已知调用方的公开锚点。需要退役时通过单独授权的 Prune 审查去向。
全仓预览会报告点名的外部 Markdown 指向已删除 Context 文件的链接，`supersedes` 不会重定向旧地址。
Upgrade 对已授权选区从严。旧客户端未声明写作策略的请求沿用旧行为。需要跨客户端强制时，
在业务 CI 另行检查全仓 `knowledge.inspect` 的全部页与错误数。结构合规不代表内容正确。

## 章节与原位升级

在安装了兼容插件的仓库里，可以直接提出以下两次请求。第二次请求应明确选定范围。

> 预览按 Context 推荐架构升级本仓库的现有文档。列出可安全调整的内容、需要判断的冲突、影响范围和预期效果，先不写入。

> 按刚才的计划升级我选定的域。保留原有文档身份、链接、决定和例外。完成校验并报告实际改动与剩余问题。

保留 format 1 和旧确认。域入口按问题路由，文档持有正文、证据和关系，章节按需派生。
既有短文可继续读取。原位重组复用 Update 的候选、复核、审批和恢复，安装不改变知识树。
旧格式请先单独授权 Migrate。首次 Init 与日常 Update 使用同一写法。

- 从 `src/skills/context/references/runtime.md` 定位调用入口和能力协商。章节坐标见同目录 `reading.md`。
- 原位计划见 `upgrade.md`，执行条件见 `src/commands/upgrade.md`。最小示例见 `writing.md`。
- 完整请求响应与映射示例见 `examples.md`，事务和故障处理分别见 `transaction.md` 与 `recovery.md`。
- 设计、兼容矩阵和基准结果见 `sections.md`。
- 在仓库根构建后运行 `pnpm --filter @plugydown/context bench:sections` 可复现两套隔离样例。
- 消费端以业务仓库为 cwd，运行交付单元内的 `node "$UNIT/integrations/sections.mjs"` 做可选只读检查。
  可在末尾追加 `AGENTS.md` 等明确路径。检查器报告断链、歧义和来源问题，单纯可读性建议不阻断。
  使用 `node "$UNIT/integrations/sections-demo.mjs"` 演练独立样例，业务仓库无需自带脚本。

升级消费端时，先处理旧活动事务。核对新发行提交和平台，按商城清单解析实际插件目录。
独立核验可信来源给出的分发物或 Runtime SHA-256，例如用 `shasum -a 256 "$PLUGIN/runtime/context/main.mjs"`。
按仓库既有配置同步固定完整发行提交（官方保留模板为 CONTEXT_DISTRIBUTION_REVISION）、插件版本和对应摘要，
分清压缩包、目录清单与入口文件的摘要。不要从未验证的下载同时生成信任基准。CI 使用同一已核验版本的
Runtime、角色、Schema 和模板，先跑原有确认检查与能力协商，按需启用链接检查。旧 CI 不发扩展请求。
本地构建不能用作已发布版本的固定提交。安装后刷新会话，重查 hook 信任及仓库状态。

## 0.9 与确认保留

0.9 继续使用 0.8 的 `format: 1` 和四字段确认文件，不需要迁移；0.8 客户端仍能读写。
普通 Update/Prune 只追加或保留记录。集中 `compact` 才能清理：活跃文档保留至多 10 条，
已删除的文档 ID 留 1 条真实记录；自动维护在某个 ID 超过 20 条时批量触发。

上限在主线清理后成立，未合入主线的开发分支可暂时超出。清理不改变当前精确匹配、正文已确认及来源状态，
不新增语义确认。回到被淘汰的历史版本可能需要再次核对。

安装插件不会自动改 Git 配置或启用仓库自动化。需要接入单一维护 PR 生产者及 PR/合并队列校验，
参见 [接入说明](public/integrations/retention.md) 和随交付提供的 `integrations/` 模板。
维护 PR 仍遵守已有检查、审批及分支保护。

## 安装

每次发布把六个平台的完整交付目录原样推送到各自的 release 分支，发布流程见仓库根目录 README。
安装 release 分支即可使用，无需克隆源码、安装 AAPlugin 或手动编译 Runtime。新增分支在维护者发布本次产品后可用。
所有宿主均需要 PATH 上有 Node.js 24 或更高版本，安装完整交付单元，不能只复制一个 Skill。

| 平台 | 构建目录（相对本包） | 发布分支 | 内部角色 |
|---|---|---|---|
| Claude Code | `dist/claude-code/marketplace/` | `release-claude-code` | 原生 Agent |
| Codex | `dist/codex/marketplace/` | `release-codex` | 私有 Markdown，按 Brief inline 执行 |
| Cursor | `dist/cursor/plugin/` | `release-cursor` | 原生 Agent |
| Antigravity | `dist/antigravity/plugin/` | `release-antigravity` | 原生 Subagent |
| OpenCode | `dist/opencode/workspace/` | `release-opencode` | 原生 Subagent |
| Pi | `dist/pi/package/` | `release-pi` | 私有 Markdown，按 Brief inline 执行 |

Claude Code：

```bash
claude plugin marketplace add wh1teAlter/plugydown#release-claude-code
claude plugin install context@context-claude-code
```

Codex：

```bash
codex plugin marketplace add wh1teAlter/plugydown --ref release-codex
codex plugin add context@context-codex
```

安装或升级后，在 Codex 的 Hooks 设置或 CLI 的 `/hooks` 中复核 `context@context-codex` 的
`SessionStart`，确认已启用且状态为 `trusted`，再开启新会话。插件内容变化时可能需要重新审核。
读取发布分支的脚本应按 `.agents/plugins/marketplace.json` 中 `context` 的 `source.path` 定位插件。
使用集中保留工作流时，先同步两份模板，再更新固定的发行提交。

升级只在版本号变化时生效：Claude Code 先 `claude plugin marketplace update context-claude-code` 再
`claude plugin update context@context-claude-code`，然后重启会话。

Cursor 本地 Plugin：

```bash
git clone --single-branch --branch release-cursor https://github.com/wh1teAlter/plugydown.git "$HOME/.cursor/plugins/local/context"
```

首次安装需目标目录不存在。重启 Cursor 或运行 **Developer: Reload Window**，在 Customize 中确认已加载。
宿主策略必须允许本地 Plugin；使用真实目录，避免指向外部的符号链接。升级时在该目录执行 `git pull --ff-only`
并重新加载窗口。

Antigravity（App、CLI 与 IDE 共用全局 `~/.gemini/config/plugins/` 与项目级 `.agents/plugins/` 目录）：

方式一：通过 `agy` CLI 安装（推荐）：

```bash
git clone --single-branch --branch release-antigravity https://github.com/wh1teAlter/plugydown.git ./context-antigravity
agy plugin install ./context-antigravity
agy plugin list --json
```

方式二：手动克隆到全局插件目录（所有项目可用）：

```bash
git clone --single-branch --branch release-antigravity https://github.com/wh1teAlter/plugydown.git "$HOME/.gemini/config/plugins/context"
```

方式三：安装到单个业务仓库的项目级插件目录：

```bash
git clone --single-branch --branch release-antigravity https://github.com/wh1teAlter/plugydown.git .agents/plugins/context
```

在 Antigravity 中，六个显式命令以带插件前缀的 Skill 暴露：`/context-init`、`/context-update`、`/context-upgrade`、`/context-prune`、`/context-migrate`、`/context-compact`（默认配置 `disable-model-invocation: true`，仅由用户显式触发）；三个内部角色以原生后台 Subagent（`agents/*.md`，`mainAgent: false, subagent: true`）注册。升级先更新对应 checkout 或插件目录，再通过 `agy plugin list --json` 确认版本与安装路径生效。

OpenCode 1.x 使用业务仓库覆盖层，包含 `.opencode/` 与 `schemas/`。先取得分支：

```bash
git clone --single-branch --branch release-opencode https://github.com/wh1teAlter/plugydown.git ./context-opencode
```

新建工作区可直接展开已跟踪的完整产物（含隐藏目录，不包含分支 checkout 的 `.git`）：

```bash
mkdir ./my-repo
git -C ./context-opencode archive HEAD | tar -x -C ./my-repo
cd ./my-repo
git init
opencode
```

已有业务仓库需按正常 Git 文件变更流程合并这两个目录，审阅同名文件冲突后提交；升级也采用同样流程。
使用 `/context-init` 初始化知识库，`/init` 留给 OpenCode。升级时核对旧版生成的
`.opencode/commands/init.md` 和 `.opencode/plugins/aaplugin-hooks.mjs`，确认归属并合并本地修改后移除旧文件。
会话入口由 OpenCode 1.x 自动发现 `.opencode/plugins/aaplugin-hooks.js`。
不要覆盖已有的 `.opencode/` 或 `opencode.json` 配置。这不是 npm Hook plugin，OpenCode 的 npm loader
不能安装完整 Skill/Agent/Runtime 目录；这里不提供虚构的一条原生 Git-ref 安装命令。

Pi 可直接安装 Git 分支：

```bash
pi install git:github.com/wh1teAlter/plugydown@release-pi
```

本地验证也可 `pi install ./dist/pi/package`。升级使用 Pi 的 package 更新流程，然后重新加载会话。
用 `/context-compact` 清理知识库的历史确认记录，`/compact` 由 Pi 压缩对话。重载时，当前分支有效上下文中
最近一条同来源的启动提示与本次内容相同则跳过注入。索引变化或旧提示已被压缩移除时会重新注入。
Pi 原生支持 npm，但本产品保持私有源码包和 Git release 分支发布，不另行发布 npm 包。生成的 `package.json`
不会自动继承源码包的 `engines`，因此安装环境仍须自行满足 Node 24+。

## Runtime 与角色定位

所有交付的 `SKILL.md` 都从自身所在目录通过 `../../runtime/context/main.mjs` 找到同一份 Runtime；角色调用索引
为 `../../runtime/agents/index.md`。OpenCode 的两者位于业务仓库 `.opencode/runtime/`，其余位于安装单元的
`runtime/`。Skill 先读取索引，再使用宿主支持的原生 Agent 或私有角色文档；作者不需要维护六份 Skill 或角色正文。

| 平台 | agent 如何取得绝对路径 |
|---|---|
| Claude Code | 从加载 Skill 时提供的 base directory 解析 |
| Codex | 从加载 Skill 的源文件路径解析 |
| Cursor | 从 Skill 源目录解析；上述本地安装还明确给出 `~/.cursor/plugins/local/context/` |
| Antigravity | 从 Skill 源目录解析；缺失时运行 `agy plugin list --json`，或检查 `~/.gemini/config/plugins/context/` 与 `.agents/plugins/context/` |
| OpenCode | 从实际业务仓库根解析 `.opencode/runtime/context/main.mjs` |
| Pi | 从宿主提供给模型的 Skill 文件路径解析 |

调用 `node "<绝对 Runtime 路径>"` 时保持 cwd 为业务仓库根。不要假定 hooks 中的 `${PLUGIN_ROOT}` 等变量
在普通 Skill 正文或任意 shell 中也会展开。Runtime 的调用入口见随 Skill 交付的 `references/runtime.md`，按主 Skill 路由选读操作指南。
六个宿主在会话启动时从最近的 Git 仓库或工作树根目录发现 `context/`，在 Git 仓库外使用启动目录。
Cursor 优先使用明确的工作目录。缺少工作目录时，仅有一个工作区根目录才自动查询，否则提示先选择工作区。
发现知识库后只读查询一次 `knowledge.inspect` 的 `startup` 模式，在 4 KiB 内提供领域 ID 和简介。空间不足时先保留 ID，
截断或分页时标记索引不完整。查询限时 1.5 秒，支持超时配置的宿主将 Hook 限时设为 3 秒。
查询失败时按提示运行 `repository.inspect`。使用正式知识前仍须执行该检查。新仓库需主动运行 Init。

Cursor 的模型与工具偏好仅作为说明；Antigravity 注册后台原生 Subagent 并声明模型档位与工具白名单，OpenCode 配置原生工具与权限，但两者均不强制限定候选目录。私有角色模式不创建
独立 Agent，也不隔离模型或工具。各平台的授权、Recorder 与 Investigator 分工和 Main Assistant 最终批准规则相同。

在业务仓库中使用前：

- Node.js 24 或更高版本（Runtime 使用 PATH 中的 `node`）。Runtime 以仓库根为 cwd 运行，请在仓库根启动会话；
- 把 `.scratch/` 加入 `.gitignore`——它保存事务临时态与本地 Feedback，不应入库；
- `context/` 应当入库，它是知识本体；
- 首次运行 `init` 建立知识树，此后在持久工程变化后运行 `update`。

使用边界：

- `code.paths` 只声明受版本控制的源。被 Git 忽略的文件（如构建产物）只存在于生成它的机器上：
  别的 clone 要么没有它（证据损坏），要么字节不同（文档一直待复核）。monorepo 中声明 `packages/foo/src/**`，而不是包根；
- 单次调用最多展开 10,000 个源文件、512 MiB；
- Runtime 只证明字节与批准一致，无法证明复核真的发生——复核由工作流和 Investigator 审查保证；
- `matched` 表示当前完整输入与一次确认一致，不能证明自然语言必然正确；
- Update 不推进 repository 或 convergence baseline；确认不依赖分支、commit ID 或历史可达性。

## 普通 Git 协作与快速检查

0.8.0 使用 `context/.meta/`：入口只保存统一 `format: 1` 与低频基线，按内容身份分文件保存不可变确认。
没有持久 `reviewRequired`、latest 指针或待审队列。不同分支新增的确认可以由普通 Git 共存，不需要
merge driver、hook 或 AI 才能正确判断；不同文档更新不会再争抢同一条当前账本记录。

解决 Markdown 冲突后，调用 `confirmation.check`，不再执行 Repair。如果最终正文、业务元数据和来源
恰好匹配某次确认，直接得到 matched；第三份组合正文得到 unmatched，而非结构损坏。需要核对的文档仍
准确时，Update 通过 `confirmedDocumentIds` 生成新确认，无需为更新 hash 改写文档。确实变化的内容才编辑。

来源缺失单独报告 unavailable；Update 可直接开始，在候选中修正 `code.paths` 后验证。危险路径、坏记录、
冲突标记和并发修改仍拒绝。计算 hash、解决 Git 冲突和完成语义审查是三件不同的事。

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"confirmation.check","input":{"scope":{"kind":"repository"},"explain":true}}
```

从 [Runtime reference](src/skills/context/references/runtime.md) 进入对应指南。计数与 CI 规则见 `audit.md`，Git 证据和批准见 `transaction.md`。
只读检查不修改正式文件。全仓 CI 必须消费全部分页并核对范围与计数，不能只看进程退出码或 status=success。
`exact_basis` 要求所有输入 matched；`content_guard` 允许已确认正文的来源单独漂移，但仍拒绝无效来源和
第三正文。具体强度由业务仓库明确选择；本插件升级不自动改业务 CI。

## 从 0.7 及更早版本迁移

新版本使用固定协议名加统一 format；旧 `/v1` 请求明确拒绝。先协调客户端和 CI 配对升级，并处理完旧
Runtime 的活动事务。旧根部 `meta.json` 在 inspect 中显示 legacy，只能通过 Migrate 写入新格式。

Migrate 要求显式选择 `import-trusted` 或 `reconfirm`，支持分页预览和 dry-run。前者原样导入旧元组，排除
旧 `reviewRequired: true` 记录；后者不导入确认。迁移不重算旧摘要来冒充当前批准，不需要恢复已删除源码，
不修改 Markdown 字节/路径/权限和既有基线。候选与旧入口在同一次事务切换中生效或恢复。

新旧入口并存、格式未知和损坏数据都不静默回退。发布新插件前须准备业务检查器，避免自动跟随发行分支的
旧检查器误用新协议。本地源码更新不代表已发布，也不自动迁移任何仓库。

首版按完整文档确认，无自动历史 GC、跨分支撤销系统或语义哈希。发现同字节的旧确认本身错误时，应纠正
文档/来源并重新审查；仅删除本地记录不能保证其他分支不会带回它，不能宣称已完成全局撤销。

## 正式知识

```text
context/
├── .meta/
│   ├── manifest.json
│   └── confirmations/<document-id>/<key>.json
└── <domain>/
    ├── domain.md
    ├── design/
    ├── manual/
    └── reflections/
```

`design/`、`manual/` 和 `reflections/` 仅在有内容时存在。安装后的插件直接使用业务仓库中的统一临时
路径，不感知 Plugydown 源码仓库：

```text
.scratch/
├── evidence/<evidence-id>/
├── feedback/<slug>-<short-identity-hash>.md
├── investigations/<slug>-<short-identity-hash>.md
├── runs/<run-id>/
└── locks/context-write/
```

- `evidence/` 保存宿主收集、Runtime 严格验证的 Git 原始字节；
- `runs/` 临时保存完整 candidate、必要 backup 和恢复 manifest；
- `locks/context-write/` 是每仓库唯一写事务的原子目录锁；
- `investigations/` 只在结果必须跨上下文或 resume 时保存短证据；
- `feedback/` 保存尚未成功晋升或显式丢弃的可复用反馈。

安全终态自动清理对应 evidence、Investigation、run 和 lock；成功晋升或显式丢弃后清理 Feedback。只有
可继续的中断或人工恢复保留现场。产品不删除 `.scratch/`、集合根或其他工具的 sibling。

## 升级提醒的范围

启动只分析有界域入口，超过 100 个域、128 KiB 域正文、索引不完整或存在写锁时不附加提示。
无信号不能证明所有文档达标。六个宿主统一采用无状态 `additionalContext` 维护期提示（不写仓库、
安装目录或用户数据文件），只在用户主动维护 Context 时核实，不打断无关任务。
各端界面和审核条件见 `host-validation.md`。

## Runtime

私有 Runtime 通过同一入口提供以下能力。

- `repository.inspect`（旧版 `capabilities: true` 与独立新版 `capabilityVersion: 2` 探测）
- `knowledge.inspect`（启动 `startup`、按类型读取 `template` 和可分页 `check`）
- `frontier.query`
- `document.outline`、`section.read`、`section.references`
- `upgrade.preview`
- `graph.validate`
- `confirmation.check`、`confirmation.retention`
- `delta.compute`
- `growth.measure`
- `feedback.match`
- `transaction`，action 仅为 `begin`、`validate`、`commit`、`resume`

所有正式写入都先形成完整 candidate，经机械验证、语义复核和 fingerprint 绑定批准后，才以目录切换
提交。Runtime 不调用模型，也不派生子进程。

## 开发

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm validate
pnpm inspect
pnpm verify:delivery
```

构建后运行 `pnpm --silent --filter @plugydown/context run bench:prompts`，按六种分发物统计各任务的必读字节与估算 tokens。

AAPlugin 是唯一 builder；`dist/` 只由其公共命令产生。

`pnpm verify:delivery` 验证发布目录、角色引用、Runtime 0755 权限、许可证及六份真实 Runtime 的 JSON 响应。
集成测试还覆盖 strict 兼容性、缺失 Contributor、角色冲突、扩展平台前后的旧平台字节和重复构建的字节/权限/报告。
它们均不调用模型。宿主文档依据及本地会话验收步骤见 [宿主验收](./host-validation.md)；自动测试不代表真实宿主会话已通过。

## License

MIT
