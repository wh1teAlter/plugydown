# Review knowledge and evidence

## Scope

For a read-only audit, answer the question, list inspected Documents and give evidence, conflicts and gaps.
Never write files, collect a new Git evidence leaf or confirm an input. Check relevant sources and tests directly.
Cover only the requested repository, domains, Documents or source paths.

| Scope | Example |
|---|---|
| Entire repository | `{"kind":"repository"}` |
| Domains | `{"kind":"domains","ids":["lib"]}` |
| Documents | `{"kind":"documents","ids":["lib.guide"]}` |
| Source paths | `{"kind":"paths","paths":["src/file.ts"]}` |

Use unique nonempty IDs. Source patterns follow the restricted grammar in schemas/document.schema.json.
A scope selects evidence. It never proves that every selected Document was reviewed.

## Decision Table

| Question | Operation | Interpretation |
|---|---|---|
| Are structure, records and declared sources valid? | `graph.validate` with empty input and no pagination | Structural success alone permits no semantic claim |
| Which inputs changed? | `confirmation.check` with scope and explain=true | Inspect every required page on one snapshot |
| Which domains or sources are affected? | `delta.compute` with scope and an existing gitEvidencePath | Separate confirmationMismatches, changedPaths, sourceAffected and outOfScopeAffected. requiredContext is reading context only |
| Is content duplicated, fragmented, concentrated or orphaned? | `growth.measure` with empty input | Treat results as leads. Trace unique decisions and counterexamples before recommending Prune |
| How far has this repository adopted the writing specification? | Follow [Quality](knowledge-quality.md) under Status | Report structural gaps separately from source confirmations |
| Are public addresses safe? | Use the Upgrade preview route and [Upgrade](upgrade.md) for a requested link or structural audit | Check every relevant page and the actual meaning of each destination |

With no Git comparison, historyCoverage=not_provided. Report the limits of the supplied evidence.
For Prune preview, show each suspected overlap, unique facts, proposed surviving destination, source coverage
and unresolved risks. Stop before staging. Age, length or similarity never establishes redundancy.

## Confirmation facts and CI

The format entry is `context/.meta/manifest.json`. Each record under `.meta/confirmations/<document-id>/<key>.json`
binds documentId, frontMatterFingerprint, bodyFingerprint and sourceFingerprint together with the format in its key.
After a rebase or merge, resolve actual conflicts and check complete tuples. Never combine hashes across records
or treat conflict resolution as review. Ordinary Git retains the records without a driver, hook or repair step.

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
