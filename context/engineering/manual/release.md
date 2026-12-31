---
schema: plugydown.context.document/v1
id: engineering.release
description: "查 Context 的发布资格、预演范围、分支只更新一部分或安装后仍是旧版本时如何处理。"
kind: guide
domain: engineering
relations:
  requires:
    - engineering
  related:
    - engineering.verification
    - package-context.host-delivery
code:
  paths:
    - .github/workflows/ci.yml
    - .github/workflows/release.yml
    - README.md
    - packages/context/README.md
    - packages/context/delivery.json
    - packages/context/package.json
---

# Context 发布到一半，怎样判断下一步

中断后分别核实原提交、六个安装分支、标签和 Release。单个分支更新不能证明发布完成。

<a id="ctx-applicability"></a>
## 启动发布前

发布另需授权。确认目标版本已合入 `main`，核对[包版本](../../../packages/context/package.json)和远端 `context--v<版本>` 标签。已有同名标签就停止。同版本本地重建不能证明用户已收到更新。

<a id="ctx-procedure"></a>
## 从目标提交到安装分支

按[发布入口](../../../README.md)手动触发，核对 [CI](../../../.github/workflows/ci.yml) 与[发布任务](../../../.github/workflows/release.yml)使用同一提交。先用 `dry_run` 看分支差异，预演不推送、不创建标签或 Release。正式发布先更新安装分支，最后在原提交上打标签并生成发布说明。

<a id="ctx-interruption"></a>
## 部分成功时先查哪两件事

先查标签是否存在，再比对目标提交和分支树。

- 部分分支已更新且无标签，排除失败原因，确认输入未变并获准后重跑。相同树会跳过。若主线已前移，先重审目标。
- 有标签却缺 Release，或分支内容可疑，保留运行记录并核对标签目标。同版本重跑会被拒绝，不自行改写标签。
- 远端正确但安装仍旧，先查[实际加载路径、信任与重载](../../package-context/design/host-delivery.md#ctx-invariants)，不要为刷新单个宿主重复发布。

<a id="ctx-acceptance"></a>
## 怎样确认已经发布

逐个比对[交付映射](../../../packages/context/delivery.json)指定单元与分支根，包含隐藏文件、权限和许可证。确认标签指向原提交且 Release 可见。Pi 消费 Git 分支，别用 npm 包判断。

<a id="ctx-evidence"></a>
## 本地能验证什么

[工作区验收](verification.md#ctx-acceptance)只证明本地交付。推送、远端令牌权限和用户实际升级分别需要工作流或[安装端](../../../packages/context/README.md)证据。
