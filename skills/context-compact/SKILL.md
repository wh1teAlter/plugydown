---
description: Preview retention or apply it through the authorized single mainline maintenance workflow.
disable-model-invocation: true
name: context-compact
---
# Compact Context confirmations

## Goal

Bound confirmation history while preserving current match facts and surviving bytes. Historical branch matches
may be lost. This operation cannot approve new knowledge.

## Preconditions

Load the Context Operating Skill and select **Compact preview** or **Compact**. Require ready format 1 and
complete readable sources. Only one explicitly authorized mainline coordinator may apply retention.
A branch name, installation, ordinary Update or Prune grants no coordination authority.

## Decision Table

| Condition | Action |
|---|---|
| Preview or no maintenance authority | Read the plan only. Never begin or delete |
| Identity above twenty records | Recommend batching. An explicit coordinated run can also operate below that trigger |
| Dirty checkout, active Git operation or unmerged paths | Block application |
| Changed frozen sources, permissions or plan | Stop. Safely abandon where permitted and start with fresh mainline facts |

## Procedure

1. Call confirmation.retention with empty input and no budget or cursor. Check beforeCount, afterCount,
   removedCount, activeIdentityCount, retiredIdentityCount, triggered and planFingerprint. Report the plan.
   Stop here for preview.
2. Freeze the mainline commit in the host. Use Transaction with compact, deep, repository scope and no
   confirmedDocumentIds. Omit authoring. Runtime alone selects and removes records. No Recorder edits.
3. Validate and require retention_review on a changed candidate. Check that no new confirmations appear,
   surviving bytes and modes, Markdown, source declarations, baselines and current exact/content facts remain
   unchanged. Keep up to ten records per active identity, protecting current evidence first, and one real record
   per retired identity. Never remove the entire identity directory.
4. Only this mechanical review allows an authorized repository CI policy to approve the exact fingerprint pair
   without a model. Follow the shared commit and recovery protocol. Preserve ordinary append-only checks.

## Output

Report plan, retained and removed counts, preservation evidence and actual outcome. Installation does not enable CI.

## Completion criteria

Verify the deletion-only change and the single producer, PR and merge-queue protections in integrations/retention.md.
Local completion grants no push permission or remote freshness claim. Older 0.8 clients can still read and append
format 1 records but cannot execute Compact or recover its active run.
