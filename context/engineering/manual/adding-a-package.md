---
schema: plugydown.context.document/v1
id: engineering.adding-a-package
description: "接入独立产品时，检查包身份、脚本、构建、发布和知识入口。判断哪些步骤仍然只覆盖 Context。"
kind: guide
domain: engineering
relations:
  requires:
    - engineering.workspace-and-delivery
    - engineering.aaplugin-boundaries
  related:
    - development-standards.coding-and-comments
    - development-standards.testing-and-validation
code:
  paths:
    - README.md
    - AGENTS.md
    - package.json
    - pnpm-workspace.yaml
    - .github/workflows/ci.yml
    - .github/workflows/release.yml
---

<a id="ctx-onboarding"></a>
# 新增一个可独立交付的子包

结束时应该能指出它由哪个命令构建、哪个检查会因它失败，以及谁选择它的发布目录。只在 workspace 列表里看到它还不够。

<a id="ctx-applicability"></a>
## 什么时候值得拆包

建议用独立的用户任务、交付单元和验收责任来判断是否拆包。只给现有产品多一个命令、角色或宿主资源，优先沿用现有包。通用构建能力缺口先走[框架调查](../design/aaplugin-boundaries.md#ctx-gaps)。

<a id="ctx-procedure"></a>
## 按接入顺序检查

1. 在 `packages/<name>/` 声明产品身份、Node.js 24+ 和 ESM，更新[产品清单](../../../README.md)。通过[共享 catalog](../../../pnpm-workspace.yaml)管理依赖，AAPlugin 使用精确版本。
2. 按[全仓交付要求](../../../AGENTS.md)，用同一份源码通过 AAPlugin 交付 Claude Code、Codex、Cursor、Antigravity、OpenCode 和 Pi。声明命令、Skill、六个平台和所需扩展。需要 Runtime 时给出唯一明确的可执行入口，Hook 交给官方扩展。保持 `aaplugin build` 为唯一构建命令。
3. 实现相应的类型、测试、构建、校验、检查与交付脚本。运行根任务，确认新包真的参与，特别检查 `--if-present` 跳过的项。
4. 核对[双构建选择范围](../design/workspace-and-delivery.md#ctx-ci)。如需正式发布，明确增加新产品的版本来源、交付目录、发布目标和重试规则，避免覆盖 Context 的分支或标签。修改 CI 和实际发布各自需要授权。
5. 在获准的 Context 候选中创建 `context/package-<name>/domain.md`，域名和 ID 与目录一致。按任务链接到有直接答案的标题。跨包约束链接已有文档，别复制整份规范。

<a id="ctx-acceptance"></a>
## 用一个失败用例证明验收接通

`pnpm -r list --depth -1` 能找到包，根检查能运行它的脚本。用隔离夹具证明缺少关键资源能触发失败。逐一核对六个宿主的交付根、隐藏文件、权限、许可证与两次构建输出。缺少哪一份就报告哪一份未通过，列出受限能力和原因。知识图、路由和来源可验证。未接通发布时，明确说明当前仅支持本地构建。

<a id="ctx-evidence"></a>
## 从哪里核对

[根脚本](../../../package.json)决定委派方式，[CI](../../../.github/workflows/ci.yml)决定比较范围，[release](../../../.github/workflows/release.yml)决定发布目标。若目录布局有疑问，查[知识文档放置规则](../../package-context/design/knowledge-and-safety.md#ctx-placement)。
