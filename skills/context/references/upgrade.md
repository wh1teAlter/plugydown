# Preview and review a knowledge upgrade

## Trigger and authority

For ready format 1 follow the Upgrade command. Preview stops at the plan. No staging, new Git evidence or confirmation writes.
Never edit external files, host rules, Skills or business code.
Stop on legacy layout. Reinit requires its own preview and explicit authority.

## Inputs

Require [Runtime](runtime.md) upgradePreview 1 and [Quality](knowledge-quality.md) capabilities.
Use repository, domains or documents. externalPaths permits up to 128 exact, user-named repository-relative Markdown paths for evidence only.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"upgrade.preview","input":{"scope":{"kind":"domains","ids":["view"]},"externalPaths":["AGENTS.md"]}}
```

## Procedure

1. Read all pages of live `knowledge.inspect` (check) and `upgrade.preview` over the same scope. Match contextFingerprint and retain each capability's snapshotFingerprint.
   Keep scope, externalPaths, IDs, paths, beforeHash, evidence, Domain routes, public anchors, links, requires, related and callers.
   Caller coverage is limited to Context and named files. Retired Context paths require repository scope. supersedes cannot redirect links.
2. Locate via outlines and references. Review whole affected originals, sources, rationale, exceptions and negative tests. Resolve critical gaps.
   Use a read-only Investigator for unclear facts. Separate drift from structural gaps. Live changed=0 compares the tree with itself.
3. Classify each document as keep, restructure, extract, defer or separate grant. Preserve working short answers, trade-offs and executable evidence.
   Use [Writing](writing.md) for detailed rewrites and [Extraction](experience-extraction.md) for supported lessons. Preserve rules without checks and suggest follow-up.
4. Trace every substantive old section including the preamble to its proposed destinations. Preserve unresolved material.
   Defer conflicts between public names and new roles. Keep the mapping in review only.

## Candidate comparison

Apply only through an authorized Deep Update. Refresh both live snapshots before begin. For a smaller batch regenerate both in that scope.
Recheck IDs, callers and evidence against the reviewed subset. Stop for changed intent or impact.

| Candidate query | input, same frozen scope and runId | contextFingerprint |
|---|---|---|
| upgrade.preview | scope, runId, original preview snapshotFingerprint, same externalPaths, decisions as needed | live |
| knowledge.inspect | mode check, scope, runId, optional pinned spec | candidate |

Keep cursor and budget at top level. Send decisions only to upgrade.preview. Group all destinations by documentId and from (old section ID).
Set `to` to one or more section IDs or #anchors in the same document. Include `action` (keep, move, merge, reference or defer) and `reason`.
Defer blocks approval.
Compare `candidateFingerprint` across queries. Validation may add records. Only on ready_for_review can both fresh results be compared with validate.

## Decision Table

| Finding | Action |
|---|---|
| Ambiguity, critical conflict, missing evidence or nonzero candidate summary.errors | Block approval and name the affected task |
| Identity, path, front matter, public address, source or relation change, deletion, cross-document merge or outside edit | Preserve originals. List required grants and callers separately |
| Readability suggestion only | Assess usefulness |
| Scope, snapshot or source drift | Refresh the plan and disclose material changes. Never reuse approval |

## Output

Summarize scope, changes, risks and pending decisions. Group unchanged work. Show full trace or JSON on request only.
Live check errors inform planning. Preserve links outside ctx-tasks and add direct routes within it.
List needed Domain owners without widening a grant. See [examples](examples.md) for mapping and interruption.
