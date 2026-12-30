---
description: Preview knowledge improvements or apply a reviewed selection through Deep Update.
disable-model-invocation: true
name: context-upgrade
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
| Knowledge improvement | Check trade-offs and counterexamples. Use Extraction and a read-only Reflector for evidenced cases |
| Partial selection | Bind one batch. Report remaining scope as unchecked unless assessed separately |
| New files, moves, changed declarations, cross-document merges or changed decisions | Separate authorization for Update, promotion or Prune. Refresh the plan afterwards |

## Procedure

1. Follow Upgrade and Quality to compare live evidence and return a scoped plan. Stop unless authorized
   to apply it. Recheck both snapshots before begin. Refresh stale plans and skip unchanged work.
2. For application, freeze the reviewed scope and external evidencePaths under Transaction. Use Deep Update
   with `authoring: {policy: upgrade}`. Omit confirmedDocumentIds. Give one synchronize Recorder
   the Writing guide and selected templates. Preserve all identities, front matter, permissions and addresses.
3. Before validate require zero summary.errors in both candidate checks. Inspect destinations, aliases,
   block targets, callers and unchanged sections. For every old section without a verified automatic match,
   send decisions only to upgrade.preview with documentId, from, to (one or more IDs or #anchors), action
   (keep, move, merge, reference or defer) and reason. Unresolved conflicts block approval.
4. Capture an authorized dry-run diff before cleanup. Stop on dry_run or no_change. On ready_for_review
   repeat both checks and require the exact validated candidateFingerprint. Compare afterHash, evidence and
   diffs with the reviewed plan. Pause on changed intent. Require Investigator review before Main approves
   both fingerprints.

## Output

Report scope, depth, retained identities, changed answers, old addresses, checks, conflicts and skipped work.
Separate structural adoption, source confirmations and semantic review. Report actual writes and remaining gaps.

## Completion criteria

Preview ends without writes. After application recheck old routes, source confirmations and selected questions.
Repeat the check to verify idempotence. Only a full repository assessment can establish repository coverage.
