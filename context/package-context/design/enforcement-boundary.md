---
schema: plugydown.context.document/v1
id: package-context.enforcement-boundary
description: The explicit division between rules the Runtime mechanically enforces and rules that exist only as prose convention, and the shipped prose and tests that must keep that line visible.
kind: decision
domain: package-context
relations:
  requires:
    - package-context
  related:
    - package-context.scope-authorization
    - package-context.delta-and-light
  supersedes:
    - authority-workflow.enforcement-boundary
code:
  paths:
    - packages/context/src/commands/update.md
    - packages/context/README.md
    - packages/context/public/schemas/runtime.schema.json
    - packages/context/tests/runtime/fixture.ts
    - packages/context/src/runtime/transaction.ts
    - packages/context/src/runtime/confirmation.ts
    - packages/context/src/runtime/migration.ts
    - packages/context/src/commands/migrate.md
    - packages/context/src/skills/context/SKILL.md
    - packages/context/src/skills/context/references/roles.md
    - packages/context/src/skills/context/references/transaction.md
    - packages/context/src/commands/compact.md
    - packages/context/tests/delivery/prompts.test.ts
---

<a id="ctx-authority"></a>
# Enforcement boundary

Runtime safety and host workflow authority are separate. Read the enforced checks together with the prose obligations;
neither a source fingerprint nor a successful request proves that a semantic review actually happened.

<a id="ctx-enforced"></a>
## Mechanically enforced

The Runtime will refuse, or fail, if any of these is violated:

- fixed protocol name and shared format, capability name, action name, and every request field shape, including rejection of unknown fields
- request size (1 MiB) and strict UTF-8 decoding
- Document front-matter grammar, the closed field set, size limits, and non-empty body
- canonical two-level placement, filename shape, `domain` matching its directory, and the `<domain-id>.` id prefix
- Domain completeness: every Domain has a valid `domain.md`; the tree has at least one Domain
- global Document id uniqueness
- relation validity: no self-reference, no dangling `requires`/`related`, no `requires` cycle
- metadata entry shape and canonical confirmation payload/path/key identity; missing current confirmation is not structural damage
- symlink refusal, path safety, forbidden source segments, glob language, and every resource ceiling
- Git evidence directory shape and strict byte-level parsing
- transaction ordering: `begin` → `validate` → `commit`, with phase preconditions
- single-writer exclusion via atomic `mkdir`
- **approval bound to both fingerprints**, with a fresh comparison of both inputs before switching directories
- scope authorization over Documents, including `CANDIDATE_SCOPE_VIOLATION`
- prune source-coverage preservation (`PRUNE_COVERAGE_LOST`)
- post-commit re-verification of the committed tree against the approved fingerprint
- Init, Prune, Migrate and Compact require Deep. Init requires absent Context and repository scope. Prune requires ready sources
- Compact requires a clean repository snapshot and a frozen retention plan with verified survival facts
- Migrate qualification, repository scope, explicit strategy, exact Markdown preservation and retained baselines
- immutable record ownership and revalidation of new records against complete candidate source evidence
- complete items and cursor integrity on budgeted reads, with an explicit chunk protocol for normalized bodies

[Upgrade preview](capabilities.md#ctx-preview) reports link and mapping errors. The caller must check its summary
and all pages. General transaction validation does not implicitly run this optional check.

<a id="ctx-host-duties"></a>
## Convention only

Nothing in the Runtime checks any of these:

- **Which actor did what.** The Runtime is role-blind. Investigator/Recorder/Reflector do not exist in the request
  grammar. Scope authorizes Documents, not identities.
- **That a review happened, or that the reviewer was not the author.** The Runtime proves only that committed bytes equal
  approved bytes.
- **That exactly one Recorder edited the candidate.** Any number of writers, or none, produces the same result.
- **That an explicitly confirmed Document was actually reviewed.** `confirmedDocumentIds` is the caller's statement. The Runtime
  proves only that each id names a Document inside the authorized scope, and it never infers the list.
- **Light versus Deep for Update.** Runtime parses and freezes mode but does not decide semantic review depth. Delta
  provides scoped facts; the host chooses Light or Deep. The other commands have separate Deep requirements.
- **The reading ladder.** L0 → L1 → L2 → L3 is prescribed by `SKILL.md`; nothing stops a caller opening at depth 3.
- **`.scratch/investigations/` in its entirety.** Zero Runtime representation: no constant, no validation, no cleanup.
- **Investigation identity-hash derivation.** Prose only. (The Feedback equivalent *is* enforced.)
- **The compact state block, the final report contents, and the no-timestamps rule.**
- **Feedback promotion authorization** — that the user authorized those specific Feedback ids in this Update.
- **Prune semantic accountability** — that every removed fact has a named survival location. Only mechanical source
  coverage is checked.

The [Skill](../../../packages/context/src/skills/context/SKILL.md) resolves state and authority before loading the
selected workflow. In a read-only task, report an active run without resuming it. Resume may finish a switch.
Preview cannot start even a dry run. An explicitly authorized dry run creates temporary state and stops at validate.
The [route tests](../../../packages/context/tests/delivery/prompts.test.ts) check these declarations.
They cannot establish whether an individual model followed them.

<a id="ctx-checks"></a>
## Where the shipped prose and tests hold the line

Cross-check the shipped workflow against the following sources.

1. The [Update command](../../../packages/context/src/commands/update.md) assigns semantic mode and actual review to the host. The confirmedDocumentIds field permits new records
   without an edit, but listing an ID does not prove anyone read its sources.
2. The [Roles guide](../../../packages/context/src/skills/context/references/roles.md) specifies scratch identity hashes. Invocation and recovery prose must
   preserve that ownership boundary rather than describing temporary files as shared product state.
3. Four published Schemas describe Document, metadata/legacy ledger, confirmation and Runtime wire contracts. The
   strict Ajv checks in [the fixture](../../../packages/context/tests/runtime/fixture.ts) validate produced responses, accepted requests and committed current
   metadata/front matter/confirmation shapes. Tests in confirmation.test.ts and migration.test.ts exercise canonical
   identities and legacy conversion. The check is only as wide as the shapes exercised by tests.
4. A successful confirmation.check is a successful computation, not a CI verdict. The repository selects its explicit
   policy; malformed sources or records cannot be hidden by accepting status alone.

<a id="ctx-rationale"></a>
## Why the split is acceptable

Recording this is not an argument that the prose half should be mechanized. The actors here are language models reading
Markdown, and role identity and actual review are established by the host workflow. Runtime instead validates complete
candidates, binds committed content to explicit approval and preserves evidence for its supported recovery paths.
Failures without a trusted copy and unexecuted host sessions remain explicit limits; no blanket guarantee can replace
those outcomes.

The failure mode to guard against is not the split itself but describing the split inaccurately — telling a reader that
Light mode is gated when it is advisory, or that a review is required when it is requested. That converts a known,
manageable limitation into an unknown one.

<a id="ctx-update-mode"></a>
## Update mode

Choose [Light or Deep](delta-and-light.md#ctx-review-depth) from task intent and cross-domain uncertainty.
During an upgrade, Main must reject unresolved mappings, missing evidence and changed scope before approving.
Only the dedicated [Compact workflow](meta-ledger.md#ctx-retention) permits mechanical retention approval
without a semantic author. It cannot approve new knowledge.
