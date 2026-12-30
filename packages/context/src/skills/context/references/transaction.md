# Shared write protocol

## Preconditions

Require explicit authorization for the command, scope and any dry run. Use the selected command's preflight
and review rules. Handle an active run via [Recovery](recovery.md) before starting another. Keep one transaction
in the target business root. Only Runtime writes live Context, lock, run state, metadata and immutable records.
No command includes permission to stage Git changes, commit to Git, publish or change CI.

## Git evidence

Require a real Git HEAD even for Init. If the checkout has no commit, stop at the read-only plan.
Do not invent a revision or create a commit. A repository without reusable cases can still have a valid HEAD.

The host collects raw files into a new, exclusively owned `.scratch/evidence/<lowercase-kebab-id>/` leaf.
Runtime never runs Git. Check for a merge, rebase, cherry-pick, revert or bisect. Record the actual state.

| File | Required contents |
|---|---|
| head.txt | Output of `git rev-parse HEAD` with its final LF |
| status.bin | Raw `git status --porcelain=v2 --branch -z --untracked-files=all` bytes |
| mid-operation.json | Exactly `{"active":false}` or for example `{"active":true,"kind":"rebase"}` with the actual operation |
| diff.bin | Optional raw `git diff --name-status -z <base> <head>` with full fixed IDs |
| comparison.json | Required exactly when diff.bin is present. Supply kind two-tree, base and head. The head must match head.txt |

Resolve merge-base explicitly if needed. Never line-split, trim or rewrite NUL data. Recheck HEAD and operation
state before use. Discard only your own unused evidence and recollect if they moved. No comparison limits history
coverage to supplied working-tree and index facts. Confirmation matching works independently of Git history.

## Procedure

1. Perform the command-specific evidence review. Send capability `transaction` with top-level action `begin`.
   Include command, mode (light or deep), dryRun, scope, gitEvidencePath and evidencePaths. The last array is
   required and may be empty. Apply the policy in [Quality](knowledge-quality.md) to Init, Update, Upgrade apply
   and Prune, including dry runs. Never attach authoring to Migrate or Compact. Reuse the frozen policy during
   recovery. Freeze extra evidence now. Only code.paths drive future source matching. Scope, evidence and mode
   are fixed at begin.
2. Verify the returned runId and candidatePath. For semantic edits assign exactly one Recorder via
   [Roles](roles.md). Restrict edits to authorized Markdown inside that complete candidate. Never edit .meta.
   For Migrate and Compact leave the candidate to Runtime. Preserve all historical records in ordinary workflows.
3. Review the diff and any plan-specific checks before `validate` with runId. For a dry run capture the preview
   before this call. Validation checks the whole candidate and applicable evidence. no_change and dry_run are
   terminal and cleaned. A real run after a dry run requires new evidence, validation and approval.
4. For ready_for_review follow nextAction and the command. Review every changed or newly confirmed input and
   its actual sources. Include explicitly confirmed unchanged Documents. Only the command-specific historical
   conversion or retention checks apply to those special branches. Investigator reviews Init, Deep Update,
   Feedback promotion, Prune and Migrate. Main may review Light Update directly while it remains certain.
   Recorder cannot review its own work. Resolve missing evidence and conflicts before approval.
5. Main checks unchanged scope, evidence, review findings and any material differences from the plan.
   Only then send `commit` with runId and approval containing approved=true, the exact candidateFingerprint and
   sourceEvidenceFingerprint from validation, and a nonempty review summary. Any change to candidate or evidence
   invalidates prior approval. Revalidate and review again or restart when the snapshot is stale.
6. Verify the resulting fingerprint and state with fresh inspection and command-specific checks. Report command,
   mode, scope, outcome, edited and confirmed IDs, fingerprints, review evidence, unresolved items and recovery.

## Stop conditions

For incomplete, stale, failed or interrupted runs consult [Recovery](recovery.md). Never force a switch, edit a
manifest, reuse stale approval or replace conflicting copies. A passing mechanical check cannot prove a semantic
review. Runtime cleans its own terminal artifacts. At a safe terminal point clean only this workflow's Investigation. Remove promoted
Feedback only after a successful formal commit. Never remove a collection, unrelated leaf or historical confirmation.

## Example

An authorized ordinary Deep Update can confirm a reviewed accurate Document without editing it. Supply a real
evidence leaf and the reviewed ID. Omit confirmedDocumentIds in an architecture upgrade.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"transaction","action":"begin","input":{
  "command":"update","mode":"deep","dryRun":false,"authoring":{"policy":"maintain"},"scope":{"kind":"documents","ids":["domain.guide"]},
  "gitEvidencePath":".scratch/evidence/context-update","evidencePaths":[],"confirmedDocumentIds":["domain.guide"]
}}
```
