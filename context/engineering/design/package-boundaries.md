---
schema: plugydown.context.document/v1
id: engineering.package-boundaries
description: "新增子包、资源或宿主支持时，判断产品、扩展和 AAPlugin 的责任，识别只在本地有效的修补。"
kind: decision
domain: engineering
relations:
  requires:
    - engineering
  related:
    - engineering.verification
    - engineering.release
code:
  paths:
    - .github/workflows/release.yml
    - AGENTS.md
    - packages/context/aaplugin.config.ts
    - packages/context/extension/internal-roles.ts
    - packages/context/tests/delivery/platforms.test.ts
    - pnpm-workspace.yaml
    - scripts/verify-reproducibility.ts
---

# 一个宿主缺文件，改动应该落在哪里

沿源码、构建、发布单元、实际安装逐层比对。在首次出现差异的输入处修复，确保下次干净构建仍生效。

<a id="ctx-decision"></a>
## 按首次出错的位置分工

- 各端都缺命令或 Skill，查唯一源文件及发现诊断。入口或 Hook 缺失，查[构建配置](../../../packages/context/aaplugin.config.ts)中的 entry、官方扩展和 Handler。
- 单端缺角色，沿[角色扩展](../../../packages/context/extension/internal-roles.ts)查 Contributor 和生成索引。平台专属资源不能走面向全端的 Public。
- 构建完整却加载失败，核对[实际交付单元](../../package-context/design/host-delivery.md#ctx-mechanism)。

[工程规范](../../../AGENTS.md)划分产品、Core 和平台的写入边界。构建器管理产物切换，业务仓库的知识事务由 Context Runtime 管理，两套锁和恢复流程相互独立。

<a id="ctx-rationale"></a>
## 为什么连补丁版本也要显式升级

同一份产品输入换用不同构建器，目录、权限和内容都可能变。显式升级 [catalog](../../../pnpm-workspace.yaml) 中的精确版本，连同预发布版本一起审查锁文件和六端差异。否则两次本地构建一致也无法保证下次安装得到相同构建器。

<a id="ctx-package"></a>
## 新包怎样接上工作区

1. 在工作区声明独立产品，核对[预检](../../../scripts/verify-reproducibility.ts)输出包含新包。未列出先查目录和工作区成员，私有包也须验收。
2. 预检只能发现脚本缺项。用缺少关键资源的反例证明本包的 `verify:delivery` 会失败，再做[双构建验收](../manual/verification.md#ctx-procedure)。
3. 单独接入发布并更新产品列表。[发布工作流](../../../.github/workflows/release.yml)只读取 Context 的清单和映射，工作区发现不会改变发布目标。

<a id="ctx-boundary"></a>
## 现有接口表达不了需求时

先用[缺少贡献器的反例](../../../packages/context/tests/delivery/platforms.test.ts)排除漏配，再按工程规范排查 Extension、Contributor、Public 和 Runtime 的组合。记录最小复现、受影响平台、排除理由和明确降级。只向上游提交有通用价值的缺口，禁止用产物补丁、私有分叉或第二套构建流程掩盖。
