# Review knowledge and evidence

## Scope

For read-only audits inspect requested evidence, source and tests. Report inspected Documents, conflicts and gaps.
Stay in scope. Read-only work forbids file writes, new Git evidence and confirmations.

| Scope | Example |
|---|---|
| Entire repository | `{"kind":"repository"}` |
| Domains | `{"kind":"domains","ids":["lib"]}` |
| Documents | `{"kind":"documents","ids":["lib.guide"]}` |
| Source paths | `{"kind":"paths","paths":["src/file.ts"]}` |

Use unique nonempty IDs and schemas/document.schema.json source patterns. Selection alone proves no review.

## Decision Table

| Question | Operation | Interpretation |
|---|---|---|
| Structure, records, sources | `graph.validate`, empty input, no pagination | Structural validity only |
| Changed inputs | `confirmation.check` with scope and explain=true | Read all required pages on one snapshot |
| Impact | `delta.compute` with scope and existing gitEvidencePath | Separate confirmationMismatches, changedPaths, sourceAffected and outOfScopeAffected. requiredContext expands reading only |
| Growth | `growth.measure`, empty input | Page all leads. Check unique decisions and counterexamples |
| Adoption | Status via [Quality](knowledge-quality.md) | Report structure separately from confirmations |
| Public addresses | [Upgrade](upgrade.md) preview | Check relevant pages and destination meaning |

Without a Git comparison report historyCoverage=not_provided and evidence limits.

## Claim inventory

For content audits and Prune preview apply [Quality](knowledge-quality.md) to every in-scope claim, including unique text.
Report inline, one row per claim. Include location, class, evidence (file and symbol or check), action and blocker.
Group by retire, keep pending enforcement, link to owner, or preserve. Apply task replay to proposed cuts. Identify unexamined scope and unexecuted checks.

For Prune preview page `knowledge.inspect` (check) and growth.measure. Treat `AUTHORING_REVIEW_*`, size and similarity as leads only.
Trace callers, exceptions, before bytes and resolved sources. Separate paths still needed by survivors from proposed releases with code destinations.
Stop before staging. A proposed fix grants no authority to edit code or delete prose.

## Confirmation facts and CI

Each record under `context/.meta/confirmations/<document-id>/<key>.json` contains documentId, frontMatterFingerprint, bodyFingerprint and sourceFingerprint.
Its key also binds the format from `context/.meta/manifest.json`. After a merge or rebase resolve conflicts and check whole tuples.
Never splice hashes or treat resolution as review. No Git driver, hook or repair required.

| State | Meaning and action |
|---|---|
| matched | currentKey equals matchedKey. Inputs are unchanged. Verify semantics separately |
| unmatched | Inspect NO_CONFIRMATION, SOURCE_BASIS_CHANGED or DOCUMENT_CONTENT_UNKNOWN. Check current sources before recommending Update |
| unavailable | SOURCE_UNAVAILABLE. Report the unsafe, missing or unreadable source. Never fabricate a current key |
| unchecked | Outside the sample. Do not assume coverage |

For CI verify format, success after all pages, repository scope, requestFingerprint, stable snapshotFingerprint,
structureState, recordStore state and coverage, sourceState and counts. Summary covers all pages.
Require checked = matched + unmatched + unavailable = documents and unchecked = 0.
Reject invalid structure, bad records and unavailable sources. Follow the existing explicit policy.
`exact_basis` requires all matched. `content_guard` may additionally accept and report source-only drift
when documentContentKnown is true. Never silently choose or weaken a policy.
