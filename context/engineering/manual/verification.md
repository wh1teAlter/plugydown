---
schema: plugydown.context.document/v1
id: engineering.verification
description: "重放工作区 CI，定位某个产品的文件、权限或报告差异，判断离线检查能支持哪些交付结论。"
kind: guide
domain: engineering
relations:
  requires:
    - engineering
  related:
    - package-context.host-delivery
code:
  paths:
    - .github/workflows/ci.yml
    - AGENTS.md
    - package.json
    - packages/context/scripts/verify-delivery.ts
    - packages/context/tests/delivery/platforms.test.ts
    - packages/context/tests/runtime/repository.test.ts
    - scripts/snapshot.ts
    - scripts/verify-reproducibility.ts
    - tests/fixtures/product.mjs
    - tests/reproducibility.test.ts
---

# 怎样证明一次修改可以交付

让反例先触发预期的失败，再检查真实交付入口。报告时区分夹具、构建产物和实际宿主。

<a id="ctx-applicability"></a>
## 按可能造成的损失选用例

按可能丢失的保障选反例，常规 CI 离线且不调用模型。

| 风险 | 反例和预期结果 |
|---|---|
| 新包被遗漏 | 让[第二个产品](../../../tests/reproducibility.test.ts)缺少脚本，或只改变隐藏文件，确认能定位到对应包 |
| 单端资源缺失 | 去掉必需的[角色贡献器](../../../packages/context/tests/delivery/platforms.test.ts)，严格构建须失败并保留上次完整输出 |
| 只读越权、来源失效、切换中断 | 预览不留写入。验证后换源或修改选区外权限，核对[批准失效](../../package-context/design/transactions.md#ctx-invariants)，在改名间中断时查[副本选择](../../package-context/design/transactions.md#ctx-switch) |
| 路径或分页越界 | 拒绝不安全输入。预算只够一项时游标要前进，首项也放不下时须明确失败 |

按[工程规范](../../../AGENTS.md)人工复核中文注释、权限与未自动化的例外。

<a id="ctx-procedure"></a>
## 重放 CI 并隔离两次构建的差异

按 [CI](../../../.github/workflows/ci.yml) 顺序执行。[根脚本](../../../package.json)的 `pnpm check` 只构建一次。用 `pnpm verify:reproducibility` 做双构建，再验证和验收各端。任一步失败都停止发布。

- 预检失败或输出为空，查[产品发现](../design/package-boundaries.md#ctx-package)和脚本实现。
- 文件有差异，按包和相对路径核对[快照](../../../scripts/snapshot.ts)里的内容、隐藏文件及权限。
- 只有报告不同，在目标包执行 `pnpm --silent run inspect`，检查日志混入、键顺序、空白和换行。[比对程序](../../../scripts/verify-reproducibility.ts)保留原始字节。

即使两次相同，也要排除路径、环境值、凭据和时间信息。禁止修补产物或过滤报告。

<a id="ctx-acceptance"></a>
## 结论可以写到哪一层

[交付验证](../../../packages/context/scripts/verify-delivery.ts)能证明包内入口可调用。模拟回调、脚本和离线请求无法证明用户看到提醒或模型执行了正确流程。按涉及的启动提醒、升级对话、重建等场景分别记录安装来源、信任状态、重载和实际结果。插件能加载只证明这一项，未观察的场景标为未验证。本机缺少 `agy` 时另列官方校验跳过。

<a id="ctx-evidence"></a>
## 先确认反例真的触发了产品逻辑

[特殊文件用例](../../../packages/context/tests/runtime/repository.test.ts)若在 `server.listen` 报 `EINVAL`，先缩短隔离目录，复跑单项和整套测试。套接字未创建就无法证明 Runtime 拒绝了它。

[工作区夹具](../../../tests/fixtures/product.mjs)用预制样本验证门禁。真实产品仍须单独验收，并列出失败、跳过项及影响。
