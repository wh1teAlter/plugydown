---
schema: plugydown.context.document/v1
id: development-standards.testing-and-validation
description: "选择离线回归用例，执行七项检查与双构建比对，区分脚本通过、产物可执行和真实宿主验证。"
kind: guide
domain: development-standards
relations:
  requires:
    - development-standards
  related:
    - engineering.workspace-and-delivery
    - package-context.delivery-and-verification
code:
  paths:
    - AGENTS.md
    - package.json
    - .github/workflows/ci.yml
    - packages/context/tests/runtime/sections.test.ts
    - packages/context/host-validation.md
    - packages/context/tests/runtime/transaction.test.ts
    - packages/context/scripts/verify-delivery.ts
---

<a id="ctx-checks"></a>
# 怎样验证改动并报告还没验证的部分

仓库要求按风险补充测试。修复回归时，建议先用旧实现复现问题。例如只改选区外文件的权限，检查正式树能否保持原样。

<a id="ctx-applicability"></a>
## 什么时候需要跑全套

定位单点问题时先跑相关测试。准备交付时跑完整序列。改构建输入、Hook、角色或协议时，还要执行对应交付单元内的程序。只有宿主真正参与过的行为才写进宿主验收结果。

<a id="ctx-procedure"></a>
## 在仓库根运行

使用根 `package.json` 指定的 pnpm 版本。全新工作区先执行 `pnpm install --frozen-lockfile`，随后依次运行以下命令。

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm validate
pnpm inspect
pnpm verify:delivery
```

`pnpm check` 到 build 结束。根递归脚本使用 `--if-present`，所以新包缺脚本时仍可能全绿。必须检查日志中实际出现的包与任务。

<a id="ctx-risks"></a>
## 从预期损失反推测试

| 风险 | 构造的反例 | 应观察到的结果 |
|---|---|---|
| 范围越界 | 未选文件仅改 YAML 注释、换行或权限 | 校验拒绝，正式树逐字节不变 |
| 过期批准 | 校验后改源码、候选或锁归属 | 旧批准无法切换，报告冲突或要求重验 |
| 中途崩溃 | 在目录改名和恢复过程中注入故障 | 能确认候选完成、恢复原件，或保留现场等待人工处理。分别测试副本冲突和无可信副本 |
| 路径越界 | 父目录穿越、符号链接、特殊文件 | 拒绝读取或写入，不能静默跳过 |
| 超预算 | 仅能容纳第一项，再让第一项也放不下 | 前者游标前进，后者明确报错，无停滞游标 |
| 提示词漂移 | 请求示例增加未知字段，或把写操作放进预览 | 校验发现不合法输入或错误授权 |

常规 CI 离线、不调用模型。夹具可有隔离目录，断言不能依赖机器路径、环境变量、随机值或当前时间。缺夹具时补夹具，避免大范围跳过。

<a id="ctx-reproducibility"></a>
## 为什么要再构建一次

第一次构建后取下面两条命令的合并输出。再运行 `pnpm build`，再次取样，逐字节比较两组输出。

```sh
node packages/context/scripts/verify-delivery.ts --snapshot
pnpm --silent --filter @plugydown/context run inspect
```

快照纳入隐藏目录、文件内容和权限，inspect 覆盖构建报告。两次相同仍要检查时间戳、绝对路径、临时路径、环境值和凭据是否被写进产物。不要修改产物来消除差异。

<a id="ctx-acceptance"></a>
<a id="ctx-reporting"></a>
## 结果可以说明什么

分别报告通过、失败和未执行项。可以说“六份构建后的 Runtime 已处理真实 JSON 请求”。仅通过模拟 Hook 和 Node 测试时，不能声称用户在 Claude Code、Codex、Cursor、Antigravity、OpenCode 或 Pi 里看到了提示。真实安装、信任和会话行为按[宿主清单](../../../packages/context/host-validation.md)记录。

<a id="ctx-evidence"></a>
## 到哪里核对

[根脚本](../../../package.json)与 [CI](../../../.github/workflows/ci.yml)决定执行顺序。[章节测试](../../../packages/context/tests/runtime/sections.test.ts)覆盖预算，[事务测试](../../../packages/context/tests/runtime/transaction.test.ts)覆盖故障注入。验证后权限变化的处理见[写入范围](../../package-context/design/transactions-and-recovery.md#ctx-authoring-and-scope)。风险要求见[工程规范](../../../AGENTS.md)。
