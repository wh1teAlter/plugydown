---
schema: plugydown.context.document/v1
id: development-standards
description: "全仓开发指南。改代码前查技术栈、中文注释和 Git 边界，交付前查风险用例、双构建与验收口径。"
kind: domain
domain: development-standards
relations:
  related:
    - engineering
code:
  paths:
    - AGENTS.md
---

<a id="ctx-standards"></a>
# 在 Plugydown 提交一次可信的变更

先读[仓库约定](../../AGENTS.md)。改动越过子包边界时，再查[构建与发布的责任分工](../engineering/domain.md#ctx-ownership)。

<a id="ctx-scope"></a>
## 哪些规则跨包生效

[仓库规范](../../AGENTS.md)规定跨包约束，下文概括实际操作与建议。Context 的协议、锁和恢复由[产品域](../package-context/domain.md#ctx-tasks)解释。本文档里的操作说明不授予写入权限。

<a id="ctx-repo-guide"></a>
## 全仓开发指南

1. **动手前**，区分已有暂存、未暂存和未追踪改动。保留用户的工作，只操作获准的路径。
2. **实现时**，使用 Node.js 24+、ESM 和 pnpm workspace。AAPlugin 依赖在 catalog 中精确锁定。只给 AAPlugin 提供构建输入，禁止编辑 `dist/`。声明写中文 TSDoc，解释业务变量的含义。
3. **验证时**，按风险补充测试，覆盖相关失败路径，再跑[完整检查](manual/testing-and-validation.md#ctx-procedure)。常规 CI 离线且不调用模型。交付物连续构建两次，比较字节、权限和报告。
4. **交付时**，区分自动检查和真实宿主结果。按实际授权暂存或提交，用 Conventional Commits。`.scratch/` 和 `packages/*/dist/` 留在本地。

<a id="ctx-tasks"></a>
## 这次改动应先查什么

| 手头的问题 | 先看 | 容易漏掉 |
|---|---|---|
| 给 Runtime 加函数或类型 | [中文注释示例](manual/coding-and-comments.md#ctx-comments) | [ESM 导入和类型检查](manual/coding-and-comments.md#ctx-tools) |
| 同一文件已有用户修改 | [区分两层差异](manual/coding-and-comments.md#ctx-git-safety) | 新文件不会出现在普通 diff 中 |
| 改了锁、游标或文件操作 | [失败时还剩下什么](manual/testing-and-validation.md#ctx-risks) | [怎样验证可复现](manual/testing-and-validation.md#ctx-reproducibility) |
| 验收通过，能说六个宿主都能用吗 | [报告证据边界](manual/testing-and-validation.md#ctx-reporting) | [真实会话检查](../package-context/design/delivery-and-verification.md#ctx-verification) |
| 每次发布文档都过期 | [版本值是否需要写进正文](reflections/describe-mechanisms-not-rewritten-values.md#ctx-correction) | [必须保留字面量的反例](reflections/describe-mechanisms-not-rewritten-values.md#ctx-exceptions) |
