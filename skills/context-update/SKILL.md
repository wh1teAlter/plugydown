---
description: Synchronize authorized Context knowledge and promote selected feedback.
disable-model-invocation: true
name: context-update
---
# Update Plugydown Context

## Goal

Keep durable facts and their task routes accurate. Preserve unrelated Documents, historical confirmations
and both baselines.

## Preconditions

Load the Context Operating Skill. **Update** requires ready Context. Preserve existing structure. Reorganizing old sections needs separate Upgrade review.

## Decision Table

| Request or finding | Decision |
|---|---|
| Read or proposal | Read, Audit or Upgrade preview. No transaction |
| Unclear selection | Obtain the missing scope |
| Small non-structural change, complete mapping, no cross-domain uncertainty | Light. Main may review while certain |
| Large, cross-domain, uncertain or structural maintenance such as adding documents | Deep with Investigator. Never silently switch to Upgrade |
| Missing source | Report gaps. Correct only authorized declarations. Never invent files or hashes |
| Feedback promotion | Explicit IDs, Reflector evidence and Investigator review |

## Procedure

1. Follow Audit, Quality and Transaction. Run scoped confirmation.check and inspect gaps. Optional delta.compute uses fresh evidence.
   requiredContext expands reading only. Report outside impact.
2. Assess each Document as accurate, needs edit or not verified. Apply Quality's task replay before confirming or editing. Classify affected claims.
   Retire verified restatements in place. Route document, public address or code coverage retirement to authorized Prune.
   Only fully reviewed, accurate authorized IDs go in confirmedDocumentIds at begin. Omit when empty.
3. Begin update with policy maintain. For confirmations alone skip Writing and Recorder.
   For edits assign one synchronize Recorder with Writing. For Feedback use promote under Roles and Extraction. Keep unpromoted or failed items.
4. Replay affected tasks on the candidate and validate. At ready_for_review check all new records and confirmation-only IDs. Follow Transaction for approval, commit and verification.

## Output

Report changed, confirmation-only, skipped and unverified IDs separately, with source fixes, callers, conflicts, evidence and actual outcome.

## Completion criteria

Recheck graph, selected confirmations and affected links. Never clear a mismatch merely by recomputing
a hash or interpret a successful check as universal confirmation.
