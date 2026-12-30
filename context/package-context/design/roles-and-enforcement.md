---
schema: plugydown.context.document/v1
id: package-context.roles-and-enforcement
description: "区分宿主授权和 Runtime 校验。查预览与执行、轻量与深度更新、角色交接、临时反馈及内联角色限制。"
kind: decision
domain: package-context
relations:
  requires:
    - package-context
  supersedes:
    - package-context.roles-and-briefs
    - package-context.enforcement-boundary
code:
  paths:
    - packages/context/extension/internal-roles.ts
    - packages/context/src/skills/context/SKILL.md
    - packages/context/src/skills/context/references/roles.md
    - packages/context/src/skills/context/references/knowledge-planning.md
    - packages/context/src/skills/context/references/experience-extraction.md
    - packages/context/src/internal-roles/investigator.md
    - packages/context/src/internal-roles/recorder.md
    - packages/context/src/internal-roles/reflector.md
    - packages/context/src/commands/init.md
    - packages/context/src/commands/update.md
    - packages/context/src/commands/upgrade.md
    - packages/context/src/runtime/authoring.ts
    - packages/context/src/runtime/transaction.ts
    - packages/context/src/runtime/queries.ts
    - packages/context/src/skills/context/references/transaction.md
---

<a id="ctx-enforcement"></a>
# 谁可以改候选，谁负责判断改得对不对

即使候选指纹完全匹配，一条规则也可能漏掉关键例外。主助手负责用户意图、范围和最终批准，记录者写候选，复核者根据原始来源挑战结论。

<a id="ctx-decision"></a>
<a id="ctx-enforced-vs-host"></a>
## 哪些限制真的由程序执行

| 决定 | Runtime 或构建器能验证 | 宿主仍须负责 |
|---|---|---|
| 选工作流 | 请求形状、事务命令与模式组合、锁和仓库状态 | 区分解释、提议、预览、临时演练和正式执行 |
| 选范围 | 冻结已声明的范围，拒绝越界文档变更，核对来源和确认记录 | 确认用户实际授权了哪些内容，不能把相关文档都算进选区 |
| 选角色 | 构建时校验三种角色和平台贡献 | 分开记录与复核，限制工具实际操作的文件 |
| 判断内容 | 结构、链接、地址与批准的双指纹 | 检查原意、反例和迁移去向，决定是否需要额外授权 |
| 提升经验 | Feedback 结构、身份和候选的机械验证 | 实证是否充分，是否允许写临时文件或晋升 |

例如 OpenCode 可以限制某个工具，但允许的 bash 仍可能写文件。模型偏好、Prompt 和工具清单无法把文件系统隔离在单个候选目录。

<a id="ctx-rationale"></a>
## 为什么记录者不能批准自己的工作

把“失败可重试”改写得更简洁，可能顺手删掉“取消后不能重试”。模板、链接和来源摘要都可能通过。复核时要拿原条件、代码行为和一个反例，从域入口走到候选答案，确认读者知道何时停下。

角色结论不等同于批准。只有主助手核对范围、证据、变化和未决风险后，才可以批准本次验证返回的那一对指纹。

<a id="ctx-boundary"></a>
<a id="ctx-roles-and-routing"></a>
## 收到用户请求后怎样选工作流

先读[主 Skill](../../../packages/context/src/skills/context/SKILL.md)并执行普通 inspect。传输异常、锁损坏或需要人工恢复时保护现场。有活动事务时只读请求仅报告。无效树停止写入，旧布局先预览迁移。空仓 Status 报告缺失，获准的 Init 才进入规划。

| 表达的意图 | 允许的下一步 | 必须停下的地方 |
|---|---|---|
| 解释、审查、提方案、预览或“先不写入” | 只读检索、核对源码和已有证据 | [预览不允许暂存](#ctx-preview)，不得自行做 dry run |
| 初始化空仓库 | 先按[规划问题](../../../packages/context/src/skills/context/references/knowledge-planning.md)核对职责、规则、失败路径、案例和验收 | 缺真实 HEAD 时只给计划。缺历史案例时不编造 Reflection |
| 更新现有知识 | 只有改动小、非结构性、影响映射完整且无跨域疑问时才用 Light。大型、结构性、跨域或不确定的改动走 Deep，由 Investigator 复核 | 授权范围不清先停下。仅确认已复核的准确内容时跳过 Writing 和 Recorder |
| 升级 Context | 默认预览，简报变化、风险与待决项，按需附映射或 JSON | 只有计划已审、选区明确且获准执行，才能按 Upgrade apply 写入 |
| 收敛、迁移或淘汰历史 | 分别选择 Prune、Migrate、Compact | 不能从增长提示、插件安装或分支名推断执行授权 |

小改动也可能需要 Deep。例如只重排一篇文档的必需章节就属于结构调整，须按[更新决策表](../../../packages/context/src/commands/update.md)判断是否走 Upgrade。

完整 Brief 按 Goal、Questions、Scope、Evidence、Allowed writes、Budget、Expected result 交接。读取安装内的 `runtime/agents/index.md`，按[角色规则](../../../packages/context/src/skills/context/references/roles.md)提供本次所需证据。只有单项低风险内联任务可合并字段。高风险、跨域或委派任务保留顺序和完整标题。

<a id="ctx-preview"></a>
## 预览能写文件吗

不能。按[主 Skill 的授权规则](../../../packages/context/src/skills/context/SKILL.md)，只读预览不采集新 Git 证据、不建候选、不写 Feedback，也不能 resume 或启动 dry run。发现活动事务时只报告现场。

用户明确要求 dry run 才能为演练采集必要证据、创建临时候选并验证。验证成功后候选会清理，不切换正式树。要正式应用，须重新取得适用授权、开始新事务并复核新的指纹。

<a id="ctx-handoff"></a>
## 三个角色分别交付什么

- [Investigator](../../../packages/context/src/internal-roles/investigator.md)核对事实、证据、冲突、未验证项、受影响文档和复核结论。把每条强制规则追溯到授权依据，检查每条来源支持的结论，并单独读首个目标章节，确认读者知道何时停止。仅经准许可写指定 Investigation。Init、Deep Update、升级应用、反馈晋升、Prune 和 Migrate 需复核。
- [Recorder](../../../packages/context/src/internal-roles/recorder.md)只写获准候选内的 Markdown。bootstrap、synchronize、promote、converge 分别处理初始化、同步、晋升、收敛。交付变化、去向、保留的决定、证据覆盖、暂缓项和待验证项。禁止改正式树和机器元数据。
- [Reflector](../../../packages/context/src/internal-roles/reflector.md)给出规律、触发条件、依据、反例、适用边界和建议。Init 与知识升级只在有证据时提炼。没有写权限就只在对话内返回。

Codex 和 Pi 按私有资源内联切换职责，不声称运行了独立 Agent。Compact 使用专门的 retention_review，不委派正文编写。

<a id="ctx-feedback"></a>
## 用户纠正了一次，要写入知识库吗

先判断是否为反复出现、后果显著或用户明确要求记住的经验。主助手给 `feedback.match` 提供 context、observedBehavior、outcomeOrCorrection 和 reuseBoundary。共享词可能误报，跨语言也可能漏报。先核对证据与反例。

只有明确授权才写指定临时 Feedback。晋升前要求具体 ID、Reflector 依据和 Investigator 复核。成功写入正式树或获准丢弃后才清理对应文件。详见[临时资源生命周期](transactions-and-recovery.md#ctx-scratch)。
