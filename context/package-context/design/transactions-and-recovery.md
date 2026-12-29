---
schema: plugydown.context.document/v1
id: package-context.transactions-and-recovery
description: Write transaction lifecycle, opt-in Spec 2 authoring and in-place upgrade guards, immutable confirmations, Git evidence, crash recovery precedence and .scratch collections; omit and writes corrupt state, lose coverage or mishandle recovery.
kind: architecture
domain: package-context
relations:
  requires:
    - package-context
    - package-context.knowledge-and-safety
  supersedes:
    - package-context.transaction-lifecycle
    - package-context.outcomes-and-recovery
    - package-context.scope-authorization
    - package-context.git-evidence
    - package-context.meta-ledger
    - package-context.delta-and-light
    - package-context.migration-and-confirmation
    - package-context.scratch-lifecycle
code:
  paths:
    - packages/context/src/runtime/transaction.ts
    - packages/context/src/runtime/in-place.ts
    - packages/context/src/runtime/upgrade.ts
    - packages/context/src/runtime/confirmation.ts
    - packages/context/src/runtime/retention.ts
    - packages/context/src/runtime/migration.ts
    - packages/context/src/runtime/delta.ts
    - packages/context/src/commands/update.md
    - packages/context/src/commands/upgrade.md
    - packages/context/src/commands/prune.md
    - packages/context/src/commands/migrate.md
    - packages/context/src/commands/compact.md
    - packages/context/src/skills/context/references/transaction.md
    - packages/context/src/skills/context/references/recovery.md
---

<a id="ctx-transactions"></a>
# Transactions, confirmations and recovery

Only [transaction.ts](../../../packages/context/src/runtime/transaction.ts) mutates live `context/`, lock, run state,
`.meta/manifest.json`, and `.meta/confirmations/`. Writes stage one complete candidate, validate, require
dual-fingerprint approval, and switch atomically via backup rename.

<a id="ctx-lifecycle"></a>
## Transaction lifecycle, commands and approval

`transaction` exposes `begin` → `validate` → `commit` plus `resume` across 7 phases (`staged`, `validated`,
`committing`, `committed`, `restored`, `recovery_required`, `failed`). Single-writer exclusion uses atomic `mkdir` on
`.scratch/locks/context-write/` + atomic `owner.json` (`plugydown.context.lock`, `format: 1`, `runId`). Locks **never
expire by time or PID**: valid rival → `active_run`; corrupt/orphan → `manual_recovery`.

`begin` freezes command, `mode`, `dryRun`, `scope`, `gitEvidencePath`, `evidencePaths`, optional
`confirmedDocumentIds` / `migrationStrategy` / `authoring`, and live/Git/declared-evidence snapshots, staging an empty
dir (`init`) or full copy of `context/`:

| Command | Preconditions | Metadata & baseline effect |
|---|---|---|
| `init` | Deep, `repository`, `live.formalState === "absent"` | Writes `.meta/manifest.json` with `convergence` (`init`); no `repository` baseline |
| `update` | Light/Deep (host choice; Runtime freezes `mode`), `ready` | Appends confirmations for new/edited/confirmed docs; never advances baselines |
| `prune` | Deep, `ready` + `live.sourceState === "ready"` | Enforces `PRUNE_COVERAGE_LOST` (no live source path lost); updates `convergence` (`prune`) |
| `migrate` | Deep, `repository`, legacy `meta.json` (only `META_DOCUMENT_FINGERPRINT_MISMATCH` tolerated), `import-trusted` (skips `reviewRequired: true`) or `reconfirm` (skips all), no Git mid-op/unmerged paths, **omits `authoring`** | Preserves Markdown bytes/paths/modes and both baselines; current sources optional |
| `compact` | Deep, `repository`, ready sources, clean Git checkout, **omits `authoring` and `confirmedDocumentIds`** | Freezes `CompactBasis` (`removedKeys`, source & mode hashes) at `begin`; keeps ≤ `10`/active ID (preserving exact/content-known facts & distinct content versions) and `1`/retired ID (`RETENTION_TRIGGER = 20` advisory); `nextAction: "retention_review"` |

`validate` checks structure, sources, scope, prune coverage, opt-in `authoring`, and managed metadata ownership
(`writeDerivedMetadata` checks `assertManagedCandidate`, registers `derivedConfirmationKeys` and
`derivedMetadataFingerprints` in the run manifest *before* writing, and with `recoverDerivedTemps` cleans only this
run's `.tmp`/obsolete files while preserving historical bytes/modes). `dry_run` (`validated`)
and `no_change` are terminal and cleaned. `commit` requires `approval.approved === true` bound to **both**
`candidateFingerprint` and `sourceEvidenceFingerprint`, re-checks lock/snapshots/candidate/sources, switches via
`backup/context`, re-verifies live tree + confirmation store, then cleans up.

<a id="ctx-authoring-and-scope"></a>
## Scope authorization, authoring policies and in-place upgrades

Scope is role-blind (`authorizedDocumentIds` over live ∪ candidate): `repository` (all), `documents` (verbatim IDs),
`domains` (live **or** candidate domain), `paths` (exact declarations either side ∪ expanded live/candidate files ∪
Git-changed paths matching either side, keeping deleted files authorizable). Out-of-scope edits/moves/deletes fail
`CANDIDATE_SCOPE_VIOLATION` (`sameDocument` checks path + canonical front-matter/body hashes).

Opt-in `authoring: { spec: 2, policy }` (`authoringFields`, identical on `begin`/`resume`):

- `init` (`init` + `deep` + `repository`, no `confirmedDocumentIds`): zero Spec 2 hard errors across whole candidate.
- `maintain` (`update` light/deep, or `prune` deep without `confirmedDocumentIds`): whole-candidate multiset
  non-regression — live errors deduct 1-for-1 by `(documentId, code, anchor, targetKey)` so old gaps never mask new breaks.
- `upgrade` (`update` + `deep` + non-`paths` scope, no `confirmedDocumentIds`): selected docs and selected Domain task
  routes have zero errors; `in-place.ts` (`assertInPlace(..., preserve = true)`) enforces exact Document set, IDs,
  paths, POSIX modes, raw front-matter prefix bytes (incl. BOM/EOL), unselected bytes (`PREVIEW_STRUCTURE_CHANGED` /
  `PREVIEW_SCOPE_CHANGED`), and preserved public heading/block anchors (`PUBLIC_ADDRESS_CHANGED`).
- **Forbidden on `migrate` and `compact`** (`REQUEST_FIELD_INVALID`). Omitting `authoring` preserves legacy ungated writes.
- `authoringIssues` runs **3 times**: before `.meta/` derivation, after reloading derived candidate, and in
  `validatedFacts` (`commit`, `resumeValidated`, `recoverCommitting`).

[upgrade.ts](../../../packages/context/src/runtime/upgrade.ts) (`upgrade.preview`) runs read-only inventory or candidate
comparison (with `runId`, requires active Update lock, `staged|validated`, exact scope, `externalPaths` ≤ 128 bound in
`evidencePaths`, no `confirmedDocumentIds`). Auto-matches byte-identical sections (`keep`, `"identical"`) and unchanged
1:1 anchor-preserved heading moves (`anchorPreservedTarget`: same heading/block anchors, title, and body after heading →
`move`/`keep`, `"anchor-preserved"`). Explicit `decisions` (`keep | move | merge | reference | defer`) are required for edited, split, merged, dropped, or
unchanged unanchored moved sections (and shifted preambles), since `anchorPreservedTarget` requires an anchored heading
(`old.level && old.anchors.length`) (`MAPPING_REQUIRED`, `CONFLICT_DEFERRED`, `PUBLIC_ADDRESS_CHANGED`).

<a id="ctx-confirmations-and-git"></a>
## Immutable confirmations, Git evidence and Delta

Format 1 uses `context/.meta/manifest.json` (`format: 1`, optional inert baselines) and immutable 4-field records at
`context/.meta/confirmations/<docId>/<key>.json` (`confirmation.ts`): `documentId`, `frontMatterFingerprint`,
`bodyFingerprint`, `sourceFingerprint`, `key = sha256(compactJson({ format: 1, record }))`, canonical `stableJson`
(≤ `4 KiB`). No mutable ledger, `reviewRequired`, or Repair exists. Parallel branch keys coexist across ordinary Git
merge/rebase; a third prose/source tuple never inherits parent approval; never splice hashes across records.

- **Confirmations & CI:** `confirmedDocumentIds` on `update` is `begin`-only, non-empty (`[]` → `REQUEST_FIELD_INVALID`),
  live in-scope (checked before lock), forbidden under `policy: "upgrade"`. Ordinary writes preserve all historical
  records (incl. retired docs); only `compact` evicts. `confirmation.check` double-samples (`CHECK_SNAPSHOT_CHANGED`)
  and reports `matched`, `unmatched` (`documentContentKnown` separates source-only drift), `unavailable`, `unchecked`.
  CI: `exact_basis` (all `matched`) vs `content_guard` (allows source-only drift when `documentContentKnown: true`).
- **Git evidence & Delta:** Runtime never runs `git`. Host writes an exclusive `.scratch/evidence/<kebab-id>/` leaf:
  `head.txt` (lowercase SHA-1/256 + LF), `status.bin` (raw NUL `git status --porcelain=v2 --branch -z --untracked-files=all`;
  collapsed dirs fail `GIT_STATUS_UNTRACKED_COLLAPSED`; `branch.oid === head.txt`), `mid-operation.json`
  (`{"active":false}` or `{"active":true,"kind":"merge|rebase|cherry-pick|revert|bisect"}`), and optional paired
  `diff.bin` (`git diff --name-status -z`) + `comparison.json` (`{kind:"two-tree",base,head}`). Read-only calls never
  collect Git evidence or stage candidates. `delta.ts` splits `confirmationMismatches`, `changedPaths`,
  `sourceAffected`, `requiredContext` (reading-only `requires` closure), and `outOfScopeAffected` (`historyCoverage:
  "not_provided"` without `diff.bin`).

<a id="ctx-recovery"></a>
## Outcomes, crash recovery and post-validation precedence

`cleanupTerminalArtifacts` removes evidence leaf + lock + run dir on `committed`, `candidate_completed`, `abandoned`,
`no_change`, `validated` (`dry_run`), `backup_restored` (`status: "failed"`, `MIGRATION_ROLLED_BACK` on Migrate),
`snapshot_stale`, and post-manifest `mechanical_failure` (a `RuntimeFault` during `createLock` cleans both lock and
`gitEvidencePath`, whereas post-lock pre-manifest failure releases only the lock).
**Preserved:** `staged`, `migration_staged`, `ready_for_review`, `candidate_edit_required` (fix in place),
`candidate_stale` (revalidate + re-review), `approval_mismatch` (re-approve pair), `active_run`, `manual_recovery`,
`no_trusted_copy`.

Crash-safety order: (1) `restore_backup` intent persists (`phase: "committing"`) **before** destructive renames;
(2) `manualRecovery` never overwrites pending `restore_backup`; (3) `restoreBackup` is idempotent. `recoverCommitting`
evaluates `(live, candidate, backup)` `TreeFact`s (+ `compact` modes): restore intent → `restoreBackup`; `live ===
candidate` → `candidate_completed`; `live === snapshot`, intact candidate, absent backup → re-prove & retry; `live`
absent/invalid & `backup === snapshot` → `restoreBackup`; conflicting valid copies → `manual_recovery`; none valid →
`no_trusted_copy`. Never delete locks or overwrite `manual_recovery`/`no_trusted_copy`. `disposition: "abandon"` works
only on `staged`/`validated` (`TRANSACTION_ABANDON_INVALID`) and refuses if backup exists (`manual_recovery`). Preserve
frozen `authoring` on `resume`; manifest tampering fails `TRANSACTION_MANIFEST_INVALID`.

**Exact 5-way post-validation precedence** (`assertPreSwitchSnapshotFresh` → `transactionSourceFacts` → `authoringIssues`):

| Post-validation change | Failing check & fault | `resumeValidated` | `commit` / `recoverCommitting` |
|---|---|---|---|
| Frozen `evidencePaths` | `DECLARED_EVIDENCE_CONFLICT` | `snapshot_stale` + cleanup | `snapshot_stale` + cleanup |
| Candidate `code.paths` (outside `evidencePaths`) | `transactionSourceFacts` (`CANDIDATE_SOURCE_INVALID` / drift) | `candidate_stale` (no diag) | `candidate_stale` (no diag) |
| `policy: "upgrade"` in-place break | `assertInPlace` (`PREVIEW_*` / `PUBLIC_ADDRESS_CHANGED`) | `candidate_stale` (no diag) | `candidate_stale` (no diag) |
| Linked local file outside both, active `authoring` | `authoringIssues` → `CANDIDATE_INVALID` | `candidate_edit_required` (with diag) | `candidate_stale` (no diag) |
| Live-broken match (`maintain` / unselected `upgrade`) or omitted `authoring` | 1-for-1 live deduction or ordinary links unchecked | Unblocked | Unblocked |

<a id="ctx-scratch"></a>
## Business-repository `.scratch/` lifecycle

Strictly 5 product collections under `<repo>/.scratch/`: `evidence/<id>/`, `feedback/<slug>-<8hex>.md`,
`investigations/<slug>-<8hex>.md`, `runs/<uuid>/`, `locks/context-write/` (lowercase plural, kebab-case lock, **no
timestamps**). Never write notices, dismissal state, or inline plans into `.scratch/`; Plugydown `.scratch/acceptance/`
survives as an unknown sibling.

**Identity hashes ≠ file hashes:** Feedback 8-hex hashes NFKC-normalized `(Context, Observed behavior, Outcome or
correction, Reuse boundary)` excluding `Evidence` (`feedback.match` enforces `FEEDBACK_IDENTITY_INVALID`);
Investigation hashes Brief `(Goal, Questions, Scope)` (host-only; Runtime ignores `investigations/`). Runtime deletes
only single-segment non-symlink owned leaves (`removeOwnedLeaf`); host removes finished Investigations and Feedback
only after formal promotion or explicit discard. Never delete `.scratch/`, collection roots, unknown siblings,
unpromoted Feedback, or `manual_recovery`/`no_trusted_copy`/transport-failure artifacts.

Tests: [transaction.test.ts](../../../packages/context/tests/runtime/transaction.test.ts),
[confirmation.test.ts](../../../packages/context/tests/runtime/confirmation.test.ts),
[migration.test.ts](../../../packages/context/tests/runtime/migration.test.ts),
[retention.test.ts](../../../packages/context/tests/runtime/retention.test.ts),
[upgrade.test.ts](../../../packages/context/tests/runtime/upgrade.test.ts),
[knowledge-spec.test.ts](../../../packages/context/tests/runtime/knowledge-spec.test.ts).
