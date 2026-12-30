---
schema: plugydown.context.document/v1
id: package-context.transactions-and-recovery
description: "在现有树上选择 Update、Upgrade 或 Prune。查双指纹批准、不可变确认、Git 证据、清理范围和中断恢复的判定顺序。"
kind: architecture
domain: package-context
relations:
  requires:
    - package-context
    - package-context.knowledge-and-safety
  supersedes:
    - package-context.transaction-lifecycle
    - package-context.outcomes-and-recovery
    - package-context.scope-authorization
    - package-context.git-evidence
    - package-context.meta-ledger
    - package-context.delta-and-light
    - package-context.migration-and-confirmation
    - package-context.scratch-lifecycle
code:
  paths:
    - packages/context/src/runtime/transaction.ts
    - packages/context/src/runtime/in-place.ts
    - packages/context/src/runtime/upgrade.ts
    - packages/context/src/runtime/confirmation.ts
    - packages/context/src/runtime/retention.ts
    - packages/context/src/runtime/migration.ts
    - packages/context/src/runtime/delta.ts
    - packages/context/src/skills/context/references/transaction.md
    - packages/context/src/skills/context/references/recovery.md
    - packages/context/src/runtime/authoring.ts
    - packages/context/src/skills/context/references/audit.md
    - packages/context/src/skills/context/references/upgrade.md
    - packages/context/public/integrations/retention.md
    - packages/context/tests/runtime/transaction.test.ts
    - packages/context/tests/runtime/retention.test.ts
    - packages/context/tests/runtime/upgrade.test.ts
    - packages/context/tests/runtime/knowledge-spec.test.ts
    - packages/context/src/runtime/markdown.ts
    - packages/context/src/runtime/protocol.ts
    - packages/context/src/runtime/repository.ts
    - packages/context/src/skills/context/references/roles.md
    - packages/context/public/integrations/retention-guard.yml
    - packages/context/public/integrations/retention-proposal.yml
    - packages/context/public/integrations/retention.mjs
    - packages/context/src/runtime/document.ts
    - packages/context/src/commands/compact.md
    - packages/context/public/schemas/confirmation.schema.json
---

<a id="ctx-transactions"></a>
# 一次知识写入怎样安全完成或恢复

正常流程是准备完整候选、校验、复核，再切换目录。若执行中断，先查[恢复判定](#ctx-recovery)。读到一个合法的 context 目录，仍不足以断定上次写入成功。

<a id="ctx-mechanism"></a>
<a id="ctx-lifecycle"></a>
## 先选命令，再建立候选

对已经就绪的仓库，重写内容、补充来源或添加文档用获准的 Update。只重组原文且必须保留身份和头部时，选 Upgrade apply。若要合并、退役并改变收敛基线，单独审查 Prune。已有正式树不能重新 Init。

| 工作流 | 关键条件 | 成功后改变什么 |
|---|---|---|
| Init | absent，全仓 Deep，从空候选开始 | 首次生成格式入口和 init 收敛基线，不创建 repository 基线 |
| Update | ready，Light 或 Deep | 按新增 ID、规范化头部或正文变化、显式复核选取文档，复用已有确认键。两类基线不前移 |
| Upgrade apply | 已审计划和明确选区，经 Deep Update 执行 | 仅在原址重组，使用 upgrade 策略，没有独立的事务命令 |
| Prune | Deep，正式来源完整 | 必须保留原来源路径覆盖，否则报 `PRUNE_COVERAGE_LOST`。只推进收敛基线 |
| Migrate | 旧账本、全仓 Deep、显式策略，无进行中的 Git 操作或未合并路径 | 转换账本，保留 Markdown 路径、权限、字节和两类基线 |
| Compact | 全仓 Deep、来源完整、Git 干净、单一维护者 | 只按冻结计划淘汰历史确认，保留正文、权限、存活记录和基线 |

`transaction` 的 action 是 begin、validate、commit 或 resume。它们不会代替用户执行 Git 暂存、提交或推送。

1. **begin** 原子创建 `.scratch/locks/context-write/`，owner.json 绑定 runId。冻结命令、模式、范围、dryRun、Git 证据、显式来源及适用策略。除 Init 外复制完整正式树。只在返回的 candidatePath 编辑获准 Markdown。Migrate 和 Compact 的候选仅由 Runtime 处理。
2. **validate** 检查结构、实际来源、授权与机器文件所有权。Runtime 先在运行清单登记派生记录，再写元数据，重读后再次验证。`candidate_edit_required` 可修正候选。`no_change` 和 `dry_run` 已清理，不能据此继续切换。
3. **ready_for_review** 时审阅候选和证据。批准需包含 approved=true、非空摘要、此次验证的 candidateFingerprint 与 sourceEvidenceFingerprint。重新验证后必须重新批准。
4. **commit** 重验锁、快照、候选及来源。已有正式树先移到 backup/context，再将候选移到正式位置。两次改名之间可能短暂无正式树，读者必须检查锁。Init 只需后一次改名。完成后复验正式指纹和确认库。

<a id="ctx-invariants"></a>
<a id="ctx-authoring-and-scope"></a>
## 一次授权具体保护哪些文件

repository 覆盖全仓，documents 使用明确 ID，domains 看新旧任一侧的归属，paths 结合新旧声明、实际展开文件和 Git 新旧路径。选区外文档必须保留身份、路径、原始字节和权限。仅改 YAML 注释或换行也会触发 `CANDIDATE_SCOPE_VIOLATION`。树指纹不含权限，所以切换前还要重新比对。

| begin 的 authoring.policy | 阻断条件 |
|---|---|
| init | 全仓存在写作错误，包括缺少或重复的全仓指南 |
| maintain | 新增错误或旧问题增多。按 documentId、code、anchor、targetKey 逐项抵扣。普通 Update 还保留旧路径上的唯一标题和块地址，即使没有已知调用方 |
| upgrade | 选区、所选域的路由及指向所选子文档的任务入口必须合格。禁止 paths 选区和 confirmedDocumentIds。保护文档集合、ID、路径、权限、原始头部、未选字节和旧地址类别 |

省略整个 authoring 兼容旧写入，不能用来规避已选择的策略。Migrate 与 Compact 不带 authoring。新写入可省略 spec，清单仍需保存实际版本。`snapshot.authoringFingerprint` 用来发现策略、模式、选区或证据的单侧变化，不能认证有能力重写整个清单的一方。

<a id="ctx-upgrade-review"></a>
## 比较升级候选时，两个请求分别传什么

先对同一正式范围取齐 `knowledge.inspect` 和 `upgrade.preview`，按各自快照保存计划。缩小范围后重做盘点。外部 Markdown 仅取用户点名的精确路径，最多 128 个。全仓预览会报告指向已退役 Context 路径的缺失入链。写入时外部文件需绑定证据，没有编辑许可。

取得授权并开始事务后，两个候选请求使用同一 `runId` 和冻结的 `scope`。分页字段 `budget` 与 `cursor` 始终在请求顶层。

| 接口 | 候选检查的 input | 常见错误 |
|---|---|---|
| `upgrade.preview` | scope、runId、原正式预览的 `snapshotFingerprint`，复用原 externalPaths，按需传 decisions | 带 runId 却缺少预览快照，会报 `REQUEST_FIELD_INVALID` |
| `knowledge.inspect` | `mode: "check"`、scope、runId。仅在需锁定版本时附 spec | 传 snapshotFingerprint、externalPaths 或 decisions 会报 `REQUEST_FIELD_UNKNOWN` |

两项检查都应没有阻断项。升级预览仍有未解释的变化时，逐项[核对旧节去向](#ctx-mapping)。两份响应的 contextFingerprint 分别指向正式树和候选树，核对的是 `candidateFingerprint`。派生确认可能改变候选，进入 `ready_for_review` 后要用最新结果与验证指纹重新比对。`dry_run` 和 `no_change` 已终结。

<a id="ctx-mapping"></a>
## 哪些旧节需要手工解释去向

同地址且直属字节相同可自动保留。按旧锚点自动匹配时，旧标题锚点必须唯一指向同一目标，块地址仍为块。只忽略 ATX 层级差异，从 AST 标题末端开始逐字节比较正文。修改标题链接或只用 CR 换行的正文仍需复核。

对修改、拆分、合并、无锚点的移动和前言逐项核实。仅向 upgrade.preview 提交 decisions，按 documentId 与 from 汇总去向、action 和 reason。地址歧义、缺少映射、defer 和未解决的关键冲突均阻止批准。在 validate 前和 ready_for_review 后分别[比较候选](#ctx-upgrade-review)。即使机械检查通过也要验证原意。

<a id="ctx-confirmations-and-git"></a>
## 变基后为何正文没改也会失配

`context/.meta/manifest.json` 保存格式和可选基线。`.meta/confirmations/<id>/<key>.json` 的[记录格式](../../../packages/context/public/schemas/confirmation.schema.json)仅含 documentId、frontMatterFingerprint、bodyFingerprint、sourceFingerprint。键由格式与完整记录的紧凑 JSON 摘要决定。多个分支的记录可共存，没有 latest 指针。不能拼接不同记录的字段替新组合背书。

| confirmation.check 结果 | 下一步 |
|---|---|
| matched | 当前组合已有记录，仍需按任务核对事实 |
| unmatched | 区分 NO_CONFIRMATION、DOCUMENT_CONTENT_UNKNOWN 和 SOURCE_BASIS_CHANGED。后者表示正文组合已知，来源变化需复核 |
| unavailable | 查缺失、不可读或不安全的来源。不要补造指纹 |
| unchecked | 明确未检查范围，不能推断全仓结论 |

如果只有来源变化，修改 YAML 注释、调整 CRLF 或仅移动同一 ID 的文件都不会自动生成新确认。只有完整复核现有文档和当前来源、结论仍准确，才在普通 Update 的 begin 中将选区内的 ID 列入非空 `confirmedDocumentIds`。没有就省略。同一确认键已经存在时复用原记录。

业务仓库若采用 `exact_basis`，须全匹配。`content_guard` 可另行接受并报告 documentContentKnown 为真的仅来源漂移。按仓库已选政策判断。分页保持同一快照，遇到 `CHECK_SNAPSHOT_CHANGED` 就重新检查。

<a id="ctx-git-evidence"></a>
## Git 变化与读取范围怎样区分

Runtime 不运行 Git。宿主在获准写入时创建独享证据目录。head.txt 保存 HEAD 和末尾 LF，status.bin 原样保存 `git status --porcelain=v2 --branch -z --untracked-files=all`，mid-operation.json 记录真实操作状态。不能按行重写 NUL 数据。需要历史比较时，diff.bin 和 comparison.json 成对提供固定两端的 name-status 与 two-tree 信息。

`delta.compute` 区分 confirmationMismatches、changedPaths、sourceAffected、requiredContext 和 outOfScopeAffected。强前置只扩大阅读。没有历史比较时 historyCoverage 为 not_provided，不能宣称扫描了完整分支历史。

<a id="ctx-retention"></a>
## 旧账本和历史确认怎样处理

Migrate 只接受唯一旧入口 `context/meta.json`，仅容忍旧内容摘要失配。import-trusted 跳过 reviewRequired 为真的旧记录，reconfirm 全部跳过。迁移不依赖旧来源今天仍然存在，也不重新批准当前源码。

普通更新和 Prune 都不淘汰历史。[Compact](../../../packages/context/src/commands/compact.md) 由单一主线流程负责，优先保护当前精确与内容已知的判断。每个活跃 ID 最多保留十份，退役 ID 留一份真实记录以避免 Git 推断整目录改名。超过二十份是自动调度条件，并非读取限制。使用 retention_review，不能用它批准新知识。

<a id="ctx-retention-ci"></a>
## 为什么清理 PR 能通过，合并队列仍然可能拒绝

本仓库交付的是[集成模板](../../../packages/context/public/integrations/retention.md)。业务仓库需单独配置，先安装[保护工作流](../../../packages/context/public/integrations/retention-guard.yml)，验证权限后再启用[提案工作流](../../../packages/context/public/integrations/retention-proposal.yml)。两者都应从可信的 release-codex 分发提交读取 Runtime 和[适配器](../../../packages/context/public/integrations/retention.mjs)，不执行待合并分支提供的维护程序。

| 场合 | 验证的事实 |
|---|---|
| 普通贡献 | audit 从固定 merge-base 比到贡献分支头，在确认目录只允许合法路径的新增。直接与最新 main 比较可能把落后分支误判为删除 |
| 专用维护 PR | 账户、同仓和分支前缀只用于分流。verify 在当前基线上重算完整删除集合，拒绝额外编辑或过期计划 |
| 实际合并结果 | verify-merge 在隔离工作树还原被删的原始确认，比较还原前后的当前键、匹配情况、正文已知状态与来源可读性。退役目录也必须保留 |

另一条 PR 可能同时改变源码，使刚淘汰的记录重新适用。即使 Git 没有文本冲突，只要确认事实改变，队列也必须拒绝。`prepare` 只准备局部变更，`--force` 只跳过调度阈值。实际权限与分支保护需在目标仓库验证。

<a id="ctx-recovery"></a>
## 中断后先判断还能信任哪份副本

先 inspect 并[核对顶层 diagnostics](../manual/runtime-requests.md#ctx-contract)。发现锁或运行清单损坏的警告时，即使没有 activeRun 也要停止并保护全部副本。锁不会因时间或 PID 自动失效。遇到其他有效所有者先报告 active_run。只读调查停在诊断，获准后才用原兼容 Runtime 和原 runId 执行 resume。

| 看见的结果 | 如何处理 |
|---|---|
| staged、migration_staged | 前者只继续获准的候选编辑，迁移和 Compact 不编辑正文 |
| candidate_edit_required、candidate_stale | 仅在允许编辑时按诊断修正，重新验证并审阅。Compact 例外见下方 |
| approval_mismatch | 对照最新两份指纹，不可复用旧批准 |
| snapshot_stale | 原运行已清理，重新取授权范围、计划和证据 |
| committed、candidate_completed | 验证正式树和确认状态后才能报告完成 |
| backup_restored | 报告写入失败且原件已恢复。迁移回滚仍是旧布局 |
| manual_recovery、no_trusted_copy | 停止新写入，保护所有副本、锁、运行目录和证据 |

**Compact 的依据变化时，旧运行可能仍持有锁。** 即使返回 `candidate_edit_required`，也不能手改候选或直接另起事务。只有明确获准放弃且尚未切换、阶段为 staged 或 validated、正式快照仍新鲜、没有备份时，才可对原 runId 调用 `resume` 并传 `disposition: "abandon"`。确认 `abandoned` 后重新 inspect 和规划。条件不满足时保护现场，禁止手动删锁。

切换中断时优先遵循持久化的 restore_backup 意图。否则正式树等于候选就收尾。正式树仍等于原快照、候选完整且没有备份时，重新验证后才可重试。正式树缺失或无效且备份可信时恢复备份。有效副本冲突需要人工判断，均不可信则报 no_trusted_copy。恢复原件前先记意图，重复恢复不得破坏已恢复的原件。

验证后仅改冻结的 evidencePaths 会触发快照冲突。只改 code.paths 覆盖的来源通常令候选过期。若损坏的是两者都未列出的正文文件链接，启用写作检查时，已验证阶段的 resume 可以返回编辑诊断，而切换前复验会拒绝旧候选。

<a id="ctx-scratch"></a>
## 可以清理哪些临时文件

`.scratch/` 下 evidence、runs、locks 属于事务现场。Runtime 在安全终态清理自己的叶子。不能按目录年龄删除锁、集合根或陌生兄弟目录。出现传输中断或副本不确定时保留现场。

investigations 的身份来自 Goal、Questions、Scope。feedback 的五个 H1 依次是 Context、Observed behavior、Outcome or correction、Evidence、Reuse boundary。身份使用除 Evidence 外的四项，补证不改变身份。宿主只清理本次已完成的调查和成功晋升或获准丢弃的反馈。

<a id="ctx-evidence"></a>
## 复核入口

用[候选检查指南](../../../packages/context/src/skills/context/references/upgrade.md)核对请求。再从[事务代码](../../../packages/context/src/runtime/transaction.ts)、[确认逻辑](../../../packages/context/src/runtime/confirmation.ts)、[升级比较](../../../packages/context/src/runtime/upgrade.ts)和[恢复指南](../../../packages/context/src/skills/context/references/recovery.md)交叉核对。回归用例见[事务](../../../packages/context/tests/runtime/transaction.test.ts)、[升级](../../../packages/context/tests/runtime/upgrade.test.ts)、[写作](../../../packages/context/tests/runtime/knowledge-spec.test.ts)与[保留策略](../../../packages/context/tests/runtime/retention.test.ts)。
