# Recover the existing operation

## Preconditions

Inspect before continuing. A read-only request stops at diagnosis. Resume can complete a switch or restore a
backup, so verify authority, the run identity, command, scope and compatible installation before acting.
Never relabel old locks or transaction formats. A missing role, a stale session summary or a branch name
cannot grant authority. No lock expires by time or PID.

Resume with the original compatible Runtime. A run reported as update may be an Upgrade application.
Recover the reviewed plan and frozen policy from the authorized handoff before editing or approving.
Never add a policy to a legacy run, downgrade an upgrade to ordinary maintenance or use a new begin to resume.
If the original grant or review context is missing, report the gap and preserve the run.

## Decision Table

| Observation | Required action |
|---|---|
| Transport failure | Stop and report. Preserve any established or uncertain run. If none was established, remove only your unused evidence or Investigation leaf |
| active_run or activeRun | Reuse the existing runId with transaction action resume under the original authorization. Follow its returned phase |
| staged | Continue only authorized candidate editing. Compact permits no edits. Recheck scope and evidence |
| migration_staged | Validate the historical conversion without edits |
| candidate_edit_required | Correct only permitted inputs and validate. Never edit managed files or a Compact candidate |
| candidate_stale | Validate and review again. For a changed Compact basis follow the restart rule below |
| approval_mismatch | Review and approve the current pair only |
| ready_for_review | Load the original workflow and [Transaction](transaction.md). Require semantic_review or the specific retention_review |
| snapshot_stale | Old run cleaned. Refresh plan, authority and Git evidence before restarting |
| no_change, abandoned or validated with dry_run | Terminal. No formal change. A cleaned run cannot resume |
| committed or candidate_completed | Verify live fingerprint, structure and applicable confirmation results before reporting completion |
| backup_restored | Report the failed write and restored original. Migrate remains legacy |
| mechanical_failure | Inspect diagnostics and repository state before any new request |
| Corrupt ownership, manualRecoveryRequired, manual_recovery or no_trusted_copy | Stop new writes. Preserve every copy, evidence, Investigation, run and lock for human recovery |

## Boundaries

Resume with the original runId. Add disposition=abandon only with explicit authority, before switching,
for a staged or validated run with a fresh live snapshot and no backup. Never delete
`.scratch/locks/context-write/` or `.scratch/runs/<runId>/` yourself. Preserve unknown siblings and all collection roots.

A changed Compact basis can leave the lock held on candidate_edit_required or candidate_stale.
Never edit that candidate or start a competing run. If safe abandonment is authorized, confirm
abandoned and inspect again before replanning. Otherwise preserve the run and report the blocker.

On a continuable run keep its evidence and review material. At a safe terminal outcome Runtime removes its owned
run, lock and evidence leaf. The host removes only its own finished Investigation and successfully promoted or
explicitly discarded Feedback.

## Output

Report observed phase, outcome, preserved state, nextAction and the exact unresolved decision. To reverse a
previously successful write, compare saved originals or version history with the current tree. Preserve concurrent
changes and historical confirmations and apply a separately authorized, reviewed reverse diff in a new transaction.
