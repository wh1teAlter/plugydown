---
schema: plugydown.context.document/v1
id: engineering
description: "全仓开发指南。查新产品接入、依赖约束、工作区双构建验收和发布失败后的处理方式。"
kind: domain
domain: engineering
relations:
  related:
    - package-context
code:
  paths:
    - AGENTS.md
    - README.md
---

# Plugydown 开发入口

先确认改动属于产品、扩展还是 AAPlugin，再沿真实安装入口验收。

<a id="ctx-scope"></a>
## 哪些决定由仓库统一

这里负责工作区、交付与发布。查知识维护、写入和恢复，进 [Context 领域](../package-context/domain.md#ctx-tasks)。

<a id="ctx-repo-guide"></a>
## 全仓开发指南

[工程规范](../../AGENTS.md)界定依赖、注释和写入边界。[开发入口](../../README.md)提供安装与验收命令。工作区检查通过后，仍须单独确认发布范围和授权。

<a id="ctx-tasks"></a>
## 从维护任务进入

| 任务 | 入口 |
|---|---|
| 新增子包或升级构建器 | [接入产品](design/package-boundaries.md#ctx-package) · [版本取舍](design/package-boundaries.md#ctx-rationale) |
| 单端缺文件 | [定位责任层](design/package-boundaries.md#ctx-decision) · [框架缺口](design/package-boundaries.md#ctx-boundary) |
| 设计回归或排查构建差异 | [选反例](manual/verification.md#ctx-applicability) · [重放 CI](manual/verification.md#ctx-procedure) · [验收边界](manual/verification.md#ctx-acceptance) |
| 发布 Context | [前提](manual/release.md#ctx-applicability) · [预演](manual/release.md#ctx-procedure) · [部分成功](manual/release.md#ctx-interruption) |
| 每次发版都要改文档 | [替换测试](reflections/version-drift.md#ctx-correction) · [必须保留的值](reflections/version-drift.md#ctx-boundary) |
