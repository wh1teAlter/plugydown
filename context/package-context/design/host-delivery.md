---
schema: plugydown.context.document/v1
id: package-context.host-delivery
description: "排查同版本混装、某宿主找不到角色或命令、SessionStart 静默及升级提示缺失。"
kind: architecture
domain: package-context
relations:
  requires:
    - package-context
  related:
    - engineering.release
    - engineering.verification
code:
  paths:
    - packages/context/README.md
    - packages/context/aaplugin.config.ts
    - packages/context/delivery.json
    - packages/context/extension/internal-roles.ts
    - packages/context/scripts/verify-delivery.ts
    - packages/context/src/hooks/session-start/hook.ts
    - packages/context/src/runtime/knowledge.ts
    - packages/context/src/skills/context/references/runtime.md
    - packages/context/tests/delivery/platforms.test.ts
---

# 从实际安装反查缺失的命令、角色和提醒

把宿主实际加载的 Skill、角色索引和 Runtime 定位到同一次构建，再排查命令或提示。

<a id="ctx-mechanism"></a>
## 给定一个宿主，去哪里找资源

按[交付映射](../../../packages/context/delivery.json)找完整单元，再对照[安装方式](../../../packages/context/README.md)和[命令定位表](../../../packages/context/src/skills/context/references/runtime.md)。特别注意 Codex 市场目录下的插件子目录、OpenCode 的隐藏目录，以及为避开内置命令而改名的 OpenCode Init 和 Pi Compact。

角色从主 Skill 相对路径 `../../runtime/agents/index.md` 进入。Codex、Pi 按私有 Markdown 内联切换职责，不能声称另起独立代理。[原生角色](../../../packages/context/extension/internal-roles.ts)的工具或模型偏好也不能证明写入隔离。

<a id="ctx-invariants"></a>
## 版本相同却行为不同

本地重建可以不改版本。核对宿主实际加载的 Skill、角色索引和 [Runtime 入口](../../../packages/context/aaplugin.config.ts)是否来自同一安装，检查权限、许可证与能力探测结果。进程保留业务仓库 cwd。

若路径正确，按[安装说明](../../../packages/context/README.md)复查信任和重载。例如 Codex 更新后要确认 `SessionStart` 已启用且为 `trusted`，再开新会话验证。

只有角色缺失时查对应 Contributor 和索引。若仍能调用旧迁移命令，优先排查旧安装、缓存、导入方式和会话重载。不要手工补产物。

<a id="ctx-startup"></a>
## 没看到 SessionStart 提醒

先在业务根[主动探测](../manual/runtime-requests.md#ctx-contract)。[Hook](../../../packages/context/src/hooks/session-start/hook.ts)放行会话，域简介没有授权效力。

- 跳过时检查绝对 cwd 和最近的 Git 根。嵌套仓库或 worktree 的根下没有 `context/` 就会跳过。
- 只有检查提示时，核对插件入口、旧布局及查询超时。索引截断会优先保留 ID，用 `frontier.query` 深度 1 继续。
- [启动查询](../../../packages/context/src/runtime/knowledge.ts)只看有界域样本。索引截断、写锁或分析失败都可能抑制建议。即使 `signal=possible`，Hook 也只在索引完整且提示仍放得下时追加建议。`no_signal` 不能证明子文档合规。

<a id="ctx-evidence"></a>
## 复现入口

[平台用例](../../../packages/context/tests/delivery/platforms.test.ts)复现超时、截断和回调行为。[交付脚本](../../../packages/context/scripts/verify-delivery.ts)验证真实进程。用户是否收到提示按[宿主验收边界](../../engineering/manual/verification.md#ctx-acceptance)另验。
