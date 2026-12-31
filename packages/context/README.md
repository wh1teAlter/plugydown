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
| `prune` | 合并重复内容，退役已由代码接管的说明，保留独有判断和必要来源 |
| `reinit` | 默认只读预览。按已审计划从空候选重建整个知识树，可调整领域、路径、身份和章节 |
| `compact` | 由单一主线维护流程淘汰部分历史确认，保留当前判断及存活文件原字节 |

产品支持 Claude Code、Codex、Cursor、Antigravity、OpenCode 与 Pi。Investigator 建立工程事实，Reflector 整理可复用的临时反馈，
Recorder 是 transaction candidate 的唯一语义作者；Main Assistant 负责授权边界和最终批准。

## 如何发起任务

说明任务和范围即可。自然语言和宿主命令共用工作流。Codex、Antigravity 提供只读调查、初始化和升级预览三个入口。
“先不写入”只允许读取与核对已有材料。即使有活动事务，也只报告现场，不采集新 Git 证据、不暂存、不写 Feedback、不恢复或演练。

| 我想做什么 | 可以直接发送 |
|---|---|
| 了解项目 | 用 Context 找出当前任务的约束、例外和实现依据，注明未核实项。 |
| 初始化 | 根据真实代码和测试初始化最小完整的 Context，保留外部规则。 |
| 全量重建 | 先预览 Reinit，盘点原有知识、引用和恢复风险。只给计划，先不写入。 |
| 日常维护 | 根据本次变更更新受影响的 Context 文档，保留已有决定并验证来源。 |
| 知识审查 | 只读检查过时、冲突、重复和缺少证据的内容，说明影响和修正建议。 |
| 收敛预览 | 按声明列出可删复述、待下沉规则、可改为链接的重复项和必须保留的边界，附证据，先不执行 Prune。 |

主 Skill 先检查状态和授权，再按任务加载指南。普通读取只需要主 Skill、Runtime 参考和读取指南。
角色分工见 [交接指南](src/skills/context/references/roles.md)，加载成本见 [离线基准](#离线基准)。安装时使用同一版本的完整交付单元。

## 从 0.11 升到 0.12

**已有工程无需重新 Init。** `format: 1`、文档头和确认记录继续有效。规范 2 从现有 Markdown 推导。
缺少推荐章节属于写作缺口。补丁版本变化本身不会触发升级提醒，手动检查也不依赖 Hook。

| 目标 | 可以直接发送 |
|---|---|
| 看状态 | 检查当前 Context，区分规范缺口、来源变化和未核实内容。 |
| 只预览 | 预览知识升级，核对现有决定的依据和反例，列出风险及另需授权的变更。先不写入。 |
| 执行已审计划 | 仅按刚才审过的结构方案升级 view 域，保留旧地址、决定和例外。报告校验结果与实际改动。 |

直接调用 Upgrade 默认只读。结构升级复用已有知识，知识升级还调查决策和经验。
明确授权后可按域或文档分批原位升级，保留文档集合、ID、路径、原始头部、权限和公开地址。
新增文档、跨篇合并、修改来源或决定需另行授权。恢复旧插件不会撤销已写入的内容，撤销需单独授权并复核反向变更。

整树改写和旧版 `context/meta.json` 的处理见 [Reinit](#全量重建-reinit)。

### 新项目的写作规范

正式文档沿用 Markdown、YAML 和 `plugydown.context.document/v1`。在业务仓库先按 [Runtime 参考](src/skills/context/references/runtime.md)
检查状态并独立协商规范 2。即使尚未 Init，也能按需取模板。

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"knowledge.inspect","input":{"mode":"template","kind":"guide"}}
```

`kind` 可选 domain、architecture、decision、guide、reference 或 reflection。新建时将 `pathPattern` 的
`context/` 映射到获准的候选根，填写 `frontMatter`。在 `body` 中替换默认标题和 TODO，按 `questions` 给出答案。
必需 H2 的锚点独立有序，标题可翻译，保留旧别名。每个必需章节和任务目标在子标题前给出直属答案，表格或列表可独立成节。
全仓恰有一个域附加 `repositoryGuide`，各域从 `ctx-tasks` 直达每篇子文档有答案的显式标题。

模板和检查共用 `src/runtime/templates.ts`。协商后可省略 `spec`，指定时必须匹配。事务在开始时冻结策略。
Init 与 Reinit 全仓严格检查。Update 与 Prune 拒绝新增或加重的错误，普通 Update 还保护无已知调用方的公开锚点。
Upgrade 严格检查选区及必要路由。旧客户端省略写作策略时沿用兼容行为，不能以此绕开已选策略。

需要统一检查时，在业务 CI 中读取全仓 `knowledge.inspect` 的全部页。分别核对 `summary.errors` 与
`summary.advice`。宽范围或跨篇重叠提醒供复核，不阻断提交。内容和证据仍需独立审查。安装不会改动 CI。

### 何时可以让代码接管说明

Init 和 Reinit 先调查，再按[单条声明](src/skills/context/references/knowledge-quality.md)判断是否值得写。
Init 只能依据现有证据还原知识。Reinit 还要用旧任务和例外检验新稿，保留没有替代的保障。
从任务入口直读第一节，检查能否决定下一步、遇到什么条件要停、哪些源码变化会使答案失效。
链接能打开也要核对它是否回答了所承诺的问题。结构检查通过不能替代这一步。
内容审计与 Prune 预览在会话内列出依据和阻塞项。Update 可原位删除已核实的复述，保留公开地址。
待下沉的约束先保留。由另获工程授权的主会话或开发者落实检查，验证正常输入、违规反例和实际修复提示后再复审。

若退役正文会使某些实际路径退出全树覆盖，先用 `repository.inspect` 单独探测 `{"capabilityVersion":3}`，
确认 `codeRetirements: 1`。按[示例](src/skills/context/references/examples.md)在 Deep Prune 开始时为每个原文档
列出精确退出路径和替代文件。直接事实用 `restatement`，已验证的执行规则用 `enforced` 并附验证文件。
同一路径的所有原文档都要解释。只改头部、仍由任意文档覆盖或未真正失去的路径不能申请退场。

Runtime 校验归属、范围、文件和事务期间的指纹。它不执行项目脚本，也不能证明检查语义等价。
由复核者检查实际结果及未覆盖的高风险例外。退场文件不再触发该文档的确认失配，持续保障交由业务检查负责。

## 章节与原位升级

| 查询或操作 | 指南 |
|---|---|
| 阅读章节、定位出链 | [阅读范围与分页](src/skills/context/references/reading.md) |
| 查入链、核对旧节去向 | [升级盘点和候选比对](src/skills/context/references/upgrade.md)、[执行条件](src/commands/upgrade.md) |
| 填写新文档、判断信息增量 | [写作](src/skills/context/references/writing.md)、[质量复核](src/skills/context/references/knowledge-quality.md) |
| 核对请求、审批和中断现场 | [示例](src/skills/context/references/examples.md)、[事务](src/skills/context/references/transaction.md)、[恢复](src/skills/context/references/recovery.md) |
| 比较整篇与按节读取 | [离线基准](#离线基准) |

全仓预览能报告已点名的外部 Markdown 指向已退役 Context 路径的断链。`supersedes` 不重定向旧链接。

消费端可在业务仓库根运行交付单元内的 `node "$UNIT/integrations/sections.mjs"` 做只读检查，
在末尾追加 `AGENTS.md` 等明确路径。检查器报告断链、歧义和来源问题，单纯可读性建议不阻断。

### 核验更新

有旧活动事务时先保留现场，获准后用兼容版本处理。按目标平台及商城清单定位插件，核对发行提交和版本。
从独立可信来源验证分发物或 Runtime 摘要，区分压缩包、目录清单与入口文件。
例如用 `shasum -a 256 "$PLUGIN/runtime/context/main.mjs"` 核对入口。未验证下载和本地构建不能充当发行信任基准。

按既有配置同步固定完整发行提交（保留模板中的 `CONTEXT_DISTRIBUTION_REVISION`）、版本和对应摘要。
CI 复用同一已核验版本的 Runtime、角色、Schema 和模板。保留原确认门禁，协商后按需启用链接检查。
旧 CI 不发送扩展请求。安装后刷新会话，复核 Hook 信任和仓库状态。

## 0.9 与确认保留

0.9 沿用 0.8 的 `format: 1` 和四字段确认文件，0.8 客户端仍能读写。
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

在 Antigravity 中，六个显式命令以带插件前缀的 Skill 暴露：`/context-init`、`/context-update`、`/context-upgrade`、`/context-prune`、`/context-reinit`、`/context-compact`（默认配置 `disable-model-invocation: true`，仅由用户显式触发）；三个内部角色以原生后台 Subagent（`agents/*.md`，`mainAgent: false, subagent: true`）注册。升级先更新对应 checkout 或插件目录，再通过 `agy plugin list --json` 确认版本与安装路径生效。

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

可以从工作树子目录启动会话。调用 `node "<绝对 Runtime 路径>"` 时将 cwd 固定到业务仓库根。
Hook 从最近的 Git 仓库或工作树根查找 `context/`，在 Git 仓库外使用启动目录。
Cursor 缺少明确工作目录时，仅有一个工作区根才自动查询。不要假定 Hook 的 `${PLUGIN_ROOT}` 在普通 shell 或 Skill 正文中展开。

发现知识库后，Hook 只读调用一次 `knowledge.inspect` 的 `startup` 模式，在 4 KiB 内提供域 ID 和简介。
空间不足时优先保留 ID 并标记索引不完整。查询限时 1.5 秒，支持超时配置的宿主将 Hook 限时设为 3 秒。
使用正式知识前仍须执行 `repository.inspect`。即使返回 `ready`，来源也可能是 `unchecked`。

Cursor 的工具与模型偏好仅作说明。Antigravity 声明后台 Subagent 的模型档位与工具白名单，OpenCode 配置原生工具与权限。
这些设置不能将写入限制到候选目录。私有角色由主助手切换职责，不创建独立 Agent，也不隔离工具或模型。

### 业务仓库准备与来源选择

- PATH 中需有 Node.js 24+。将 `context/` 纳入版本控制，在 `.gitignore` 中忽略事务与反馈目录 `.scratch/`。
- 所有写事务都需要真实 Git HEAD。空仓库获准后用 Init，日常同步用 Update，保留 repository 和 convergence 两类基线。
- `code.paths` 绑定会使本文结论失效的受控源文件。优先精确路径，确需整组文件时才用通配符。
  忽略的构建产物可能在其他工作副本缺失或字节不同。单次来源展开上限为 10,000 个文件、512 MiB。
- [Prune](src/commands/prune.md) 对没有[代码去向](#何时可以让代码接管说明)的覆盖损失仍报 `PRUNE_COVERAGE_LOST`。单列 `evidencePaths` 无效。过时或缺失的来源声明由授权的 Update 修正。
- `matched` 表示完整输入曾被确认，独立于分支、提交 ID 和历史可达性。结论是否仍然正确需核实。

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

## 全量重建 Reinit

从 0.13 开始，旧账本转换命令、参数和导入策略已移除。旧请求会被拒绝，绝不转为重建。
已用 `format: 1` 的仓库无需重建。只调整现有文档结构时优先选择 Upgrade。

1. 先请求“预览 Reinit，列出可能失效的链接和遗漏风险”。[命令](src/commands/reinit.md)要求先检查状态，再单独用
   `repository.inspect` 的 `{"reinit":true}` 取齐清单。预览不写入、不恢复，也不建立 Git 证据。
2. 核对外部调用方、独有经验、CI 和可恢复的原件。包括未提交与未跟踪内容，必要时经授权在仓库外做完整备份。
   旧路径、ID 和锚点可能改变。没有可恢复原件、遇到未知数据、混合布局、冲突或其他运行时，先停下。
3. 确认后可请求“按已审计划执行全仓 Reinit，复核旧知识的去向后再切换”。`transaction.begin` 使用
   `command: "reinit"`、全仓 Deep、`authoring: {"policy":"init"}`，将 `data.reinit.planFingerprint`
   作为 `reinitFingerprint`。预览后原树字节或权限改变须重新审查。演练需要单独授权。
4. 按当前代码和测试独立起草，再检查旧树中的例外和经验。保留未被工程检查替代的判断，另列可修复的缺口。
   复核全部新文档、来源和失效链接，按双指纹批准后切换。正式切换前原树保留，成功后的事务备份会清理。

当前格式保留不可变历史确认和已有 repository 基线，按新树重新建立 `init` 规模基线。每篇都按当前来源核对。
旧版（0.7 及更早）唯一的 `context/meta.json` 只作安全识别，重建不导入旧确认或基线。
需要原样保留旧文档并转换账本时，使用仍支持该流程的历史发行版。已有运行须用原兼容版本处理，不要手改锁或清单。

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

宿主采集 Git 原始证据。Runtime 校验后管理运行目录中的候选、备份和清单，以及每仓库唯一的写锁。
锁不会因时间或 PID 自动失效。中断或恢复结果不确定时，保留现场和全部副本。

安全终态由 Runtime 清理本次 evidence、run 和 lock。宿主仅清理本次已完成的 Investigation，
以及成功晋升或获准丢弃的 Feedback。保留 `.scratch/`、集合根和无关文件。

## 升级提醒的范围

启动只分析有界域入口，超过 100 个域、128 KiB 域正文、索引不完整或存在写锁时不附加提示。
无信号不能证明所有文档达标。六个宿主统一采用无状态 `additionalContext` 维护期提示（不写仓库、
安装目录或用户数据文件），只在用户主动维护 Context 时核实，不打断无关任务。
未看到提醒时，按[安装说明](#安装)核对宿主的加载路径、信任状态和重载要求。

## Runtime

私有 Runtime 通过同一入口提供以下能力。

- `repository.inspect`（独立探测 `capabilities: true`、`capabilityVersion: 2` 或预览 `reinit: true`）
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

正式写入先验证完整候选，再按命令复核。内容变更需独立语义复核，Reinit 审查整棵新树，
Compact 使用 `retention_review`。批准绑定候选和来源证据的两个指纹，Runtime 复验后才切换目录。
Runtime 不调用模型或派生子进程，也不能证明复核已经发生。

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

AAPlugin 是唯一 builder；`dist/` 只由其公共命令产生。

`pnpm verify:delivery` 验证发布目录、角色引用、Runtime 0755 权限、许可证及六份真实 Runtime 的 JSON 响应。
集成测试还覆盖 strict 兼容性、缺失 Contributor、角色冲突、扩展平台前后的旧平台字节和重复构建的字节/权限/报告。
这些检查均不调用模型。宿主会话只有在实际运行并核实结果后才能标为通过。

### 离线基准

在仓库根完成 `pnpm build` 后运行以下命令。

| 命令 | 衡量内容 |
|---|---|
| `pnpm --filter @plugydown/context bench:prompts` | 六宿主各路由的必读文件、UTF-8 字节及估算 tokens。每个文件只计一次，总字节除以三向上取整，不含动态 Brief、Runtime 响应或额外选读 |
| `pnpm --filter @plugydown/context bench:sections` | 在隔离样例中比较整篇和按节读取的响应成本，回放原位升级、章节映射和中断处理 |

`core` 计主 Skill 和宿主头部，`start` 加上 Runtime 参考。`preflight` 计入命令和检查指南，
`required` 为写操作补计事务指南，`deep` 再计入所需的角色和写作材料。
消费端也可运行 `node "$UNIT/integrations/sections-demo.mjs"` 回放章节样例。两项基准都不调用模型。

## License

MIT
