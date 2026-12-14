---
schema: plugydown.context.document/v1
id: package-context.transaction-lifecycle
description: The four transaction actions, seven phases, the type-enforced manifest, the directory lock and its classification, candidate staging, and the two-rename atomic switch.
kind: architecture
domain: package-context
relations:
  requires:
    - package-context
  related:
    - package-context.determinism
  supersedes:
    - write-plane.transaction-lifecycle
code:
  paths:
    - packages/context/src/runtime/transaction.ts
    - packages/context/src/runtime/confirmation.ts
    - packages/context/src/runtime/migration.ts
    - packages/context/tests/runtime/transaction.test.ts
    - packages/context/tests/runtime/migration.test.ts
    - packages/context/src/skills/context/references/transaction.md
    - packages/context/src/skills/context/references/recovery.md
    - packages/context/src/commands/update.md
    - packages/context/tests/runtime/retention.test.ts
---

<a id="ctx-transaction"></a>
# Transaction lifecycle

All formal writes use one transaction mechanism in [transaction.ts](../../../packages/context/src/runtime/transaction.ts) with a complete candidate, atomic directory lock, fixed
scope/evidence, validation, fingerprint-bound approval, directory switch and recovery. No secondary migration
or confirmation state manager exists.

<a id="ctx-phases"></a>
## Four actions and seven phases

| Action | Input | Purpose |
|---|---|---|
| begin | command, mode, dryRun, scope, gitEvidencePath, evidencePaths; optional confirmedDocumentIds, command-required migrationStrategy | freeze inputs, acquire lock, stage complete candidate |
| validate | runId | validate candidate, derive machine records and return approval fingerprints |
| commit | runId and approval | re-prove inputs and switch the directory |
| resume | runId and optional disposition | continue or safely abandon the existing run |

```text
staged -> validated -> committing -> committed
                           -> restored | recovery_required | failed
```

The persistent manifest is a discriminated union on phase. It uses kind: plugydown.context.transaction and the shared
format: 1, not an independently versioned protocol. Only validated phases carry the candidate/source fingerprint pair;
approved/recovery phases carry the corresponding approval and allowed recovery facts. Parsing rejects inconsistent
combinations. The begin action fixes the authorization fields for all later actions.

<a id="ctx-begin"></a>
## Lock, staging and snapshots

The worktree-local `.scratch/locks/context-write/` directory is acquired by atomic mkdir. Its owner contains only kind:
plugydown.context.lock, format and Runtime-generated runId. Missing, valid, corrupt and orphaned owners are distinguished;
there is no PID or time-based expiry. Foreign or damaged ownership must not be removed to start another write.

Init starts an empty candidate and requires absent Context. Other commands copy the complete formal tree. New-layout
Update requires valid structure and records, but allows source degradation or unmatched confirmations at begin. Prune
requires readable existing sources. Init, Prune, Migrate and Compact require Deep.
Init, Migrate and Compact require repository scope. Migrate reads only
eligible legacy structure and requires an explicit trust strategy.

The begin action freezes the formal tree fingerprint, host Git evidence fingerprint/revision and explicit declared-evidence
fingerprint. Before consequential steps, changed formal bytes, supplied Git bytes or declared evidence produce
FORMAL_CONTEXT_CONFLICT, GIT_EVIDENCE_CONFLICT or DECLARED_EVIDENCE_CONFLICT, resulting in snapshot_stale and safe cleanup.
Runtime rechecks the supplied evidence, not live Git commands; collection freshness is the host's responsibility.

For a structural Update, first obtain a [fresh plan](../manual/capability-invocation.md#ctx-upgrade).
[Transaction](../../../packages/context/src/skills/context/references/transaction.md) owns the shared write sequence.
After begin a single Recorder can edit the named candidate. Bind additional evidence through evidencePaths.
That protects this transaction only. Future confirmation matching uses each Document's declared code.paths.

<a id="ctx-validate"></a>
## Validate and derived-file ownership

Normal validation parses candidate Markdown without requiring derived metadata to be current, reads all candidate source
declarations plus explicit evidence, checks Document scope, and enforces Prune source coverage. It then derives:

- the manifest entry: Update preserves it; Init/Prune change convergence only;
- immutable records for authorized new/content-changed Documents and explicitly confirmedDocumentIds;
- a sourceEvidenceFingerprint over the complete candidate declarations and explicit evidence.

A path-only move does not create a record. Deleting a Document does not delete its history. Scope alone does not confirm
an unchanged sibling. Source errors keep the candidate editable; no partial or fabricated source tuple is written.

Runtime persists cumulative derivedConfirmationKeys and derivedMetadataFingerprints in a staged manifest before writing
machine files. assertManagedCandidate protects existing confirmation bytes/modes and rejects unowned candidate changes.
Revalidation removes only obsolete records generated by this run. recoverDerivedTemps removes only registered candidate
temporary leaves after interruption; unknown or unsafe temporary files are refused. These are temporary ownership facts,
not a persistent business review queue.

After deriving files, validation reloads the full candidate, validates the record store, re-samples sources, rechecks
scope/expected records and compares the final metadata/tree snapshot. Changed sources or candidate bytes require further
validation. A ready candidate returns both fingerprints and a bounded confirmation summary, then requires semantic review.
Every revalidation discards old approval and recovery facts.

An identical candidate is terminal no_change. A dry run terminates at validate, returns dry_run and cleans its run; it
cannot later become a real commit. Neither terminal shortcut writes the formal tree.

For an in-place upgrade, compare [old and candidate sections](scope-authorization.md#ctx-upgrade) before
validate and again on the reviewed candidate. Require the same candidateFingerprint as validate.
Do not reuse review after any change.

<a id="ctx-migrate"></a>
## Migration branch

Migrate derives the selected historical conversion plan from the original legacy tree. import-trusted copies exact old
three-hash tuples except unfinished reviews; reconfirm imports none. It preserves all Markdown paths/bytes/modes and both
baselines. It binds explicit evidencePaths but does not require current deleted source files to copy historical evidence.
The old root meta.json is removed and new `.meta` files are created only in the candidate. Final structural/store checks
and approval use the same transaction machinery. This conversion does not claim a new semantic review of current sources.

<a id="ctx-compact"></a>
## How does a retention transaction differ?

Use a dedicated Deep repository transaction in a clean checkout under the single mainline coordinator.
Require complete sources, no Git operation or unmerged paths, and no confirmedDocumentIds.
At begin Runtime freezes the [retention plan](meta-ledger.md#ctx-retention), source evidence and permissions.
No Recorder edits the candidate. Runtime removes only selected records and validates the remaining store.

A changed candidate returns ready_for_review with retention_review. Review surviving bytes and modes, preserved
match facts and unchanged Markdown and baselines. Authorized CI can perform this mechanical review and approve
the pair without approving prose. If the frozen basis changes, restart from a fresh checkout under the same
coordination policy. [Compact tests](../../../packages/context/tests/runtime/retention.test.ts) cover these guards.

<a id="ctx-commit"></a>
## Commit and recovery

The commit action requires validated phase and checks lock ownership before candidate/source reads. It recomputes the
candidate, current source evidence, expected metadata and immutable record ownership; stale input refuses the old
approval. Approval must contain approved: true, the exact candidateFingerprint and sourceEvidenceFingerprint, and a
nonempty summary. The lock is checked again before recording committing.

The switch renames live Context to the run's backup (except Init), then candidate to live. Runtime verifies
the live tree equals the approved fingerprint and validates current structure/store, writes committed and cleans owned
artifacts. It does not claim that sources remained unchanged after the completed switch. The two-rename interruption
window is handled by recovery rather than described as a filesystem-wide atomic exchange.

Recovery compares live/candidate/backup tree facts and persisted intent. It may complete the candidate, restore the
original, preserve conflicts for manual recovery or report no trusted copy. Restore intent is persisted before its
rename and cannot be overwritten by an unrelated recovery branch. See [the recovery decision tree](outcomes-and-recovery.md#ctx-crash).

Tree fingerprints bind paths and bytes, not general permissions. Migration and record ownership have separate mode checks;
see [permission checks](determinism.md#ctx-ambient). Same-process concurrent begin tests and worktree fixtures do not establish adversarial
multiprocess or network-filesystem guarantees.
