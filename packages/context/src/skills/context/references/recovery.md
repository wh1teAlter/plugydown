# Recover the existing operation

## Preconditions

Inspect first. Read-only work ends at diagnosis. Resume may switch trees or restore a backup.
Verify original authority, runId, command, scope and compatible Runtime. No lock expires by time or PID.
Never relabel a lock or run. Branch names, summaries and missing roles grant no authority.

Unknown commands require the original compatible Runtime. Reinit requires the original rebuild grant and plan. An update run can be Upgrade apply. Recover the reviewed plan and frozen policy before editing or approving.
Never add or weaken a policy or substitute begin for resume. Preserve the run if grant or review context is missing.

## Decision Table

| Observation | Required action |
|---|---|
| Transport failure | Preserve established or uncertain runs. Only if none was established remove your unused evidence or Investigation |
| active_run or activeRun | Only with original authority, resume the original runId. Follow the observed phase |
| staged | Recheck scope and evidence. Only authorized Recorder edits. Compact validates without edits |
| candidate_edit_required | Correct only allowed inputs and validate. Never edit managed files or Compact candidates |
| candidate_stale | Validate and review again. See Compact exception below |
| approval_mismatch | Review the current pair under the original command before new approval |
| ready_for_review | Reload the workflow and [Transaction](transaction.md). Require semantic_review or Compact retention_review |
| snapshot_stale | Run cleaned. Refresh authority, evidence and plan |
| no_change, abandoned or validated with dry_run | Terminal without formal change. No resume |
| committed or candidate_completed | Check live fingerprint, structure and applicable confirmations |
| backup_restored | Report failed write and restored original. Verify the original layout |
| mechanical_failure | Inspect diagnostics and state before retry |
| Corrupt ownership, manualRecoveryRequired, manual_recovery or no_trusted_copy | Stop writes. Preserve all copies, evidence, Investigation, run and lock for human recovery |

## Boundaries

Use `resume` with the original runId. Set `disposition=abandon` only with explicit authority before switching,
in staged or validated phase, with a fresh live snapshot and no backup.
Never delete `.scratch/locks/context-write/`, `.scratch/runs/<runId>/`, unknown siblings or collection roots.

Compact basis drift can keep the lock on candidate_edit_required or candidate_stale. Never edit that candidate or start a competing run.
Confirm abandoned and reinspect before replanning. Without safe authorized abandonment preserve the run and report the blocker.

Keep evidence and review material for continuable runs. At safe terminal outcomes Runtime cleans its run, lock and evidence.
The host removes only finished Investigations and successfully promoted or explicitly discarded Feedback it owns.

## Output

Report observed phase, outcome, preserved state, nextAction and the exact unresolved decision. To reverse a
previously successful write, compare saved originals or version history with the current tree. Preserve concurrent
changes and historical confirmations and apply a separately authorized, reviewed reverse diff in a new transaction.
