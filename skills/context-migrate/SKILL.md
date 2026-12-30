---
description: Preview or explicitly convert a legacy Context ledger while preserving the original Markdown.
disable-model-invocation: true
name: context-migrate
---
# Migrate Plugydown Context

## Goal

Convert a legacy root context/meta.json into immutable historical confirmations. After conversion inspect
again. Use a separate Upgrade preview for knowledge reorganization, or Update for normal maintenance.

## Preconditions

Load the Context Operating Skill and select **Migrate preview** or **Migrate**. Require legacy layout.
Coordinate paired clients and CI before adopting the new layout. Resolve any old active run with its compatible
Runtime. Never relabel locks or fabricate deleted sources.

## Decision Table

| Observation | Action |
|---|---|
| Current format 1, ordinary merge or compatible plugin upgrade | Skip migration. Use scoped confirmation checks |
| Both entries, invalid structure, duplicate IDs, unsafe paths or conflicts | Stop. Diagnose the concrete problem |
| Preview or missing trust strategy | Return the import preview and wait for an explicit choice. Do not stage |
| import-trusted | Copy exact old tuples except reviewRequired=true |
| reconfirm | Import none. No current approval is implied |

## Procedure

1. After ordinary inspection send repository.inspect with migration=true and collect every page. Report eligibility,
   counts, decisions and planFingerprint. A content fingerprint mismatch alone may still qualify.
2. Stop after preview unless authorized for conversion. Require a chosen strategy, no active Git operation
   and no unmerged paths. Use Transaction with migrate, deep, repository scope and migrationStrategy. Omit authoring.
   Historical conversion does not require current sources unless listed explicitly in evidencePaths.
3. On migration_staged validate without Recorder edits. Have Investigator verify exact Markdown paths, bytes,
   modes, imported and skipped tuples, preserved baselines and removal of the old entry only in the candidate.
   Follow the shared approval procedure. A dry run ends at validation.

## Output

Report strategy, imported and skipped history, preservation checks and any remaining current-source mismatches.

## Completion criteria

Inspect the switched layout and check confirmations. MIGRATION_ROLLED_BACK means the original legacy tree was
restored and conversion failed. Require separate authorization for subsequent content or source changes.
