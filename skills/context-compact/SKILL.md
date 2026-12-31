---
description: Preview retention or apply it through the authorized single mainline maintenance workflow.
disable-model-invocation: true
name: context-compact
---
# Compact Context confirmations

## Goal

Bound confirmation history while preserving current facts and surviving bytes. Historical matches may be lost. No new knowledge approval.

## Preconditions

Load the Context Operating Skill. **Compact preview** and **Compact** require ready format 1 and readable sources.
Application needs one authorized mainline coordinator. Installation, branches, Update and Prune confer no authority.

## Decision Table

| Condition | Action |
|---|---|
| Preview or no authority | Report plan only |
| Any ID exceeds twenty records | Recommend batching. Authorized coordination may act below threshold |
| Dirty checkout, active Git operation or unmerged paths | Block application |
| Changed sources, permissions or plan | Stop. Follow Recovery for any remaining run. Replan with fresh facts |

## Procedure

1. Call confirmation.retention with empty input and no pagination. Check data.retention beforeCount, afterCount, removedCount, activeIdentityCount, retiredIdentityCount, triggered and planFingerprint. Stop for preview.
2. Freeze mainline commit. Begin deep repository compact without confirmedDocumentIds or authoring. Only Runtime edits. On staged proceed to validate without edits.
3. Stop on dry_run or no_change. At ready_for_review require retention_review and matching planFingerprint.
   Verify deletion only, unchanged surviving bytes and modes, Markdown, sources, baselines and current exact/content facts.
   Protect current evidence first, keep up to ten records per active ID and one real record per retired ID. Never remove an identity directory.
4. Only this mechanical review permits authorized CI approval of the exact pair without a model. Follow Transaction and Recovery.
   Preserve ordinary append-only checks.

## Output

Report plan, retained and removed counts, preservation evidence and actual outcome. Installation does not enable CI.

## Completion criteria

Verify the deletion-only change and the single producer, PR and merge-queue protections in integrations/retention.md.
Local completion grants no push permission or remote freshness claim. Older 0.8 clients can still read and append
format 1 records but cannot execute Compact or recover its active run.
