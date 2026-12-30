---
schema: plugydown.context.document/v1
id: engineering.aaplugin-boundaries
description: "决定新能力该进入产品、Extension、Platform 还是 Core。含单平台资源、禁止的构建补丁与上游缺口调查。"
kind: decision
domain: engineering
relations:
  requires:
    - engineering
  related:
    - engineering.workspace-and-delivery
    - development-standards
    - package-context.delivery-and-verification
  supersedes:
    - delivery.ownership-boundary
code:
  paths:
    - AGENTS.md
    - packages/context/aaplugin.config.ts
    - packages/context/extension/internal-roles.ts
    - packages/context/tests/delivery/platforms.test.ts
---

<a id="ctx-framework"></a>
# 一个宿主缺少资源，应该改哪里

例子：角色说明只在一个宿主缺失。先查角色发现结果、该平台 Contributor 和交付根目录。直接往 `dist/` 里补一个文件会让本地检查与下一次构建看到不同内容。

<a id="ctx-scope"></a>
<a id="ctx-decision"></a>
<a id="ctx-ownership"></a>
## 按资源所有者选择改动点

| 对象 | 负责的一方 | 产品侧可提交的输入 |
|---|---|---|
| 构建生命周期、诊断、构建事务 | AAPlugin Core | 配置、扩展和声明 |
| Command、Skill 的发现与转换 | Core 和 Platform | 各一份规范源文件 |
| 可执行 Runtime | Core 编译和交付 | `src/runtime/` 与显式 entry |
| 平台 manifest、目录和命名 | 对应 Platform | 平台配置和获支持的组件 |
| Hook 接线和 Handler 打包 | 官方 Hooks Extension | `src/hooks/<id>/hook.ts` |
| 跨宿主角色 | 产品 Extension 提供语义，各平台消费 | 一份角色正文、按平台贡献的组件和调用索引 |

Context 写入业务仓库的候选事务由产品 Runtime 实现。它与 AAPlugin 发布构建结果的事务分别处理不同对象。

<a id="ctx-forbidden"></a>
### 哪些看似快捷的做法会破坏交付

- 禁止构建后在 `dist/` 中改名、复制、补丁或删除。禁止手写平台 manifest、第二套 renderer 或 builder。
- 禁止逐个复制 TypeScript 或自建 Runtime 编译器。不要引入旧 ACPlugin 兼容层，也不要为子包专属逻辑改 AAPlugin。
- Public copy 会到所有平台。通用 Schema 可以放在那里，某个宿主专属的配置不可以。
- 缺少测试夹具时补夹具。大面积跳过无法验证缺失 Contributor 是否会被发现。

<a id="ctx-rationale"></a>
## 为什么约束构建输入

发布与验收读取相同构建结果。若平台转换之后再补文件，缺失的依赖或组件就会在干净构建时重新暴露。构建器依赖也必须[精确锁定](workspace-and-delivery.md#ctx-dependencies)，否则相同产品输入可能得到不同的交付字节。

<a id="ctx-boundary"></a>
<a id="ctx-gaps"></a>
## 现有接口确实表达不了时

先分别核对 Extension、Contributor、Public、Runtime 及其组合。用最小输入记录期望、实际诊断、受影响宿主和排除过的途径，按仓库规则在 `.scratch/investigations/` 保存独立调查。只有通用且有意义的缺口才适合反馈上游。

修复前明确标注受限能力和可用范围。不要猴子补丁、私有 fork 或静默省略。若缺的是本应存在的角色 Contributor，应让严格构建失败。

<a id="ctx-standards"></a>
### 产品团队还要验证什么

用[新增产品流程](../manual/adding-a-package.md#ctx-procedure)检查独立交付，再按[全仓开发规范](../../development-standards/domain.md#ctx-repo-guide)核对依赖、注释和风险用例。

<a id="ctx-evidence"></a>
## 依据和可执行反例

[AGENTS.md](../../../AGENTS.md)规定所有权。[Context 构建输入](../../../packages/context/aaplugin.config.ts)展示了 Runtime、Hook 和 Public 的分工。[角色扩展](../../../packages/context/extension/internal-roles.ts)和[平台测试](../../../packages/context/tests/delivery/platforms.test.ts)可用于追踪角色冲突与缺失贡献器。
