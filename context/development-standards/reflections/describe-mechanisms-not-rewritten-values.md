---
schema: plugydown.context.document/v1
id: development-standards.describe-mechanisms-not-rewritten-values
description: "版本号变动让文档反复失效时，用一次反事实检查决定保留数值、改写说明，还是只更新确认记录。"
kind: reflection
domain: development-standards
relations:
  requires:
    - development-standards
  related:
    - development-standards.coding-and-comments
    - package-context.delivery-and-verification
    - package-context.transactions-and-recovery
  supersedes:
    - authority-workflow.describe-mechanisms-not-rewritten-values
code:
  paths:
    - packages/context/src/internal-roles/recorder.md
    - packages/context/src/skills/context/references/writing.md
    - packages/context/src/commands/update.md
    - packages/context/package.json
    - packages/context/aaplugin.config.ts
    - .github/workflows/release.yml
---

<a id="ctx-mechanisms"></a>
# 为什么发布一次就要改一次文档

把版本号换成下一个合法值，其他代码保持原样。读者需要执行的动作会变吗？用这个问题区分该长期维护的规则和应当临时查询的值。

<a id="ctx-trigger"></a>
<a id="ctx-signals"></a>
## 只改版本，说明就失真

常见信号是发布变更只触及包清单，介绍打包流程的段落却马上需要重写。先核对实际差异。来源不匹配也可能是实现变化，不能一律当成版本噪声。

<a id="ctx-observation"></a>
<a id="ctx-pattern"></a>
## 仓库里发生过什么

历史发布提交 `68ace94`、`d0a4a14` 修改了 Context 的包版本。旧打包说明曾把当时的版本、作者和其他字段值抄进正文。`bb91892` 改为说明配置从哪里读取、如何转交这些字段。

<a id="ctx-cause"></a>
<a id="ctx-failure"></a>
## 为什么简单改数字解决不了问题

维护者在发布前更新包清单，[发行工作流](../../../.github/workflows/release.yml)据此读出版本。文档中的副本需要另一轮同步。下一次发布还会过期。把包清单从来源中删掉也会隐藏真正改变交付行为的修改。

<a id="ctx-correction"></a>
## 只保留一次事实

例如说明“构建配置从 `package.json` 读取版本，发行工作流据此生成标签”。需要当前值时直接读[包清单](../../../packages/context/package.json)。需要判断转发关系时看[构建配置](../../../packages/context/aaplugin.config.ts)。

<a id="ctx-drift"></a>
### 正文没变为什么还要复核

`code.paths` 参与来源指纹。只有读完整篇和当前来源、确认原结论仍准确后，普通 Update 才可在 begin 中列出 `confirmedDocumentIds`。无需为生成确认而改正文，也不用派 Recorder。若字段来源或发布条件改变，仍应修订对应结论。

<a id="ctx-boundary"></a>
## 什么时候应当写出精确值

如果换一个值会改变兼容性、合法输入或判断结果，读者需要看到原值和适用条件。

<a id="ctx-exceptions"></a>
### 两个反例

- `format: 1` 是协议接受条件。写成“最新格式”会让调用者无法构造请求。
- 说明某次回归时，受影响的版本区间就是证据。保留区间，并链接验证该区间的测试或变更记录。

<a id="ctx-verification"></a>
<a id="ctx-evidence"></a>
## 如何复核这条经验

查看 `git show bb91892 -- context/delivery/design/packaging.md` 的历史差异，再对照[写作指南](../../../packages/context/src/skills/context/references/writing.md)、[记录者职责](../../../packages/context/src/internal-roles/recorder.md)与[普通更新](../../../packages/context/src/commands/update.md)。若读者据此无法判断合法输入，就补回准确的契约值。
