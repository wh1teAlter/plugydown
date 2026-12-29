---
schema: plugydown.context.document/v1
id: package-context.protocol-and-reading
description: Single-process JSON wire contract, unified capability negotiation, progressive reading, budgets, cursors and projection determinism; omit and callers break older peers, mix coordinate spaces or misclassify transport failures.
kind: architecture
domain: package-context
relations:
  requires:
    - package-context
  supersedes:
    - package-context.wire-contract
    - package-context.capabilities
    - package-context.budgets-and-cursors
    - package-context.determinism
    - package-context.capability-invocation
code:
  paths:
    - packages/context/src/runtime/cli.ts
    - packages/context/src/runtime/handler.ts
    - packages/context/src/runtime/protocol.ts
    - packages/context/src/runtime/queries.ts
    - packages/context/src/runtime/sections.ts
    - packages/context/src/runtime/stable-json.ts
    - packages/context/public/schemas/runtime.schema.json
    - packages/context/src/skills/context/references/runtime.md
    - packages/context/src/skills/context/references/reading.md
---

<a id="ctx-protocol"></a>
# Protocol, reading and determinism

Exact wire fields live in [protocol.ts](../../../packages/context/src/runtime/protocol.ts) and
[runtime.schema.json](../../../packages/context/public/schemas/runtime.schema.json). This document covers transport
envelopes, capability negotiation, reading traps, pagination invariants, and projection determinism.

<a id="ctx-transport"></a>
## Transport, envelopes and wire commands

Invoke the installed regular non-symlink `../../runtime/context/main.mjs` (`.opencode/runtime/context/main.mjs` on
OpenCode) with Node 24+ and **business repo root as `cwd`** — never pass root in JSON. One process reads one strict
UTF-8 JSON object from stdin (max `1 MiB` in `cli.ts`) and writes one `stableJson` response on stdout:

- **Exit `0` (Runtime envelope):** `protocol: "plugydown.context.runtime"`, `format: 1`, `capability`, `status`
  (`success | no_change | dry_run | incomplete | failed`). Failures are values: handled `RuntimeFault`s return
  `status: "failed"` (`diagnostics` required; `data`/`cursor` forbidden on read calls). `status: "success"` means the
  call completed — never that Context is valid or confirmed.
- **Nonzero (`1`) or malformed stdout (transport failure):** `transport: "plugydown.context.runtime.transport"`,
  `format: 1`, `status: "failed"` (`REQUEST_SIZE_EXCEEDED` / `TRANSPORT_INVALID`), or crash. Never treat as absent,
  `no_change`, or success; preserve any active/uncertain run and follow [recovery](transactions-and-recovery.md#ctx-recovery).

Closed set: 13 read-only capabilities (`repository.inspect`, `frontier.query`, `document.outline`, `section.read`,
`section.references`, `upgrade.preview`, `knowledge.inspect`, `graph.validate`, `confirmation.check`,
`confirmation.retention`, `delta.compute`, `growth.measure`, `feedback.match`) + `transaction` (`action`:
`begin | validate | commit | resume`). Six user commands map to five wire transaction commands (`init`, `update`,
`prune`, `migrate`, `compact`); `upgrade` executes as Deep `update` + `authoring: { spec: 2, policy: "upgrade" }`.

Diagnostics are sanitized, sorted by `(code, path, message)`, and capped at `100` (99 + `DIAGNOSTICS_OMITTED`), with
control chars stripped, messages ≤ 512 chars, and paths ≤ 1,024 chars dropped if absolute, `\`, drive-prefixed, `$`,
`%VAR%`, `~`, `.`, or `..`. `handleRequest` rethrows non-`RuntimeFault` exceptions to `cli.ts`, which exits `1` with `TRANSPORT_INVALID`
(`failureResponse`'s `INTERNAL_ERROR` branch is never reached through `handleRequest`). Wire IDs: `DOMAIN_ID` lowercase kebab-case,
`DOCUMENT_ID` dotted lowercase kebab-case, `runId` v4 UUID, fingerprints 64-char lowercase SHA-256.

<a id="ctx-negotiate"></a>
## Unified capability negotiation

After ordinary `repository.inspect` (`input: {}`), probe once with `input: { capabilities: true }` (valid on both
`ready` and `absent` repos, e.g. before Init or Status). `capabilities: true` must appear alone (`REQUEST_FIELD_INVALID`
if paired with `migration` or `selectedDocumentIds`); default responses stay byte-identical for older clients. Returns
`data.capabilities`: `{ sections: 1, upgradePreview: 1, knowledgeInspect: 1, recommendedSpec: 2, authoring: [2],
pluginVersion: VIEW_VERSION }`.

**Strict peer detection:** ONLY a single `REQUEST_FIELD_UNKNOWN` on this exact probe identifies an older strict peer →
fall back to `frontier.query` for reading and require an updated distribution before Spec 2 checks or preview.
Propagate all other errors (including faults after successful negotiation); never strip fields or policies to retry.
Recheck `activeRun` and `contextFingerprint` across inspection and probe.

<a id="ctx-reading"></a>
## Progressive reading, budgets and cursors

Ladder: complete startup Domain index (or `frontier.query` depth `1`, which rejects `requiresClosure`) →
`domain.md#ctx-tasks` → `frontier.query` depth `2` + `requiresClosure: true` → `document.outline` / `section.read` →
`section.references` → narrowest real source/test.

Key traps:

- **`requires` only:** `requiresClosure` expands transitive `requires` only (never `related`, links, or Domain
  siblings). Depth `2`/`3` require a selector; depth `3` emits bodies **only** for explicit `selectors.documentIds`.
- **Two incompatible byte spaces:** `document.outline` / `section.read` / `section.references` use half-open UTF-8
  offsets over `rawBody` (preserving BOM, CRLF, trailing spaces; `startByte` includes preceding standalone empty
  `<a id|name="..."></a>` anchors separated by ≤ 1 blank line; `headingByte`, `directEndByte`, `endByte`).
  `frontier.query` depth-3 chunks use UTF-8 offsets over `normalizeBody` text. **Never mix them.**
- **Modes & addresses:** default `mode: "subtree"` includes children; `mode: "direct"` stops at `directEndByte` and
  lists unrequested children in `omittedChildren`. Overlaps deduplicate in document order. `sectionIds` require
  `snapshotFingerprint` (`SNAPSHOT_REQUIRED`); explicit anchors reject duplicates (`ANCHOR_AMBIGUOUS`) and block
  anchors (`ANCHOR_NOT_HEADING` — read containing `sectionId` via `blockAnchors`).
- **Partial read ≠ confirmation:** partial or section reads never establish whole-Document confirmation review.
  `growth.measure` leads (`duplicate`, `fragmented`, `concentrated`, `orphaned`) and `feedback.match` never authorize
  writes or Prune.

Paged calls accept top-level `budget` (`items`: default `100` / max `1,000`; `bytes`: default `256 KiB` / max `1 MiB`
on full `stableJson` envelope + cursor + LF; `estimatedTokens`: default `32,000` / max `128,000` =
`ceil(compactJsonBytes / 3)`) and `cursor`:

- **Validation order:** unpaged calls (`graph.validate`, `confirmation.retention`, `transaction`) and
  `knowledge.inspect` `{ mode: "startup" }` reject `budget`/`cursor` with `REQUEST_FIELD_INVALID` **before**
  `parseBudget`. On paged calls, unknown `budget` keys fail `REQUEST_FIELD_UNKNOWN`; bad bounds fail `BUDGET_INVALID`.
- **Whole items only:** item exceeding requested budget → `BUDGET_TOO_SMALL` (never a stalled cursor); exceeding
  `MAX_BUDGET` → `RESULT_ITEM_TOO_LARGE` (`projectPage` reports exact required bytes/tokens and suggests `direct`,
  child IDs, or `frontier.query`). `fitBodyChunk` binary-searches UTF-8 code-point boundaries, advancing ≥ 1 code point.
- **Cursor binding:** canonical base64url JSON with SHA-256 `integrityHash` (`timingSafeEqual` — integrity, not auth)
  binding `format`, `capability`, `inputFingerprint`, `contextFingerprint`, `stateFingerprint`, and position.
  `projectPage` (`sections.ts`) also binds `VIEW_VERSION`, `budget`, metadata, and resolved links. Bad encoding →
  `CURSOR_INVALID`; any drift → `CURSOR_STALE`.

<a id="ctx-determinism"></a>
## Determinism, normalization and snapshot identities

`stable-json.ts` recursively sorts object keys by UTF-16 code units (`compareCodeUnits`, locale-independent) while
preserving array order (`stableJson`: 2-space indent + LF; `compactJson`: minified). `normalizeBody` strips one BOM,
normalizes CRLF/CR → LF, trims trailing spaces/tabs per line, and ends with one LF.

- **Projections vs raw bytes:** `frontMatterFingerprint`, `bodyFingerprint`, and `sourceFingerprint` hash canonical
  projections; `contextFingerprint` (`fingerprintTree`) hashes raw bytes and canonical `context/...` paths (excluding
  POSIX modes; `compact` binds modes separately). Formal bytes and read views carry zero ambient inputs (no timestamps,
  host paths, env vars, or `randomUUID`; UUIDs stay in `.scratch/runs/<uuid>` and the CI retention adapter's `.scratch/evidence/<prefix>-<uuid>` leaves
  (Runtime atomic writes use `<path>.tmp` without UUIDs)).
- **Candidate `runId` trap:** with `runId`, `upgrade.preview` keeps `contextFingerprint` = **live** tree while
  `knowledge.inspect` reports `contextFingerprint` = **candidate** tree — compare `candidateFingerprint` instead, and
  match `transaction.validate` only on `ready_for_review`.

Tests: [sections.test.ts](../../../packages/context/tests/runtime/sections.test.ts),
[knowledge-spec.test.ts](../../../packages/context/tests/runtime/knowledge-spec.test.ts).
