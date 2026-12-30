---
schema: plugydown.context.document/v1
id: development-standards.coding-and-comments
description: "修改 TypeScript、测试和脚本时，如何安排 ESM 导入、中文 TSDoc、变量注释和安全的局部暂存。"
kind: guide
domain: development-standards
relations:
  requires:
    - development-standards
  related:
    - engineering.aaplugin-boundaries
    - development-standards.testing-and-validation
    - development-standards.describe-mechanisms-not-rewritten-values
code:
  paths:
    - AGENTS.md
    - eslint.config.mjs
    - package.json
    - pnpm-workspace.yaml
    - tsconfig.base.json
---

<a id="ctx-coding"></a>
# 写代码和审查差异

改完一个函数后，审阅者应能判断谁调用它、何时允许调用、失败会留下什么，以及这次修改是否触碰了别人的工作。

<a id="ctx-applicability"></a>
## 何时使用

适用于包内源码、构建输入、脚本和测试辅助函数。改动涉及框架提供的资源时，先查 [AAPlugin 的所有权](../../engineering/design/aaplugin-boundaries.md#ctx-ownership)。

<a id="ctx-procedure"></a>
## 从修改前的状态开始

先记录工作树和暂存区，再改源文件。把约束写在声明附近，测试覆盖正常结果及最容易误判的边界。交付前回到同一组差异核对。

<a id="ctx-tools"></a>
### ESM、依赖与格式

- 使用 pnpm 和 workspace catalog。AAPlugin 的依赖值必须精确。最终依赖不得指向本地文件、仓库外 workspace、Git SHA 或 URL。
- TypeScript 按 NodeNext 解析，启用严格类型、精确可选属性和索引访问检查。Runtime 源码的相对导入沿用 `./module.js`，纯类型使用 `import type`。只用 `tsc --noEmit` 检查类型。
- ESLint 继承 `@antfu/eslint-config`，单引号、无行尾分号。规则排除了 Markdown、YAML、TOML 和产物目录，提示词链接和请求示例另需执行交付检查。

<a id="ctx-comments"></a>
### 注释要说明哪个决定

函数、方法、类、接口、类型别名和枚举前写中文 TSDoc。内部实现可用一句话交代作用或副作用。公开 API 说明参数、返回值、失败方式和调用阶段。下面用一个只读函数说明粒度。

```ts
/**
 * 计算一段原文占用的 UTF-8 字节数。
 * @param text - 尚未规范化换行的正文。
 * @returns 原文字节数，空串返回零。
 * @throws 合法字符串输入下不主动抛错。
 * @remarks 切分读取区间前调用。
 */
function bodyBytes(text: string): number {
  return Buffer.byteLength(text, 'utf8')
}
```

模块常量、状态和类字段要有前置说明。字段名看不出单位、所有者或生命周期时补充说明。有独立业务语义的局部变量写中文行注释。循环变量、catch 绑定、简单索引、纯解构和明显的测试实际值与期望值可省略。

<a id="ctx-git-safety"></a>
### 同一文件里已有别人的改动

`git status --short` 看三类变更，`git diff --cached` 看已暂存部分，`git diff` 看工作区相对索引的部分。二者都要看。只获准暂存本次内容时，混合修改用分块选择，再重读暂存差异。

禁止用 `reset`、`checkout` 或 `clean` 覆盖已有工作。获准 Git 提交后遵循 Conventional Commits，例如 `fix(context): 保留未授权文档的换行`。Context 事务成功不会替你创建 Git 提交。

<a id="ctx-acceptance"></a>
## 怎样判断可以交付

检查通过、注释与真实失败路径一致，改动范围可以逐项解释。确认生成目录没有入库，未获准暂存的内容仍保持原状态。涉及输出的修改还需[双构建比对](testing-and-validation.md#ctx-reproducibility)。

<a id="ctx-evidence"></a>
## 规则从哪里来

[工程规范](../../../AGENTS.md)规定注释和改动边界。[ESLint 配置](../../../eslint.config.mjs)、[类型配置](../../../tsconfig.base.json)、[根脚本](../../../package.json)和[依赖目录](../../../pnpm-workspace.yaml)决定实际工具行为。
