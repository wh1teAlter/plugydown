---
schema: plugydown.context.document/v1
id: engineering
description: "共享工程入口。查 workspace 与依赖、AAPlugin 分工、接入子包、CI 双构建，以及手动发布和失败重试。"
kind: domain
domain: engineering
relations:
  related:
    - development-standards
    - package-context
  supersedes:
    - delivery
code:
  paths:
    - README.md
    - AGENTS.md
---

<a id="ctx-engineering"></a>
# 从子包到发布分支

先判断问题发生在哪一步。pnpm 发现子包，AAPlugin 生成宿主产物，GitHub Actions 决定哪些产物可以发布。任一步通过都不能替代下一步的检查。

<a id="ctx-scope"></a>
## 哪些决定属于共享工程

跨包工具、构建约束和发布基础设施归这里。代码与测试规范看[开发指南](../development-standards/domain.md#ctx-repo-guide)。Context 的协议、知识和分发细节看[产品域](../package-context/domain.md#ctx-tasks)。新增产品用同层的 `package-<目录名>` 域，避免再套一层 `context/packages/`。

<a id="ctx-expansion"></a>
### 我加了包，为什么 CI 没报错却没有产物

先在日志里核实[根脚本实际运行了哪些包](design/workspace-and-delivery.md#ctx-scripts)，再看[双构建选择器](design/workspace-and-delivery.md#ctx-ci)和[发布目标](design/workspace-and-delivery.md#ctx-release)。能被 workspace 发现，只能证明接入了第一步。

<a id="ctx-tasks"></a>
<a id="ctx-ownership"></a>
## 按故障或改动选入口

| 我遇到的情况 | 先核对 | 然后确认 |
|---|---|---|
| 升级 AAPlugin，锁文件变了 | [版本集中在哪里](design/workspace-and-delivery.md#ctx-dependencies) | [为何不能自动漂移](design/aaplugin-boundaries.md#ctx-rationale) |
| 只想给一个平台增加资源 | [谁能生成它](design/aaplugin-boundaries.md#ctx-ownership) | [现有接口不够时怎么办](design/aaplugin-boundaries.md#ctx-gaps) |
| 本地全绿，CI 的两份快照却不同 | [实际比较范围](design/workspace-and-delivery.md#ctx-ci) | [本地复现](../development-standards/manual/testing-and-validation.md#ctx-reproducibility) |
| 发布中断，能否重跑 | [按标签和分支判断](design/workspace-and-delivery.md#ctx-release) | [发布单元选对了吗](../package-context/design/delivery-and-verification.md#ctx-packaging) |
| 准备增加一个工作流产品 | [要不要拆包](manual/adding-a-package.md#ctx-applicability) | [接入步骤](manual/adding-a-package.md#ctx-procedure)与[验收](manual/adding-a-package.md#ctx-acceptance) |
