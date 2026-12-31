---
description: Preview a full Context rebuild. Replace an existing tree only after explicit approval of the reviewed plan.
disable-model-invocation: true
name: context-reinit
---
# Rebuild Plugydown Context

## Goal

Plan from current engineering evidence, then check the draft against the original for lost knowledge. Keep the original live until the approved switch.

## Preconditions

Load the Context Operating Skill. **Reinit preview** is read-only and the default. **Reinit** requires a reviewed plan and an explicit whole-repository replacement grant.
Use one compatible installation and negotiate Spec 2. Never infer consent from a format change, a request to update, or a retired command.

## Decision Table

| Finding | Action |
|---|---|
| Absent | Use Init with its own authority |
| Active run, mixed layouts, damage or unrelated files | Stop. Preserve all copies and report the conflict |
| Current format 1 | Preserve immutable confirmations, including retired IDs, and the repository baseline. Reset convergence to the new Init baseline |
| Recognized legacy meta.json | No ledger import or baseline carryover. If exact preservation is required, stop and use a compatible earlier release |
| Unresolved callers, unique facts or recovery risks | Stop before approval. Do not edit callers, sources or CI |

## Procedure

1. After ordinary inspection, page `repository.inspect` with `{"reinit":true}` alone. Keep one `data.reinit.planFingerprint` and account for every item.
   Check Git state, old paths, public anchors, known callers, Reflections and CI constraints. State unchecked callers and any uncommitted work.
   Do not collect new Git evidence, stage, resume, archive or write Feedback in preview.
2. Have Investigator cover the nine Planning questions using current code, tests, configuration and verified history. Keep old prose out of the initial design.
   Classify claims under Quality before naming owners, the global guide, acceptance tasks and replacement risks. Stop at the plan unless explicitly authorized.
3. Recheck the preview. Replan on change. Require a recoverable original, including untracked work and permissions. If needed obtain authority for a verified external backup.
   Resolve active Git operations and unmerged paths first. Never move or delete live Context to simulate absence.
4. Follow Transaction. Begin `command: "reinit"` in deep repository scope, `authoring: {"policy":"init"}`, and pass the reviewed planFingerprint as `reinitFingerprint`.
   Bind supporting sources and checked external files in evidencePaths. No confirmedDocumentIds. Give one bootstrap Recorder Writing, templates and the fresh plan.
5. After drafting, apply Quality's task replay to both planned and original tasks. Trace old decisions, stop conditions, bindings and callers to their destinations.
   Preserve safeguards with no replacement. Block approval on conflicting evidence or unexplained omissions.
   Verify enforcement before retiring guidance. Propose fixable gaps separately. Keep evidence-backed judgment calls and unresolved safety limits.
   Use read-only Reflector with Extraction for supported cases. Only Recorder corrects the candidate.
6. Check the repository candidate with `knowledge.inspect` and runId. Inspect the full diff before validate.
   Stop on dry_run or no_change. At ready_for_review repeat the check against candidateFingerprint.
   Investigator reviews every document, current sources, records and omissions. Main approves the latest fingerprint pair only after resolving conflicts.

## Output

Report the reviewed scope, proposed and actual changes, displaced IDs and links, retained lessons, proposed fixes, evidence, backup and unverified boundaries.

## Completion criteria

After commit verify the live fingerprint, graph, full Spec 2 check, confirmations, links and representative tasks. Report recovery separately.
The transaction backup is temporary. Never rely on it as a permanent archive.
