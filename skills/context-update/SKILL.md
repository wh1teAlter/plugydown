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

Load the Context Operating Skill. Use **Update** for normal maintenance. Route specification upgrades to Upgrade.
Require ready Context. Follow the Skill's state rules first. A format 1 installation needs no layout migration.

## Decision Table

| Request or finding | Decision |
|---|---|
| Explanation, audit or preview only | Use Read, Audit or Upgrade preview. Return findings and stop before transaction.begin |
| Unclear change or unspecified selection in a previous plan | Show the relevant scope and obtain the missing decision |
| Ordinary small, understood change with complete mapping and no cross-domain uncertainty | Light Update. Main can review unless uncertainty appears |
| Large, cross-domain, uncertain or structural change | Deep Update with Investigator review |
| Accurate after complete source review | Ordinary Update may confirm an authorized existing ID without editing |
| Missing source or broken evidence | Report the gap. Correct only authorized declarations in ordinary Update. Never invent files or hashes |
| Feedback promotion | Require explicit IDs, Reflector evidence and Investigator review |

## Procedure

1. For authorized work follow Audit, Quality and Transaction. Inspect existing gaps in scope. Check scoped confirmation.check and optionally delta.compute
   with fresh Git evidence. Use requiredContext for reading. Out-of-scope impact never expands authorization.
2. Classify each relevant Document as accurate, needs edit or not verified. Only actually reviewed accurate
   IDs may enter confirmedDocumentIds at begin for ordinary Update. Omit the field when empty.
3. Begin update with policy maintain in the chosen mode. For confirmation alone skip Writing and Recorder.
   If prose must change, load Writing and assign one synchronize Recorder only the authorized candidate Markdown,
   routes and citations. For authorized Feedback use promote mode and follow Roles and Extraction. Keep failed or unpromoted Feedback.
4. Validate the full candidate. Review each new record,
   including confirmation-only IDs, and follow Transaction through fresh approval, commit and verification.

Use the separate Upgrade workflow to reorganize old sections. Never silently convert Update to Upgrade.

## Output

Separate changed, confirmed without editing, skipped and unverified IDs. Report source corrections, affected
callers, remaining conflicts, evidence and actual outcome. Keep the preview-only result distinct from application.

## Completion criteria

Recheck graph, selected confirmations and affected links. Never clear a mismatch merely by recomputing
a hash or interpret a successful check as universal confirmation.
