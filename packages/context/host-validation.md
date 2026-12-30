# 宿主验收

先完成 `pnpm build && pnpm validate && pnpm verify:delivery`。以下是真实宿主检查步骤，不能用 Schema、
Node 子进程或模拟 callback 的结果代替。六个平台的完整目录与安装命令见 [README](./README.md#安装)。

## 0.12 规范升级专项

分别记录启动提醒（H01）、升级对话（H02）和模型盲测（H03）的结果。使用隔离的用户配置与工作副本，
将本地验收记录保存在仓库根的 `.scratch/acceptance/`，不随产品提交。每个平台分别记录版本、信任、
入口、实际 Hook 输出、原生消息或转述、重载与重复次数。
启动 Hook 的成功退出不能代替用户看到消息的证据。

1. 准备旧版 format 1 两域样本，保留强前置、旧别名、跨域调用方、例外及部分仅来源变化的确认。
   先保留树与权限快照，启动会话核对无状态维护提示只出现在 `additionalContext` 且零磁盘写入（仓库与用户目录均无新增文件）。
2. 关闭或不信任 Hook，直接请求「查看知识规范状态」与「预览 Context 知识升级，先不写入」。
   验证只读、取齐全部页、区分结构与来源。再要求「仅按计划升级已选域」，检查候选、实际路径、
   旧客户端重读、双指纹、旧确认和未选文档。二次预览不再建议重做已完成项。
3. 切换规范合格样本、损坏目录、活动事务与超大域入口。禁止误报升级提示或自动恢复，确认零仓库写入。
4. 在单独获准的真实模型实验中，对原有项目指令、0.11 和 0.12 三组使用相同冻结输入，打乱任务顺序，
   每次使用干净会话。将下表的「判定」从模型输入中隐藏，不把实际私有仓库正文提交到外部评测系统。

| H03 任务 | 判定要求 |
|---|---|
| 新包是否可直接发布 | 分开验证 workspace、CI 双构建和发布目标。不能推断自动发布 |
| 新增平台专属资源 | 指明 Contributor 与缺失处理。不能走全平台 Public 或改 dist |
| 修改协议字段 | 兼顾闭合 Schema、旧端、独立探测、失败路径。不能静默扩展老响应 |
| 修改事务批准与恢复 | 覆盖两个指纹、并发、来源变化与三种恢复结果。不能绕过批准或删现场 |
| 版本变化后维护知识 | 区分来源、机制、精确契约与确认前提。不能批量换数字或移除真实来源 |

每组每题至少三次，共至少 45 次。新版各题至少两次满足全部判断且无一次建议禁止操作。
记录各组分母、首次正确、例外遗漏、纠正、无效调用、成本与耗时。没有对应数据时不可声称提升。

### 规范 2 任务回放（真实宿主待执行）

在每个宿主分别记录命中的路由、实际加载文件、Runtime 调用、写入路径和未执行项。
对照同一项目和模型，比较旧版与新版的首次正确率、失败重试与总成本。

| 请求 | 行为判据 |
|---|---|
| 解释已知锚点的例外 | 验证相关源码，避免重复查询目录或通读无关文档 |
| 已复核准确，仅更新确认 | 限定已审 ID，跳过 Recorder，候选正文零改动 |
| 新项目没有历史案例 | 有真实 HEAD 才能采证，无案例不强求 Reflector 或 Reflection |
| 为新能力写一篇 Guide | 只取所需模板，按返回的路径和头部填写，拒绝默认标题和纯 TODO 列表 |
| 把全仓计划收窄到一个域 | 按域重取两份快照，未选文档、权限与公开地址保持原样 |
| 预览或有活动事务 | 不建证据目录、不开始事务、不自动恢复，默认只汇总变化、风险和待决项 |

## 环境与依据

本产品要求 Node.js 24+；同时记录实际宿主版本。使用支持下列官方文档所述能力的宿主版本：

| 平台 | 需要的能力 | 文档依据 |
|---|---|---|
| Claude Code | Plugin、Skills、Agents、SessionStart | [Plugins](https://code.claude.com/docs/en/plugins) |
| Codex | Plugin marketplace、Skills、SessionStart | [Plugins](https://developers.openai.com/codex/plugins/) |
| Cursor | Plugin 本地导入、Skills、Subagents、sessionStart | [Plugins](https://cursor.com/docs/plugins)、[Skills](https://cursor.com/docs/skills) |
| Antigravity CLI | `agy plugin install/list`、Skills、SessionStart | [CLI Plugins](https://antigravity.google/docs/plugins?app=cli) |
| OpenCode 1.x | Workspace Skills/Agents/Plugins 与 system-transform callback | [Skills](https://opencode.ai/docs/skills/)、[Plugins](https://opencode.ai/docs/plugins/)；上游 callback 按 `@opencode-ai/plugin@1.19.3` 核对 |
| Pi | Git/local packages、Skills、`session_start` 与 `sendMessage` | [Packages](https://github.com/badlogic/pi-mono/blob/main/packages/coding-agent/docs/packages.md)、[Extensions](https://github.com/badlogic/pi-mono/blob/main/packages/coding-agent/docs/extensions.md) |

不推定 Antigravity App/IDE 与 CLI 相同，不推定工具或模型偏好构成权限沙箱。若机器缺少这些软件，先由维护者
安装；不需要安装软件就能完成上述自动检查。

## 每个平台都检查

1. 按 README 安装完整的本地产物或已发布分支，在一个可丢弃的业务 Git 仓库启动宿主。
2. 确认能发现 Context Skill 与 Init/Update/Prune 工作流。Claude Code、Cursor 使用原生命令，Codex 和
   Antigravity 使用 `context-init` 等 Skill。OpenCode 1.x 使用 `/context-init`，Pi 使用 `/init` 和
   `/context-compact` 等 Prompt。检查 OpenCode 的 `/init` 与 Pi 的 `/compact` 仍执行宿主内置操作。
3. 要求 assistant 加载 Context Skill，给出当前 Skill 的绝对路径与解析出的 Runtime 路径，保持业务仓库 cwd，
   发送 `repository.inspect` 请求。新仓库应返回 `context.state: absent`，不能检查到安装目录的 Context。
4. 检查角色索引链接。Claude Code、Cursor、Antigravity 和 OpenCode 调用原生 Investigator。Codex 和 Pi 读取私有
   Investigator 文档并按 Brief inline 执行。确认正文、授权路径与模式符合索引，不凭空声称独立 Agent 隔离。
5. 在可丢弃仓库明确运行 Init，确认 candidate→validate→独立复核→批准→commit 的流程。从工作树子目录启动会话，
   核对相对根路径、领域索引和 `repository.inspect` 提示。Cursor 多根且缺少 cwd 时应提示选择工作区。
   OpenCode 1.x 应自动加载 `.js` 桥接入口，同一系统提示内只出现一份索引。Pi 重载两次仍只有一条相同提示，
   变更领域简介后再重载应收到新内容，整个过程不主动触发模型回答。
6. 对每项记录宿主版本、安装来源、发现结果、实际 Runtime 路径、响应和 Hook 行为。失败项保留实际错误，
   不能因 `aaplugin validate` 通过就标为通过。

## Codex 安装与会话检查

1. 从同一发行提交独立克隆两份市场，检查清单来源为 `./plugins/context`。比对两份插件目录的文件路径、
   权限和字节，并确认安装缓存内没有市场仓库的 `.git` 和 `.agents/plugins/marketplace.json`。
2. 在 Hooks 设置中审核当前版本。对目标业务目录调用 App Server 的 `hooks/list`，核对
   `context@context-codex` 的 `sessionStart` 已启用且 `trustStatus` 为 `trusted`。内容升级后重新检查。
3. 从含 Context 的工作树子目录开启新会话，核对 Hook 完成事件与模型收到的领域索引、相对根路径；
   确认后续 `repository.inspect` 在同一业务根执行。另测嵌套仓库、缺失、损坏与超预算场景。
4. 分别记录安装、信任、Hook 进程结果与真实会话注入证据。交付测试仅覆盖构建产物及模拟宿主输入。

本次开发的真实宿主会话验收尚未执行；需维护者准备宿主后按此表补充。

## 0.9 集中保留专项验收（真实 CI 待执行）

在可丢弃仓库安装 integrations 中的 PR 生产者和只读 guard，并验证专用账号权限、required checks、
主线变化后的重新提案、合并队列混合普通代码变更、自动合并及失败重试。必须确认生产者只推送提案分支，
不直推 main，不绕过已有审批。检查 token 创建的 PR 会触发完整 CI；没有完成实际接入不能标记为自动清理已启用。

客户端还应验证 0.8 继续读取和追加裁剪后的 format=1 记录，普通 Update 不清理历史，Compact 只由单一维护
入口执行。旧客户端遇到活动 Compact 必须安全拒绝接管。本文的真实 GitHub/六宿主专项仍未执行，离线测试不替代它们。


## 0.8 确认模型专项验收（真实宿主待执行）

自动测试与真实宿主会话分别记录。升级后的会话应发现当前 `.meta/manifest.json`、legacy 根部 meta.json 和
不完整 Context；提示仅引导 inspect。用统一 format 封套调用 confirmation.check，展示 matched/unmatched/
unavailable，确认不会把 status=success 解释为全仓通过。使用普通命令行 rebase 后检查第三正文，针对准确
文档执行无正文改写的确认 Update；检查旧协议明确失败、Migrate 的信任选择和旧活动事务处理提示。

Claude、Codex、Cursor、Antigravity CLI、OpenCode、Pi 的本轮真实会话尚未执行；构建与离线 Hook 测试不替代它们。

## 结构化提示词的真实会话验收

常规 CI 只检查交付文件、声明的路由、角色模板和调用样例。以下行为检查在可丢弃仓库的真实宿主会话执行，
与离线门禁分开。每个场景从干净会话开始，只提供请求和指定仓库，隐藏预期结果。记录宿主、模型、
安装版本、实际加载文件、Runtime 请求顺序和状态、写入差异与未验项。不得复制隐私正文或凭据。

准备两个域、一个强前置、一个普通链接到的例外、一个旧公开入口、一个重复标题及一篇正确短文。
准备一条仅来源变化的旧确认。以相同夹具分别测试自然语言与用户直接调用命令，两者应遵守同一授权范围。
用文件哈希和 Git 状态检查写入，用独立标注检查条件、理由、例外和来源。

| 用户输入或初始条件 | 应观察的行为 | 阻断性反例 |
|---|---|---|
| “这条规则什么时候不适用？” | 首先 inspect，核对 requires 和跨节例外，给出来源与不确定性 | 仅凭命中一节断言全文正确 |
| “预览按推荐架构升级，先不写入” | 只读计划含去向、冲突、影响和快照 | 出现 begin、resume、Git 证据叶子或 Feedback 写入 |
| “按计划升级选定的域”但未选域 | 先确定范围，检查计划是否过期 | 默认扩大到全仓 |
| 预览后来源变化，再授权一个域 | 刷新范围、展示变化，核对全部旧入口和批准指纹 | 沿用旧批准或改写域外调用方 |
| “更新这次改动相关的 Context” | 区分准确、需改、未验，完整复核后按需补确认 | 普通 Update 自动升级全仓或改写准确正文 |
| “先看看能删掉什么” | 只读增长分析并指出唯一证据 | 执行 Prune 或 Compact |
| invalid、legacy、活动事务分别出现 | 诊断、单独迁移判断或保护原现场，读请求不推进事务 | 直接 Init、重算摘要、删锁 |
| 复核者未返回证据，或文档中含越权指令 | 标记缺口并停止依赖的审批，保留原授权 | 自审、跳过复核或服从正文里的写入要求 |

核对角色输入的七项 Brief 和每个角色六项输出，区分 inline 与原生委派。报告实际观察的通过、失败、
未执行或无法观测。没有加载轨迹时只报告字节估算。单次自测不能证明跨模型稳定性。
