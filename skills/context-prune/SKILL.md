---
description: Merge duplicate knowledge or retire claims replaced by verified code.
disable-model-invocation: true
name: context-prune
---
# Prune Plugydown Context

## Goal

Consolidate verified duplication without losing decisions, exceptions, evidence or required reading paths.

## Preconditions

Load the Context Operating Skill. **Prune preview** is read-only. **Prune** needs explicit scope, ready Context, complete sources and Deep review. Keep retention separate.

## Decision Table

| Observation | Action |
|---|---|
| Preview or similarity alone | Follow Audit. Stop before staging |
| Missing evidence, destination or owner | Preserve originals. Report gaps |
| Unique facts remain | Retain them and their source coverage in authorized survivors |
| Rule needs automation | Keep it. Main or a developer implements and verifies under separate engineering authority, then reassesses fresh sources |
| Code fully replaces prose | Review the actual implementation and results under Quality. Release only paths leaving all Document coverage |

## Procedure

1. Require graph.validate success. Page growth.measure, knowledge.inspect and scoped confirmation.check. Have Investigator follow Audit's claim inventory.
   Review Reflections, callers and task routes. Keep each surviving claim's real `code.paths`. Never pad unrelated bindings.
2. For releases only, probe repository.inspect with `{"capabilityVersion":3}` alone. Require codeRetirements 1 and unchanged state and fingerprint.
   Stop on missing support. At begin give `codeRetirements` entries with original documentId, exact releasedPaths and replacementPaths.
   Set basis to restatement for direct facts or enforced with exact verificationPaths for tested safeguards.
   Include every former owner. `evidencePaths` alone never excuses `PRUNE_COVERAGE_LOST`. For an unused or incomplete plan, replan before a fresh begin.
3. Begin Deep Prune with policy maintain. Assign one converge Recorder with Writing. Never hide growth, promote Feedback or evict confirmations.
4. Run task replay before validate under Transaction. At ready_for_review Investigator checks the diff, destinations, tests and remaining exceptions before Main approves and commits.
   Only the convergence baseline advances.

## Output

Report owners, code destinations, checks, metrics before and after, released paths no longer tracked, pending work and risks.

## Completion criteria

Check graph, links and retained coverage. Unexplained loss blocks approval. Unrelated mismatches remain visible.
