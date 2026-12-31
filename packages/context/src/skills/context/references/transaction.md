# Shared write protocol

## Preconditions

Require explicit authority for command, scope and any dry run. Follow command preflight. Resolve active runs via [Recovery](recovery.md).
One transaction per business root. Only Runtime manages live Context, locks, runs, metadata and records. No Git writes, publication or CI changes.

## Git evidence

Require a real Git HEAD even for Init. Otherwise stop at a read-only plan. Never invent or create a commit.
The host collects raw files in a new exclusive `.scratch/evidence/<lowercase-kebab-id>/` leaf. Runtime never runs Git.
Check merge, rebase, cherry-pick, revert and bisect state.

| File | Required contents |
|---|---|
| head.txt | Output of `git rev-parse HEAD` with its final LF |
| status.bin | Raw `git status --porcelain=v2 --branch -z --untracked-files=all` bytes |
| mid-operation.json | Exactly `{"active":false}` or for example `{"active":true,"kind":"rebase"}` with the actual operation |
| diff.bin | Optional raw `git diff --name-status -z <base> <head>` with full fixed IDs |
| comparison.json | Required exactly when diff.bin is present. Supply kind two-tree, base and head. The head must match head.txt |

If needed, resolve merge-base explicitly. Keep NUL data byte-exact. Recheck HEAD and operation before use.
If changed, replace only your unused evidence. Without comparison, history covers only index and working tree. Confirmations are independent of history.

## Procedure

1. After evidence review send capability `transaction` with top-level action `begin`. Freeze command, mode (light/deep), dryRun, scope,
   gitEvidencePath and evidencePaths (required, may be empty). Apply [Quality](knowledge-quality.md) policy even for dry runs.
   Only Compact omits authoring. Prune automatically binds codeRetirements files to this run. Only code.paths affect future source matching.
2. Check runId and candidatePath. For semantic edits assign exactly one Recorder via [Roles](roles.md). Restrict edits to authorized Markdown in that candidate.
   Never edit .meta. Only Runtime edits Compact candidates. Preserve format 1 history.
3. Review the diff and run command checks before `validate` with runId. Capture any dry-run diff before this call.
   Validation checks the entire candidate and evidence. Stop on no_change or dry_run. Both clean the run.
   Applying after a dry run needs new evidence, validation, review and approval.
4. On ready_for_review follow nextAction and the command. Compact uses retention_review.
   Otherwise review every changed or confirmed Document and current sources, including unchanged confirmed IDs. Verify task replay on the validated version.
   Investigator reviews Init, Reinit, Deep Update (including Upgrade apply), promotion and Prune. Main may review Light Update directly while impact is certain.
   Never let Recorder review its work.
5. Resolve conflicts and missing evidence. Main verifies scope, evidence, findings and plan changes. Only then send `commit` with runId and approval containing
   `approved=true`, a nonempty `summary` and the latest validated `candidateFingerprint` and `sourceEvidenceFingerprint`.
   Any change or revalidation voids approval. Revalidate changed candidates and review the fresh pair. Restart stale snapshots under Recovery.
6. Reinspect and verify live fingerprint, state and command checks. Report command, mode, scope, outcome, edited and confirmed IDs,
   fingerprints, evidence, gaps and recovery.

## Stop conditions

For incomplete, stale, failed or interrupted runs follow [Recovery](recovery.md). Never force a switch, edit a manifest,
reuse approval or replace conflicting copies. Mechanical success cannot certify meaning. Runtime cleans its own terminal artifacts.
At safe completion clean only your finished Investigation and successfully promoted Feedback. Preserve collection roots and unrelated leaves.

## Example

An authorized ordinary Deep Update can confirm a reviewed accurate Document without editing it. Supply a real
evidence leaf and the reviewed ID. Omit confirmedDocumentIds for Upgrade apply.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"transaction","action":"begin","input":{
  "command":"update","mode":"deep","dryRun":false,"authoring":{"policy":"maintain"},"scope":{"kind":"documents","ids":["domain.guide"]},
  "gitEvidencePath":".scratch/evidence/context-update","evidencePaths":[],"confirmedDocumentIds":["domain.guide"]
}}
```
