---
schema: plugydown.context.document/v1
id: engineering.workspace-and-delivery
description: "根脚本会运行哪些包，CI 实际比较什么，release 怎样选版本和分支，发布中断后何时可以重试。"
kind: architecture
domain: engineering
relations:
  requires:
    - engineering
  related:
    - engineering.aaplugin-boundaries
    - engineering.adding-a-package
    - development-standards.testing-and-validation
    - package-context.delivery-and-verification
code:
  paths:
    - AGENTS.md
    - package.json
    - pnpm-workspace.yaml
    - .github/workflows/ci.yml
    - .github/workflows/release.yml
    - packages/context/package.json
    - packages/context/delivery.json
---

<a id="ctx-workspace"></a>
# 为什么 workspace 能构建，发布却只处理 Context

workspace、根脚本和发布工作流各自选择目标。判断一个包能否交付，要沿着这三个选择点查到最终目录。

<a id="ctx-ownership"></a>
<a id="ctx-dependencies"></a>
## 版本和依赖由哪里决定

根 `package.json` 的 `packageManager` 固定 pnpm，开发和 Runtime 要求 Node.js 24+ 与 ESM。`pnpm-workspace.yaml` 发现 `packages/*`，使用手动 catalog 并清理未使用的条目。子包引用 `catalog:`，升级时核对实际解析版本和锁文件。

AAPlugin kit、Platform 和 Extension 都要精确版本，预发布也一样。构建器变更能改变输出字节。最终产品不得使用 `file:`、仓库外 workspace 或 Git SHA/URL 依赖。按[仓库规范](../../../AGENTS.md)，不使用 npm 或 yarn，不引入 Turborepo 或 Changesets。唯一构建路径是 `aaplugin build`。Context 的 YAML 与 Markdown 解析库还涉及[随包许可证](../../package-context/design/delivery-and-verification.md#ctx-packaging)。

<a id="ctx-mechanism"></a>
<a id="ctx-scripts"></a>
## 从根命令追到子包

`lint` 运行根 ESLint。`typecheck`、`test`、`build`、`validate`、`inspect`、`verify:delivery` 通过 `pnpm -r --if-present run <name>` 委派。`dev` 则明确选择 Context。

新增包只实现了 build 时，根测试可能跳过该包。先查子包脚本和实际日志。`pnpm check` 只包含前四项，完整验收按[七项检查](../../development-standards/manual/testing-and-validation.md#ctx-procedure)执行。

<a id="ctx-ci"></a>
## CI 怎样证明同一输入能重复交付

推送到 main、dev，提交 PR 或被工作流调用时，[ci.yml](../../../.github/workflows/ci.yml)在 Ubuntu 和 Node 24 上冻结安装，执行 lint、类型、测试、构建与 validate。随后比较两次构建的 Context 快照和该包的 inspect 报告，再运行根 verify:delivery。

这里的 inspect 使用包过滤器。其他包即使有 inspect 脚本，也不会因此获得双构建验收。CI 只读，不发布，也不代表多版本或真实宿主测试。

<a id="ctx-release"></a>
## 发布一半失败了，是否应该重跑

先查本次工作流选中的提交和标签。手动 release 只接受 main，用该提交的 Context 包版本构造 `context--v<version>`。准备阶段拒绝已有标签，随后在同一提交复用 CI。

| 观察 | 应对 |
|---|---|
| 需要看将发布什么 | 手动执行时选择 `dry_run`，仍会检查和构建，不推送分支、不创建标签或 Release |
| 一些分支已更新，标签尚未创建 | 确认仍使用目标提交和同一版本。获准重试时，相同树会跳过，其余分支继续发布 |
| 标签已经存在 | 同版本不会再次发布。先核对标签、Release 和各分支的实际状态，不能假定重跑会修复 |
| 主分支前进了 | 重新核对输入。相同分支名不能证明内容相同 |

发布 job 重新构建，按[交付映射](../../../packages/context/delivery.json)依次发布完整单元至 `release-<platform>`，保留隐藏文件和可执行位。最后创建标签和 GitHub Release。六个分支并非一次原子更新。

<a id="ctx-invariants"></a>
## 什么不能被重试改变

发布版本只使用一次。真实发版前应先变更包版本并合入 main。构建、验证和发布使用同一提交上的配置，禁止在验收之后修补产物。Pi 也走 Git 分发，没有 npm 发布步骤。

<a id="ctx-evidence"></a>
## 检查目标是怎样选出来的

对照[根脚本](../../../package.json)、[工作区](../../../pnpm-workspace.yaml)、[包清单](../../../packages/context/package.json)及[发布工作流](../../../.github/workflows/release.yml)的 prepare、verify、publish。重试前看实际运行记录，工作流源码只能说明预期行为。
