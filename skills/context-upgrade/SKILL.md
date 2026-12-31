---
description: Preview knowledge improvements or apply a reviewed selection through Deep Update.
disable-model-invocation: true
name: context-upgrade
---
# Upgrade Plugydown Context

## Goal

Improve existing knowledge while preserving public addresses, unique facts and trusted history.

## Preconditions

Load the Context Operating Skill. Default to **Upgrade preview**. **Upgrade apply** needs a reviewed plan and explicit scoped grant.
Require ready format 1, preview and Spec 2 capabilities.

## Decision Table

| Input | Action |
|---|---|
| Direct invocation without reviewed grant, general interest or 先不写入 | Plan only. No transaction, new Git evidence or Feedback writes |
| Structure | Organize verified answers and routes. Defer unsupported requirements |
| Knowledge | Check trade-offs and counterexamples. Use Extraction and read-only Reflector for evidenced cases |
| Partial batch | Report other scope as unchecked unless assessed |
| New files, moves, changed declarations or decisions, cross-document merges | Seek separate Update, promotion or Prune authority. Replan afterwards |

## Procedure

1. Plan per Upgrade and Quality. Stop for preview. Refresh both live snapshots for the selected batch. Skip unchanged work.
2. Under Transaction bind externalPaths in evidencePaths. Begin Deep Update with authoring.policy=upgrade, no confirmedDocumentIds.
   Assign one synchronize Recorder with Writing and selected templates. Preserve identities, paths, original headers, permissions and addresses.
3. Follow Upgrade candidate comparison. Trace every old section, alias, block and caller. Supply decisions for all sections without verified automatic matches.
   Resolve conflicts and require summary.errors=0 on both queries before validate.
4. Capture any dry-run diff, then validate. End on dry_run or no_change. At ready_for_review repeat both checks.
   Require zero errors and the validated candidateFingerprint on both. Compare afterHash, evidence and diff to plan.
   Stop on changed intent. Investigator reviews before Main approves both fingerprints.

## Output

Report scope, depth, retained identities, changed answers, old addresses, checks, conflicts and skipped work.
Separate structural adoption, source confirmations and semantic review. Report actual writes and remaining gaps.

## Completion criteria

Preview writes nothing. After commit replay routes, confirmations and selected tasks. Replan to check for outstanding work.
Only a complete repository assessment establishes repository coverage.
