---
schema: plugydown.context.document/v1
id: package-context.budgets-and-cursors
description: Output ceilings measured on exact serialized bytes, the never-truncate-an-item rule, body chunking on code-point boundaries, and the sealed continuation cursor.
kind: architecture
domain: package-context
relations:
  requires:
    - package-context.determinism
    - package-context
  supersedes:
    - runtime-protocol.budgets-and-cursors
code:
  paths:
    - packages/context/src/runtime/protocol.ts
    - packages/context/src/skills/context/references/reading.md
    - packages/context/src/runtime/sections.ts
    - packages/context/tests/runtime/sections.test.ts
---

<a id="ctx-budgets"></a>
# Budgets and cursors

The top-level budget limits a single paged response. Inspect [how a full item fits](#ctx-whole-items)
before raising a limit. Use [body pagination](#ctx-body-pages) for normalized whole-Document reads.

<a id="ctx-limits"></a>
## Two ceilings

| Limit | Default | Maximum |
|---|---|---|
| `items` | 100 | 1000 |
| `bytes` | 262144 (256 KiB) | 1048576 (1 MiB) |
| `estimatedTokens` | 32000 | 128000 |

A caller may lower any field; a value above `MAX_BUDGET` is `BUDGET_INVALID`. Omitted fields fall back to the default,
so a partial budget object is legal. `DEFAULT_BUDGET` and `MAX_BUDGET` live in [protocol.ts](../../../packages/context/src/runtime/protocol.ts).

Bytes are measured on the exact serialized response — `Buffer.byteLength(stableJson(response))` — not on an estimate of
the payload. `responseFits` builds the full candidate response, including the cursor it would emit, before deciding.
That is why a budget can be too small for a response that carries no items at all: the envelope itself has a size.

`estimateTokens` is a `bytes/3` heuristic (`Math.ceil(byteLength(compactJson(value)) / 3)`), not a tokenizer. Treat the
token ceiling as a coarse guard, not as a promise about any specific model's accounting.

<a id="ctx-whole-items"></a>
## Items are never truncated

The paginator charges complete result items, metadata and any continuation token together.
Directories, selected sections, outgoing links and upgrade plans all use this rule.

| What fits? | Result | Safe next request |
|---|---|---|
| All remaining items, including a valid empty list | success | Stop for this selection |
| One or more items with a cursor | incomplete | Continue the unchanged query from the returned offset |
| The first item only under a larger legal budget | BUDGET_TOO_SMALL | Use the diagnostic's byte and estimated token costs and restart with sufficient budget |
| One item exceeds the hard maximum | RESULT_ITEM_TOO_LARGE | Choose a smaller complete unit or an alternative projection |

[Section pages](../../../packages/context/src/runtime/sections.ts) never cut a section to make progress.
For a large parent read direct content, then select children from the outline. For an oversized leaf use
[frontier body chunks](#ctx-body-pages) and keep their coordinate system separate. Failure has no continuation.
A tiny budget may be smaller than the error response itself. See [the tests](../../../packages/context/tests/runtime/sections.test.ts).

<a id="ctx-body-pages"></a>
## Bodies chunk separately

Only the normalized depth 3 body in `frontier.query` can split across pages.
For offsets in raw Markdown see [text normalization](determinism.md#ctx-normalization).
`fitBodyChunk` precomputes every UTF-8 byte boundary by iterating code points, then binary-searches for the largest
boundary whose response still fits. Consequences:

- A chunk never lands mid-code-point. A cursor byte offset that is not a boundary is `CURSOR_INVALID`.
- The chunk carries `startByte`, `endByte`, `totalBytes`, and `complete`, so a caller always knows where it is.
- Even here the same two failures apply: if one code point plus the envelope busts `MAX_BUDGET` it is
  `RESULT_ITEM_TOO_LARGE`; if it busts only the caller budget it is `BUDGET_TOO_SMALL`. Progress is guaranteed or the
  request fails — the Runtime never returns a cursor that does not advance.

In `frontier.query`, metadata pagination deliberately stops at the first item that has a body (`queries.ts`), so a page
is either a run of metadata or exactly one body chunk. That keeps the two mechanisms from interleaving.

<a id="ctx-cursor"></a>
## Cursor integrity and snapshot binding

A cursor is base64url of a compact JSON payload containing:

```
format, capability, inputFingerprint, contextFingerprint, stateFingerprint, itemOffset, bodyByteOffset?, integrityHash
```

`integrityHash` is SHA-256 over the same object without the hash. It is an unkeyed integrity check, not a signature or
authorization mechanism. Decoding enforces, in order:

1. character set `^[\w-]+$`, then **canonical** base64url — re-encoding the decoded bytes must reproduce the input
   exactly, so padded or otherwise alternative encodings are rejected
2. exact key set (with `bodyByteOffset` present only if it was present), hash shape, and non-negative safe-integer
   offsets
3. `timingSafeEqual` against the recomputed hash
4. field-by-field equality of format, capability, input, context, and state fingerprints

Malformed encodings and invalid offsets yield `CURSOR_INVALID`. Integrity or snapshot mismatches yield
`CURSOR_STALE`. Correct malformed input or restart the query on a fresh snapshot. An unkeyed hash cannot
distinguish accidental corruption from hostile modification.

The input fingerprint hashes the compact parsed input. Each capability binds its own state in addition to the
Context tree. Section and upgrade cursors also cover the plugin version, resolved budget, metadata and result
stream. Keep all parameters fixed across pages. If the Document or release changes, discard old temporary
addresses and refresh the directory. A stale upgrade plan needs a fresh review.
