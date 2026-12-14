---
description: Update authorized Context knowledge or preview and apply an in-place architecture upgrade.
disable-model-invocation: true
name: context-update
---
# Update Plugydown Context

## Goal

Keep durable facts and their task routes accurate. Preserve unrelated Documents, historical confirmations
and both baselines.

## Preconditions

Load the Context Operating Skill. Select **Update**, **Upgrade preview** or **Upgrade apply** by intent.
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

1. For authorized work follow Audit and Transaction. Check scoped confirmation.check and optionally delta.compute
   with fresh Git evidence. Use requiredContext for reading. Out-of-scope impact never expands authorization.
2. Classify each relevant Document as accurate, needs edit or not verified. Only actually reviewed accurate
   IDs may enter confirmedDocumentIds at begin for ordinary Update. Omit the field when empty.
3. Begin update in the chosen mode. One Recorder in synchronize mode edits only the affected candidate
   Markdown, routes and citations under Writing. A listed ID may still need editing. For authorized Feedback
   use promote mode and follow Roles. Keep failed or unpromoted Feedback.
4. Apply the additional upgrade checks below when selected. Validate the full candidate. Review each new record,
   including confirmation-only IDs, and follow Transaction through fresh approval, commit and verification.

## Upgrade apply

- Recompute the scoped plan under Upgrade. Compare original bytes, sources, inbound callers and decisions.
  Recheck snapshotFingerprint before begin. If stale, refresh and show differences before relying on authorization.
  Skip unchanged work. Never reuse old approval.
- Freeze the exact scope and include named external files in evidencePaths. Omit confirmedDocumentIds.
  Preserve all paths, IDs, permissions, front matter, relationships, sources and public addresses.
  Obtain separate authorization for changes to any of them.
- Before validate, send the same upgrade.preview input with snapshotFingerprint and runId. Read all destination
  rows. Repeat with decisions for every changed old section. Each row has documentId, from (old sectionId),
  to (one or more candidate #names or temporary IDs), action (keep, move, merge, reference or defer) and reason.
  Check block targets, prior aliases and unchanged sections too. Keep mappings in review material only.
- Require zero summary.errors, complete mappings, no deferred critical decision and verified target meaning.
  Extract any authorized dry-run diff before cleanup. On the formal run compare afterHash, scope, evidence and
  actual diffs with the reviewed plan. Show material differences and pause on expanded scope or changed intent.
- After formal validation repeat the comparison with the same decisions. Require the exact validated
  candidateFingerprint before Main approves both fingerprints. Runtime does not impose this optional workflow
  on general Update. Mechanical success alone cannot establish semantic approval.

## Output

Separate changed, confirmed without editing, skipped and unverified IDs. Report source corrections, affected
callers, remaining conflicts, evidence and actual outcome. Keep the preview-only result distinct from application.

## Completion criteria

Recheck graph, selected confirmations and affected links. For upgrades repeat the scoped preview for remaining
issues, verify old addresses and history, and report outstanding work. Never clear a mismatch merely by recomputing
a hash or interpret a successful check as universal confirmation.
