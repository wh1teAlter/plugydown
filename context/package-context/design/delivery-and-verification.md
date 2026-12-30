---
schema: plugydown.context.document/v1
id: package-context.delivery-and-verification
description: "查六宿主的安装根、命令名冲突、角色形态、Runtime 入口、启动索引降级与自动化验收边界。"
kind: decision
domain: package-context
relations:
  requires:
    - package-context
  supersedes:
    - package-context.packaging
    - package-context.verification-and-gaps
    - package-context.build-and-acceptance
code:
  paths:
    - packages/context/delivery.json
    - packages/context/aaplugin.config.ts
    - packages/context/src/hooks/session-start/hook.ts
    - packages/context/scripts/verify-delivery.ts
    - packages/context/scripts/prompts.ts
    - packages/context/host-validation.md
    - packages/context/package.json
    - packages/context/vitest.config.ts
    - packages/context/public/integrations/sections-demo.mjs
    - packages/context/extension/internal-roles.ts
    - packages/context/src/runtime/knowledge.ts
    - packages/context/src/skills/context/references/runtime.md
---

<a id="ctx-delivery"></a>
# 宿主里少了命令、角色或启动提示，先查哪里

先确认安装的是完整交付单元。找到主 Skill 后，沿它的相对路径查命令、角色索引和 Runtime。只替换其中一个文件，可能造成新提示词请求旧二进制无法提供的能力。

<a id="ctx-decision"></a>
<a id="ctx-packaging"></a>
## 交付单元和宿主入口

发布和验收共用 [delivery.json](../../../packages/context/delivery.json)。下表的命令路径相对主 Skill 所在的 `skills/context/`，NAME 表示小写命令名。

| 平台 | 发布根 | 角色形态 | 命令路径和例外 |
|---|---|---|---|
| Claude Code | marketplace | 原生 Agent，声明模型与工具 | `../../commands/NAME.md` |
| Codex | marketplace，插件在 `plugins/context/` | 私有 Markdown，主助手内联执行 | `../context-NAME/SKILL.md` |
| Cursor | plugin | 原生 Agent，模型和工具偏好只作说明 | `../../commands/NAME.md` |
| Antigravity | plugin | 原生后台 Subagent，含模型档位和工具白名单 | `../context-NAME/SKILL.md`，禁用模型自动调用命令 |
| OpenCode | workspace，含 `.opencode/` | 原生 Subagent，区分 edit 与 bash 权限 | `../../commands/NAME.md`，init 改名为 context-init |
| Pi | package | 私有 Markdown，主助手内联执行 | `../../prompts/NAME.md`，compact 改名为 context-compact |

OpenCode 和 Pi 的改名保留宿主自带命令。OpenCode 角色拒绝 webfetch 和 task，模型偏好仍是指引。查角色时从 `runtime/agents/index.md` 开始，OpenCode 前加 `.opencode/`。只存在私有角色文件不会产生独立模型、进程或新的公开 Skill。

[构建配置](../../../packages/context/aaplugin.config.ts)转交[包清单](../../../packages/context/package.json)的 version、description、license、author、homepage、repository、keywords。Codex 复用 author.name 和 homepage。插件名和展示名另行声明。编译时用包版本注入 `__CONTEXT_VIEW_VERSION__`，Vitest 同步该值。它影响读取快照和插件版本探测，不改变确认键或文档格式。

唯一可执行入口是 `runtime.entries.context` 的 `cli.ts`，交付为 `runtime/context/main.mjs`，权限 `0755`。保留相邻的 THIRD_PARTY_LICENSES.txt 和隐藏目录。agents 名称留给角色资源。Public 只复制平台无关的 schemas 和 integrations。Codex 与 Antigravity 共用入口建议。

<a id="ctx-rationale"></a>
## 为什么按整个单元验收

同一角色正文由[角色扩展](../../../packages/context/extension/internal-roles.ts)发现，各平台 Contributor 生成原生组件或私有资源及索引。缺少 Contributor 时严格构建要失败。若直接复制一个 Markdown 修补宿主，下一次干净构建仍会丢失它。

排查顺序是源文件、发现诊断、平台组件、交付单元、宿主是否加载和信任。先确定在哪层消失，再改那层拥有的输入。

<a id="ctx-startup"></a>
## 没有启动提示，能推断仓库没有知识吗

不能。先手动运行 `repository.inspect`。SessionStart 只提供线索，总是允许继续，实际显示取决于宿主。

1. [Hook](../../../packages/context/src/hooks/session-start/hook.ts)从绝对 cwd 找最近的 Git 根，支持 worktree 的 `.git` 文件。缺少明确工作区时要求定位。没有 context 目录则跳过。
2. 校验插件根内的普通 Runtime 文件，拒绝通过链接替换入口。以业务根目录调用一次 `knowledge.inspect` 的 startup 模式。Hook 上限 3 秒，子进程超时 1500 毫秒，输出缓冲 256 KiB。超时、旧布局或异常响应会降级为检查提示。
3. [启动查询](../../../packages/context/src/runtime/knowledge.ts)读取正式图和树指纹，只为域入口解析 Markdown，不展开业务源码。超过 100 个域、单条简介超过 1024 字节、域正文合计超过 128 KiB、活动锁或分析失败时抑制升级信号。完整检查中的唯一有效指南可给出入口 ID。
4. 简介折叠控制字符和空白，再按 JSON 字符串呈现。提示总预算 4096 个 UTF-8 字节，超限先保留 ID，再截断完整条目。仅在索引完整、signal 为 possible 且仍有空间时追加维护提醒。no_signal 不能证明子文档合规。

Hook 不写仓库、插件目录或个人状态。它提供的文本也不能授权写入。

<a id="ctx-boundary"></a>
<a id="ctx-verification"></a>
## 什么证据足以支持交付结论

- **分发物**。[交付检查](../../../packages/context/scripts/verify-delivery.ts)验证六份单元、许可证、权限、Runtime 字节及实际 JSON 响应。检查普通和扩展探测、空仓模板查询和样本库结构。模板约束由[知识规范](knowledge-and-safety.md#ctx-spec2)维护。若 agy 可用，另跑官方严格校验。缺少时记录跳过。
- **可复现性**。按[双构建流程](../../development-standards/manual/testing-and-validation.md#ctx-reproducibility)比对快照和 inspect 报告。bench:prompts 衡量文件体积，bench:sections 回放固定读取任务。两者都不能证明模型更准确。
- **宿主行为**。安装、重载、Hook 信任与可见性、命令发现、角色实际执行均需[真实会话](../../../packages/context/host-validation.md)。H01 看提醒，H02 看升级对话，H03 用三组、五题、每题至少三次的盲测。未运行时逐项列明。
- **线上自动化**。[保留策略的局部验证](transactions-and-recovery.md#ctx-retention-ci)无法证明 GitHub 机器人权限、分支保护或合并队列已配置。要查看目标仓库的实际运行证据。
