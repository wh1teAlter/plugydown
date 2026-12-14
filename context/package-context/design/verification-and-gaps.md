---
schema: plugydown.context.document/v1
id: package-context.verification-and-gaps
description: "Schema, immutable confirmation, migration, transaction and real-Git test coverage, six-platform delivery checks and explicit host/concurrency verification limits."
kind: decision
domain: package-context
relations:
  requires:
    - package-context
  related:
    - engineering.workspace-and-delivery
    - development-standards.testing-and-validation
    - package-context.enforcement-boundary
  supersedes:
    - delivery.verification-and-gaps
code:
  paths:
    - packages/context/delivery.json
    - packages/context/host-validation.md
    - packages/context/package.json
    - packages/context/scripts/verify-delivery.ts
    - packages/context/tests/delivery/platforms.test.ts
    - packages/context/tests/runtime/fixture.ts
    - packages/context/tests/runtime/knowledge.test.ts
    - packages/context/tests/runtime/confirmation.test.ts
    - packages/context/tests/runtime/migration.test.ts
    - packages/context/tests/runtime/transaction.test.ts
    - packages/context/vitest.config.ts
    - packages/context/scripts/prompts.ts
    - packages/context/prompts.md
    - packages/context/tests/delivery/prompts.test.ts
    - packages/context/tests/runtime/sections.test.ts
    - packages/context/tests/runtime/upgrade.test.ts
    - packages/context/tests/runtime/retention.test.ts
    - packages/context/tests/runtime/retention-integration.test.ts
    - packages/context/tsconfig.json
---

<a id="ctx-verification"></a>
# Context verification and remaining gaps

Shared gate ordering and infrastructure are documented in `development-standards.testing-and-validation` and
`engineering.workspace-and-delivery`. This Document owns the evidence specific to packages/context.

<a id="ctx-delivery"></a>
## Package gates and delivery checks

The package supplies typecheck (tsc --noEmit), test (vitest run), AAPlugin build/validate/inspect/dev, and the read-only
delivery verifier. Root lint uses ESLint. Root check covers only lint, typecheck, test and build; validation, inspect and
delivery verification remain separate requirements.

[verify-delivery.ts](../../../packages/context/scripts/verify-delivery.ts) snapshots every dist file's relative path, SHA-256 and permission mode,
including hidden directories, and refuses symlinks or special files. The shared CI's Context-specific comparison adds
its inspect report, builds again and fails on any byte, mode, path or report difference.

The verifier uses the complete release units in `packages/context/delivery.json`, not a blanket marketplace assumption.
It checks Runtime mode 0755, adjacent YAML and Markdown parser licenses, public schemas and integrations, Skill-relative
Runtime/index paths, canonical role bodies, native registrations, private-role isolation and host metadata. Each shipped
Runtime is executed with a separate empty business Git repository as cwd. Its response must satisfy the public Schema
and report absent Context; Runtime and license bytes must agree across hosts.

[The delivery suite](../../../packages/context/tests/delivery/platforms.test.ts) builds through the public runProject API using registry-installed dependencies. It
requires native Runtime compatibility and only native/transform capability results. It compares repeated bytes, modes
and reports, and proves that selecting more Platforms preserves existing Claude/Codex output. Missing Contributors and
canonical Agent collisions must fail while preserving the previous complete output.

The same suite invokes generated OpenCode and Pi Hook modules through simulated callbacks: business cwd, deduplicated
OpenCode system hints, Pi messages without an unsolicited new turn, and absent-Context behavior. These are adapter tests,
not real host sessions.

The delivery suite also runs the packaged Codex example and checker, including a failing link.
The verifier validates the shipped Skill references and Runtime JSON examples.
If available, the Antigravity CLI adds its own strict validation. Absence of that CLI is an explicit skip.

<a id="ctx-schemas"></a>
## Public Schemas

One delivery contains document.schema.json, meta.schema.json, confirmation.schema.json and runtime.schema.json. The strict Ajv 2020-12 checks in
[the test fixture](../../../packages/context/tests/runtime/fixture.ts) verify each exercised response, accepted request and committed
current metadata/front matter/confirmation records after a successful commit. Rejected requests may be intentionally malformed. The metadata Schema accepts the current format entry plus historical v1/v2 ledger shapes for migration. Only legacy
v2 permits reviewRequired. Current confirmations have four exact fields; Runtime additionally checks canonical bytes,
filename key and Document-directory identity.

The source path rules appear in both document and Runtime Schemas: .git, .scratch and context are forbidden only as the
first segment, while node_modules is forbidden at any depth. Changes to those rules must keep parser and public Schemas
aligned. A shape no test produces remains outside the Schema assertions executed by that run.

<a id="ctx-runtime-tests"></a>
## Runtime risk coverage

The Runtime suite covers protocol/format rejection, graph and record integrity, safe paths, source availability,
budget/cursor behavior and approval freshness. Confirmation tests exercise complete-tuple identity, source-only drift,
third-body mismatch, missing sources and refusal to combine fields from different historical records.

Real Git fixtures cover independent branch changes without a driver, same-paragraph conflicts, delete/modify, multiple
rebased commits, repeated rebase, baseline conflicts, worktree isolation and partial staging without index changes.
Migration fixtures cover both explicit strategies, original-byte/mode/baseline preservation, unfinished legacy review
exclusion, current missing sources and subsequent Update in the same checkout. Transaction fixtures cover protected
records, new-record ownership, revalidation, interrupted derived writes and Document move/delete/ID behavior.

Concurrency includes rival-lock fixtures and simultaneous begin calls in one process. This is not multiprocess or
network-filesystem stress testing. Recovery tests exercise candidate completion, original restoration, conflicting
copies and no trusted copy. Passing assertions do not establish unmeasured coverage or semantic review quality.

| Risk | Executable evidence |
|---|---|
| Offsets, aliases, repeated headings, code, links, UTF-8 boundaries and stale cursors | [Section tests](../../../packages/context/tests/runtime/sections.test.ts) |
| Old clients, missing evidence, changed sources, external callers, invalid candidates and recovery | [Upgrade tests](../../../packages/context/tests/runtime/upgrade.test.ts) |
| Approval invalidation, derived records and interrupted switches | [Transaction tests](../../../packages/context/tests/runtime/transaction.test.ts) |
| Retained facts and single-coordinator checks | [Retention tests](../../../packages/context/tests/runtime/retention.test.ts) and [integration fixtures](../../../packages/context/tests/runtime/retention-integration.test.ts) |

See [the packaged comparison](../manual/build-and-acceptance.md#ctx-examples) for end-to-end retrieval,
preview and maintenance. Synthetic role decisions cannot establish autonomous model behavior.

<a id="ctx-prompt-tests"></a>
## Which prompt claims are tested?

[Static scenarios](../../../packages/context/tests/delivery/prompts.test.ts) check manually labelled route expectations,
authority, conditional guides, recovery outcomes, the seven input headings and each six-part handoff.
[Delivery checks](../../../packages/context/scripts/prompts.ts) locate actual commands for each host, follow Markdown links
and validate wire examples. Fault fixtures cover missing guides and invalid JSON envelopes.
The [benchmark](../../../packages/context/prompts.md) measures file bytes in these declared paths.

For actual model behavior use [the host matrix](../../../packages/context/host-validation.md). Verify the observed
Runtime sequence, changed paths, handoffs and coverage of independent task facts. Keep unobserved actions
unverified. Offline assertions cannot prove that a model chose the expected route or obeyed its authority.

<a id="ctx-limits"></a>
## Delivery and acceptance boundaries

Context is private and released through Git refs. The manually started release workflow reads this package's version,
rejects an existing tag, reuses CI and publishes mapped complete units; see the [release procedure](../../engineering/design/workspace-and-delivery.md#ctx-release) for retry behavior. YAML and mdast Runtime dependencies and the Ajv development dependency come from the workspace catalog. No separate npm product publishing or version-bump tooling is implied.

`vitest.config.ts` recursively collects tests/**/*.test.ts, disables coverage reporting and uses a default 30-second
per-test timeout. `packages/context/host-validation.md` records actual sessions on all six hosts as unexecuted. Schema
checks, Node subprocesses and simulated callbacks cannot establish installation, workflow discovery, model-visible
paths, native delegation or inline roles inside those hosts. The [host checklist](../../../packages/context/host-validation.md) scopes Antigravity evidence to the client tested.
Do not infer App or IDE session results from CLI behavior.

Real acceptance follows the package README and host procedure. Include Migrate discovery, legacy conversion, confirmation.check and no-edit confirmation Update when extending
actual host acceptance. Ordinary Git changes must not require a local driver or revive a Repair dependency. Do not mark any such session passed
because this automated suite is green.

The real GitHub maintenance producer, branch protection and merge-queue integration need separate acceptance.
Offline [retention fixtures](../../../packages/context/tests/runtime/retention-integration.test.ts) exercise the local adapter only.
