---
schema: plugydown.context.document/v1
id: package-context
description: "Context product boundaries and routing for Markdown knowledge, immutable confirmations, scoped queries, migration, transactions, roles and six-host delivery."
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
    - packages/context/README.md
    - packages/context/aaplugin.config.ts
    - packages/context/src/skills/context/SKILL.md
    - packages/context/prompts.md
    - packages/context/src/commands/update.md
---

<a id="ctx-context"></a>
# Context package

This Domain covers the `@plugydown/context` product in `packages/context`. Keep its protocol, filesystem,
knowledge grammar, transactions, roles and platform behavior here. For a different product use its own
`package-<directory-name>` Domain. Consult [Engineering](../engineering/domain.md#ctx-ownership) for shared delivery
and [Development standards](../development-standards/domain.md#ctx-standards) for contributor requirements.

<a id="ctx-product"></a>
## Product boundary

Start in the business repository. The private Node Runtime accepts one JSON request on stdin and emits one response
on stdout. No daemon, HTTP service or second executable is required. `repository.inspect` determines the layout and
active run. Read the [startup hint](design/packaging.md#ctx-startup) as routing data only.

| Unit | Responsibility | What remains outside it |
|---|---|---|
| Domain | Route a real question to a precise section | A link grants no edit permission |
| Document | Own one body, sources, relations, historical confirmations and review | An unmatched tuple signals review, while structural errors require correction |
| Section | Provide a read-only, snapshot-bound Markdown view | Reading a part cannot confirm a Document |
| Decision and evidence | Keep conditions, exceptions, rationale and test links beside the rule | Code, types, lints and tests enforce executable constraints |
| Runtime and host | Runtime verifies bytes and scope. The host owns intent, roles and approval | Inline roles provide no process isolation |

The format entry is `context/.meta/manifest.json`. Immutable records live under `.meta/confirmations/`.
There is no mutable current ledger, pending flag or Repair workflow. Init, Update, Prune, Migrate and Compact use
the same transaction capability. Only `transaction.ts` mutates the repository inside Runtime.
Read-only checks create no lock, confirmation or recovery state.

<a id="ctx-tasks"></a>
## Choose the relevant topic

For reading and protocol changes use this table. For writes and distribution, go directly to
[authoring and upgrades](#ctx-maintenance), [transactions and cleanup](#ctx-operations) or
[roles and delivery](#ctx-delivery).

| Task | Decision or procedure | Exception or verification |
|---|---|---|
| Find an answer in a large Document | [Read one section](design/capabilities.md#ctx-read-sections) | [Follow exceptions](design/capabilities.md#ctx-references) and [handle a small budget](design/budgets-and-cursors.md#ctx-whole-items) |
| Call a new capability from an older installation | [Locate Runtime](manual/capability-invocation.md#ctx-locate) and [negotiate](manual/capability-invocation.md#ctx-negotiate) | [Transport vs product failure](design/wire-contract.md#ctx-envelopes) |
| Change a request or add a projection | [Wire contract](design/wire-contract.md#ctx-capabilities) | [Cursor integrity](design/budgets-and-cursors.md#ctx-cursor) and [raw vs normalized bytes](design/determinism.md#ctx-normalization) |

<a id="ctx-maintenance"></a>
## Initialize, upgrade or maintain knowledge

| Task | Decision or procedure | Exception or verification |
|---|---|---|
| Initialize or edit knowledge | [Write a useful section](design/document-grammar.md#ctx-writing) | [Placement](design/document-grammar.md#ctx-placement) and [relations](design/document-grammar.md#ctx-relations) |
| Upgrade existing Markdown in place | [Preview and trace the plan](manual/capability-invocation.md#ctx-upgrade) | [Scope safeguards](design/scope-authorization.md#ctx-upgrade) and [review duties](design/roles-and-briefs.md#ctx-review) |
| Review a change after merge or rebase | [Check confirmations](manual/migration-and-confirmation.md#ctx-after-merge) | [Legacy conversion](manual/migration-and-confirmation.md#ctx-legacy) and [CI policy](manual/migration-and-confirmation.md#ctx-failures) |
| Investigate missing sources or excessive scope | [Path safety](design/path-and-glob-safety.md#ctx-physical) and [glob expansion](design/path-and-glob-safety.md#ctx-expansion) | [Delta streams](design/delta-and-light.md#ctx-streams) and [Light or Deep](design/delta-and-light.md#ctx-review-depth) |

<a id="ctx-operations"></a>
## Authorize, recover or clean up a transaction

| Task | Decision or procedure | Exception or verification |
|---|---|---|
| Authorize a change | [Collect Git evidence](design/git-evidence.md#ctx-evidence-files) and [begin](design/transaction-lifecycle.md#ctx-begin) | [Validate the complete candidate](design/transaction-lifecycle.md#ctx-validate) and [check the approval](design/transaction-lifecycle.md#ctx-commit) |
| Recover an interrupted write | [Outcome table](design/outcomes-and-recovery.md#ctx-outcomes) | [Resume](design/outcomes-and-recovery.md#ctx-resume) and [preserve conflicting copies](design/outcomes-and-recovery.md#ctx-crash) |
| Decide what may be removed | [Prune coverage](design/scope-authorization.md#ctx-prune) | [Confirmation retention](design/meta-ledger.md#ctx-retention) and [scratch cleanup](manual/scratch-lifecycle.md#ctx-cleanup) |

<a id="ctx-delivery"></a>
## Delegate work or verify delivery

| Task | Decision or procedure | Exception or verification |
|---|---|---|
| Delegate an investigation or record feedback | [Role Brief](design/roles-and-briefs.md#ctx-brief) and [feedback matching](design/capabilities.md#ctx-feedback) | [Host obligations](design/enforcement-boundary.md#ctx-host-duties) |
| Deliver or verify a host integration | [Packaging](design/packaging.md#ctx-configuration) and [role delivery](design/packaging.md#ctx-roles) | [Build checks](manual/build-and-acceptance.md#ctx-gates), [risk coverage](design/verification-and-gaps.md#ctx-runtime-tests) and [real sessions](manual/build-and-acceptance.md#ctx-host-sessions) |
| Change the prompts or investigate unexpected writes | [Intent and authority](design/roles-and-briefs.md#ctx-routing) and [role handoffs](design/roles-and-briefs.md#ctx-handoffs) | [Measure actual prompt files](manual/build-and-acceptance.md#ctx-prompt-cost) and [verify behavior](design/verification-and-gaps.md#ctx-prompt-tests) |

<a id="ctx-reading"></a>
## Bounded use of a package Domain

Inspect first. Resolve an active transaction before writing. For ready Context, use the startup Domain index or
`frontier.query` depth 1, then the selected Domain route and depth 2 metadata with the necessary `requires` closure.
Read prerequisites before the answer. Use an explicit anchor or discover a temporary ID in `document.outline`.
Follow relevant exceptions and evidence. Only an explicit `selectors.documentIds` entry yields a depth 3 body.

Delta reports selected mismatches and reading prerequisites. A sibling in the same Domain gains no write permission.
A [growth hint](design/capabilities.md#ctx-growth) about concentration cannot authorize regrouping or Prune.
