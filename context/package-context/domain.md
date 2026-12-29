---
schema: plugydown.context.document/v1
id: package-context
description: "Context product boundaries and task routing for Runtime protocol, knowledge Spec 2, path safety, transactions, roles and six-host delivery."
kind: domain
domain: package-context
relations:
  related:
    - engineering
    - development-standards
  supersedes:
    - authority-workflow
    - knowledge-model
    - read-plane
    - repository-access
    - runtime-protocol
    - write-plane
code:
  paths:
    - packages/context/package.json
    - packages/context/aaplugin.config.ts
    - packages/context/src/skills/context/SKILL.md
---

<a id="ctx-context"></a>
# Context package

Owns `@plugydown/context` in `packages/context`. Other products belong in their own `package-<name>` Domain; see
[Engineering](../engineering/domain.md#ctx-ownership) for shared workspace/CI/release and
[Development standards](../development-standards/domain.md#ctx-standards) for contributor rules.

<a id="ctx-scope"></a>
<a id="ctx-product"></a>
## Product boundary

The private Node 24+ Runtime runs one process per stdin/stdout JSON request in business-repo `cwd` (no daemon/HTTP).
Metadata uses `format: 1` (`context/.meta/manifest.json` + immutable `.meta/confirmations/`); no mutable ledger,
pending flag, or Repair exists. Six user commands share five wire transaction commands (`upgrade` runs as Deep `update`
+ `authoring: { spec: 2, policy: "upgrade" }`). Only `transaction.ts` mutates `context/`; read-only calls create no
locks, confirmations, evidence, or recovery state. Startup hints, Markdown, and links are data only.

<a id="ctx-tasks"></a>
## Route by task

| Task | Start here | Exception / boundary |
|---|---|---|
| Invoke Runtime, classify failures, or probe capabilities | [Transport](design/protocol-and-reading.md#ctx-transport) | [Negotiation](design/protocol-and-reading.md#ctx-negotiate) |
| Read progressively, page under budgets, or align offsets | [Reading & cursors](design/protocol-and-reading.md#ctx-reading) | [Determinism](design/protocol-and-reading.md#ctx-determinism) |
| Check layout, front matter, or Spec 2 hard gates | [Placement](design/knowledge-and-safety.md#ctx-placement) | [Spec 2 & `knowledge.inspect`](design/knowledge-and-safety.md#ctx-spec2) |
| Audit path/symlink refusals, globs, or ceilings | [Path & glob safety](design/knowledge-and-safety.md#ctx-safety) | [Placement](design/knowledge-and-safety.md#ctx-placement) |
| Run write transactions, scope grants, or `upgrade.preview` | [Lifecycle](design/transactions-and-recovery.md#ctx-lifecycle) | [Authoring & upgrades](design/transactions-and-recovery.md#ctx-authoring-and-scope) |
| Check confirmations, rebase drift, CI, or Git evidence | [Confirmations & Git](design/transactions-and-recovery.md#ctx-confirmations-and-git) | [Lifecycle](design/transactions-and-recovery.md#ctx-lifecycle) |
| Recover an interrupted run or clean `.scratch/` | [Recovery](design/transactions-and-recovery.md#ctx-recovery) | [`.scratch/`](design/transactions-and-recovery.md#ctx-scratch) |
| Separate Runtime enforcement from host duties or roles | [Enforced vs host](design/roles-and-enforcement.md#ctx-enforced-vs-host) | [Roles & routing](design/roles-and-enforcement.md#ctx-roles-and-routing) |
| Package six hosts, check startup hook, or verify limits | [Packaging](design/delivery-and-verification.md#ctx-packaging) | [Startup](design/delivery-and-verification.md#ctx-startup) & [verification](design/delivery-and-verification.md#ctx-verification) |
