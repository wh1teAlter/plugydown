---
schema: plugydown.context.document/v1
id: package-context.capabilities
description: "Current read projections, immutable confirmation checks, explicit legacy migration preview, bounded retrieval and non-mutating growth/feedback analysis."
kind: architecture
domain: package-context
relations:
  requires:
    - package-context.meta-ledger
    - package-context
  supersedes:
    - read-plane.capabilities
code:
  paths:
    - packages/context/src/runtime/delta.ts
    - packages/context/src/runtime/graph.ts
    - packages/context/src/runtime/queries.ts
    - packages/context/src/runtime/confirmation.ts
    - packages/context/src/runtime/migration.ts
    - packages/context/src/runtime/markdown.ts
    - packages/context/src/runtime/sections.ts
    - packages/context/src/runtime/upgrade.ts
    - packages/context/tests/runtime/sections.test.ts
    - packages/context/tests/runtime/queries.test.ts
    - packages/context/src/skills/context/references/reading.md
    - packages/context/src/skills/context/references/audit.md
    - packages/context/src/skills/context/references/upgrade.md
---

<a id="ctx-projections"></a>
# Read capabilities

Use [the wire contract](wire-contract.md#ctx-capabilities) to choose a read. Start with inspection, then route
through Domain metadata and the chosen domain.md. Resolve Document metadata and required prerequisites before
opening a [section](#ctx-read-sections) or [whole body](#ctx-frontier). The host follows this order.
Only the transaction plane mutates files. Read-only plans create no locks, confirmations or recovery state.

<a id="ctx-inspect"></a>
## `repository.inspect`

Inspection discovers the current layout and reports context state (`absent`, `legacy`, `ready`, `invalid`), sourceState,
the available Context fingerprint, metadata state/layout, counts and an active-run hint. A successful call may still
report invalid knowledge with diagnostics. Bad records or unsafe resources can also produce a failed response; callers
must inspect both product status and the returned facts.

Default inspection is formal-only. Optional selectedDocumentIds runs real source/confirmation checks and returns
per-Document confirmation items; unknown IDs fail rather than being silently dropped. This is not a persisted freshness
field. A current layout also reports its validated confirmationCount, including historical records.

Alternatively, migration: true previews the unique legacy entry, reporting eligible, strategy, documentCount,
importCount, planFingerprint and paged import/skip items. Preview uses import-trusted; the write command must explicitly
choose a strategy. Migration preview and selectedDocumentIds cannot be combined. Structural eligibility does not establish
Git state, lock ownership or semantic correctness of current content.

For a ready tree, a separate [capability probe](../manual/capability-invocation.md#ctx-negotiate) selects the
supported views. It leaves default replies unchanged. Check active runs and diagnostics before planning an edit.

<a id="ctx-confirmations"></a>
## `confirmation.check`

Input has optional scope (default repository) and explain (default false). Current Markdown, canonical record storage
and actual selected sources determine each item: matched, unmatched or unavailable. Complete source facts are required
for a currentKey. Only an exact record yields matchedKey. The documentContentKnown flag means a historical record has
the same front matter and body, not that the current sources were confirmed.

With explain enabled, reasons use NO_CONFIRMATION, SOURCE_BASIS_CHANGED, DOCUMENT_CONTENT_UNKNOWN or SOURCE_UNAVAILABLE.
No mutable review flag is written. Without explain, reasons are empty but the state and content-known fact remain.

The response reports scope kind/requestFingerprint, structureState, recordStore state/coverage, sourceState,
snapshotFingerprint, summary and paged items. Summary covers the whole snapshot, not the page: documents is the repository
Document count, checked is the selected count, matched+unmatched+unavailable=checked, and checked+unchecked=documents.
An empty path selection is successful with no items and unchecked sources. Record integrity is currently checked across
the repository even when source matching is local; coverage does not imply all sources were read.

The implementation reads Context and selected source evidence twice and rejects changes. Path selection also rechecks
its source expansion. Cursors bind the request and snapshot. A success with unavailable or unmatched entries is not a
passing CI gate; the consumer must apply its explicit policy after reading the complete result.

[The matching implementation](../../../packages/context/src/runtime/confirmation.ts) evaluates complete tuples.
[Retention](meta-ledger.md#ctx-retention) computes a separate bounded plan and never confirms new content.

<a id="ctx-frontier"></a>
## `frontier.query` — the depth projection

`depth` is required. Depths 2 and 3 require at least one selector; depth 1 does not. `requiresClosure` is rejected
outright at depth 1 (`REQUEST_FIELD_INVALID`) rather than ignored.

| Depth | Returns |
|---|---|
| 1 | one metadata item per matching Domain — specifically that Domain's `domain.md` |
| 2 | metadata for every matching Document |
| 3 | same as 2, plus bodies for a restricted subset |

At depth 3, bodies are returned only for IDs that appear literally in
`selectors.documentIds`. A Document pulled in by `domainIds`, `kinds`, a relation selector, `codePaths`, or by
`requiresClosure` gets metadata only — even at depth 3, even though it is in the result. Asking for a Domain at depth 3
therefore yields no bodies at all. To read a body you must name it.

Selectors compose differently per depth. At depth 1 they *filter* the Domain list, so multiple selectors intersect. At
depth 2 and 3 they *seed*, so multiple selectors union, and each seed carries human-readable `reasons` explaining why it
is present. Domain Documents sort first, then by ID. With both kinds and domainIds, the kind selector adds
matches within those domains. It cannot subtract IDs already seeded by the domain selector.

`selectors.codePaths` entries are `sourcePattern` values — globs allowed, same language as `code.paths` and
`scope.paths` (`assertSourcePattern`). Matching is two-way via `pathSelects`: a Document is selected when
`declarationMatches(pattern, selector)` or `declarationMatches(selector, pattern)`. That approximates set overlap; a
mid-segment wildcard on both sides (`packages/*/a.ts` selected by `packages/foo/**`) is missed.

`requiresClosure: true` walks `requires` transitively via `requiresClosure` in `graph.ts`, recording each id's reasons —
`selected`, or `required by <id>`. Each id is expanded once, so the walk terminates even on a cycle; cycles are rejected
by validation (`DOCUMENT_REQUIRES_CYCLE`) as a prerequisite-ordering rule, not because the walk depends on them being
absent.

A depth 3 page carries complete metadata even when its body must be chunked. A long source list can consume the
budget before the first code point fits. For a known question prefer [section selection](#ctx-read-sections).
For full review, collect every [normalized page](budgets-and-cursors.md#ctx-body-pages) or inspect the complete file.

<a id="ctx-read-sections"></a>
## Which part of a Document answers the question?

Call `document.outline` with the existing documentId. Read the ordered title path through parentId. Level 0 is
substantive preamble. Other levels follow top-level ATX and Setext headings. The first explicit name in anchors is
primary and subsequent names are aliases. Unanchored headings, including repeated titles, have distinct temporary
sectionIds. Bind them to this Document's snapshotFingerprint and never persist them in links.

| Need | Choose | Check before answering |
|---|---|---|
| A known stable address | `section.read` with anchors, decoded once and without the leading hash | Names must be unique. A block anchor points into its containing section |
| A heading and its descendants | Select sectionIds with snapshotFingerprint, or explicit anchors. The default is subtree | The next heading of equal or higher rank starts a different subtree |
| Only the parent's own rules | Use direct mode | Follow omittedChildren and relevant [fragment links](#ctx-references) |
| Several branches | Supply both selectors as needed | Overlaps collapse in source order. Continue any remaining pages |
| A complete review | Inspect the entire Document and its sources | A successful section read establishes only that selection |

The [section projection](../../../packages/context/src/runtime/sections.ts) returns original text, titlePath,
matchedBy, includesChildren and [raw byte ranges](determinism.md#ctx-normalization).
The directory omits body text, source declarations and prerequisite bodies. Both views expose requires and
related IDs. Honor the former before relying on a section. For stale IDs refresh the outline, and for oversized
subtrees consult [whole-item failures](budgets-and-cursors.md#ctx-whole-items).

<a id="ctx-references"></a>
## Which exceptions and evidence does the section cite?

Use `section.references` with the same selection, mode and snapshot. Follow the relevant targets deliberately.
References may point back to their caller. Track visited Document and section pairs within the snapshot.

| Result | Next step |
|---|---|
| fragment | Resolve the target in the same outline. For a block use its containing section |
| document or document-fragment | Resolve the other Document's prerequisites and outline on the same Context tree. Use its own snapshot |
| file | Verify the relevant source independently. File existence does not establish fragment or content validity |
| external | Report the destination as external. Runtime never visits it |
| unresolved | Inspect the reason, including encoding, ambiguity, missing targets and unsafe paths |

[Markdown parsing](../../../packages/context/src/runtime/markdown.ts) uses inline and reference-style links,
ignoring code spans and fenced examples. Ordinary links do not change requires or related. Common title fragments
are navigation hints. Check the actual host for renderer-specific slugs. Explicit names take precedence and
ambiguous targets fail closed. [Counterexamples](../../../packages/context/tests/runtime/sections.test.ts)
cover cross-domain links, cycles, code and symlinks.

<a id="ctx-preview"></a>
## What can an upgrade preview establish?

Use `upgrade.preview` to enumerate a repository, domains or documents. It binds scope, the formal tree,
source facts, explicit external Markdown inputs, link resolution and the view version. It returns paged
Document facts, old-section mappings, links and callers. External callers are limited to named files.
Its initial changed count measures actual differences from live content and starts at zero.

With a current Update runId and the bound plan, the [comparison](../../../packages/context/src/runtime/upgrade.ts)
also lists candidate destinations, checks exact [in-place limits](scope-authorization.md#ctx-upgrade) and reports
unresolved mappings. The summary counts mechanical blockers separately from readability suggestions.
The host must verify meaning and follow [the application procedure](../manual/capability-invocation.md#ctx-upgrade).
A preview cannot substitute for validation, authorize edits or make a confirmation.

<a id="ctx-validation"></a>
## `graph.validate`

This capability returns success or failed, accepts no budget/cursor and never gives a partial page. It requires a valid
current-format graph, complete readable sources and a valid confirmation store. It returns contextFingerprint,
domainCount, documentCount, relationCount and sourceDeclarationCount.

It does not require every current tuple to be matched and does not return the old DOCUMENT_REVIEW_PENDING warning.
Use confirmation.check for that separate question. Unavailable sources, malformed records, unsafe paths and hard resource
limits still fail strict validation. Ordinary structure-only reads can remain usable when a source is unavailable.

To check Markdown links separately, use [the upgrade inventory](#ctx-preview).
A valid graph can contain a broken ordinary link.

<a id="ctx-growth"></a>
## `growth.measure`

Reports current size metrics, the `convergence` baseline from Meta if present, the delta, per-Domain breakdowns, and
convergence candidates. Metrics are `documentCount`, `frontMatterBytes`, `bodyBytes`, and `estimatedTokens` (again
`bytes/3`).

Four candidate heuristics, all in `growthCandidates`:

| Kind | Trigger |
|---|---|
| `duplicate` | two or more Documents share both kind and normalized body fingerprint |
| `fragmented` | a Domain holds three or more bodies under 256 bytes |
| `concentrated` | a Domain holds ≥4 Documents and more than half of all Documents |
| `orphaned` | a non-Domain Document with no incoming `requires`/`related`, no outgoing ones, and no `code.paths` |

These are review prompts, nothing more. `growth.measure` never triggers a write and the transaction plane never consults
it. The 256-byte threshold is worth knowing when authoring: a body below it counts toward fragmentation.

<a id="ctx-feedback"></a>
## `feedback.match`

Takes four non-empty strings (`context`, `observedBehavior`, `outcomeOrCorrection`, `reuseBoundary`) and returns a
`suggestedId` plus term-overlap matches against existing `.scratch/feedback/*.md` files and every formal Document of kind
`reflection`.

Matching is bag-of-words: NFKC normalize, lowercase, collapse whitespace, extract letter/number runs, intersect. Each
match reports up to 12 shared terms as reasons. It is a retrieval hint, not a similarity judgment — there is no scoring
and no threshold.

`suggestedId` is `<ascii-slug>-<8 hex>`, where the slug comes from the first four word-runs of context plus observed
behaviour (capped at 48 characters) and the hash is the first 8 hex of SHA-256 over the four *normalized* fields. The
identity deliberately excludes the `Evidence` section, so appending evidence to a Feedback file never forces a rename.

Feedback storage is strictly validated: filenames must match `^[a-z0-9]+(-[a-z0-9]+)*-[a-f0-9]{8}\.md$`, the body must
carry exactly the five headings `Context`, `Observed behavior`, `Outcome or correction`, `Evidence`, `Reuse boundary` in
that order with every section non-empty, and the filename must equal the recomputed identity. Violations fail the whole
call with `FEEDBACK_FILE_INVALID`, `FEEDBACK_FORMAT_INVALID`, or `FEEDBACK_IDENTITY_INVALID` — one malformed Feedback
file breaks the capability for everyone, so hand-editing these files is risky.

The Feedback heading `Evidence` has a [different owner](../manual/scratch-lifecycle.md#ctx-identity) from
Git inputs and declared source evidence. See [query tests](../../../packages/context/tests/runtime/queries.test.ts).
