---
description: Preview knowledge improvements or apply a reviewed selection through Deep Update.
requires:
  skills:
    - context
---

# Upgrade Plugydown Context

## Goal

Improve existing knowledge while preserving public addresses, unique facts and trusted history.

## Preconditions

Load the Context Operating Skill. Default to **Upgrade preview**. Use **Upgrade apply** only for an explicitly
selected, reviewed plan. Require ready format 1, the negotiated preview and spec 2 checks.

## Decision Table

| Input | Action |
|---|---|
| Direct invocation without a reviewed grant, general interest or 先不写入 | Only inspect and plan. Never begin, resume, collect Git evidence, stage, dry-run or write Feedback |
| Structure only | Organize verified answers and routes. Defer unsupported requirements |
| Knowledge improvement | Use Extraction and a read-only Reflector to investigate trade-offs, history, experience and counterexamples |
| Partial selection | Bind one batch. Report remaining scope as unchecked unless assessed separately |
| New files, moves, changed declarations, cross-document merges or changed decisions | Separate authorization for Update, promotion or Prune. Refresh the plan afterwards |

## Procedure

Follow Upgrade and Quality. Preview all selected inputs before proceeding. Stop after the plan unless the
user has authorized that reviewed selection. Follow Transaction for evidence, begin, validation and approval.
For authorized application only, use repository, domains or documents scope and Deep Update with
`authoring: {spec: 2, policy: upgrade}`. Assign one synchronize Recorder and an independent Investigator review.

### Apply the selected plan

- Recompute the scoped plan under Upgrade. Compare original bytes, sources, inbound callers and decisions.
  Recheck both live snapshots before begin. If stale, refresh and show differences before relying on authorization.
  Skip unchanged work. Never reuse old approval.
- Freeze the exact scope and include named external files in evidencePaths. Omit confirmedDocumentIds.
  Preserve all paths, IDs, permissions, front matter, relationships, sources and public addresses.
  Obtain separate authorization for changes to any of them.
- Before validate, follow Candidate comparison in the Upgrade guide. Read all destination
  rows. Unchanged 1:1 anchor-preserved heading moves auto-match; supply `decisions` for every remaining
  edited, split, merged or dropped old section. Each row has documentId, from (old sectionId),
  to (one or more candidate #names or temporary IDs), action (keep, move, merge, reference or defer) and reason.
  Check block targets, prior aliases and unchanged sections too. Keep mappings in review material only.
- Require zero summary.errors in both completed candidate checks, complete mappings, no deferred critical decision and verified target meaning.
  Extract any authorized dry-run diff before cleanup. On the formal run compare afterHash, scope, evidence and
  actual diffs with the reviewed plan. Show material differences and pause on expanded scope or changed intent.
- Stop on dry_run or no_change. On ready_for_review repeat both checks. Send decisions only to upgrade.preview. Require
  the exact validated candidateFingerprint and Investigator review before Main approves both fingerprints.
  Mechanical success alone cannot establish semantic approval.

## Output

Report scope, depth, retained identities, changed answers, old addresses, checks, conflicts and skipped work.
Separate structural adoption, source confirmations and semantic review. Report actual writes and remaining gaps.

## Completion criteria

Preview ends without writes. After application recheck old routes, source confirmations and selected questions.
Repeat the check to verify idempotence. Only a full repository assessment can establish repository coverage.
