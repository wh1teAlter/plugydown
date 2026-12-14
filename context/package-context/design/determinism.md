---
schema: plugydown.context.document/v1
id: package-context.determinism
description: "Canonical JSON, normalized document/source fingerprints, stable confirmation identities and the separate boundaries of tree and permission checks."
kind: architecture
domain: package-context
relations:
  requires:
    - package-context
  supersedes:
    - runtime-protocol.determinism
code:
  paths:
    - .github/workflows/ci.yml
    - AGENTS.md
    - packages/context/scripts/verify-delivery.ts
    - packages/context/src/runtime/document.ts
    - packages/context/src/runtime/confirmation.ts
    - packages/context/src/runtime/repository.ts
    - packages/context/src/runtime/stable-json.ts
    - packages/context/src/runtime/transaction.ts
    - packages/context/tests/delivery/platforms.test.ts
    - pnpm-workspace.yaml
    - packages/context/scripts/prompts.ts
    - packages/context/src/runtime/sections.ts
    - packages/context/tests/runtime/sections.test.ts
---

<a id="ctx-determinism"></a>
# Determinism

Byte-identical output for byte-identical input is a load-bearing property, not a nicety. Fingerprints, cursors, and the
approval binding in `package-context.transaction-lifecycle` all assume that recomputing a value yields the same bytes. Break determinism and the
transaction plane starts reporting spurious staleness.

<a id="ctx-json"></a>
## Canonical JSON

`packages/context/src/runtime/stable-json.ts` is the only serializer:

- `stableValue` recursively sorts object keys and preserves array order. Array order is meaningful everywhere it appears,
  so it is never re-sorted here; ordering of *lists* is imposed by the producer instead.
- `stableJson` emits 2-space indentation and exactly one trailing LF. Used for stdout, for metadata/confirmation files, and for the
  transaction manifest.
- `compactJson` emits no whitespace. Used for hashes and cursors, so a formatting change can never alter a hash.
- `compareCodeUnits` compares by UTF-16 code unit (`left < right`), never by locale. Canonical keys and result lists
  use code-unit order. Some fixed key-set checks use JavaScript's default string sort, which follows the same
  order. Locale-aware comparison would make output depend on the machine.

<a id="ctx-normalization"></a>
## Text normalization

[Document parsing](../../../packages/context/src/runtime/document.ts) retains two views. The confirmation body
fingerprint and depth 3 `frontier.query` operate on `normalizeBody`. It applies these steps.

1. strip a leading BOM
2. CRLF and lone CR → LF
3. strip trailing spaces and tabs on every line
4. collapse trailing newlines to exactly one

A CRLF checkout and its LF equivalent share the normalized body fingerprint. A trailing blank line does not
change that fingerprint. The exact tree and section views can still change.

| View | UTF-8 interval | Use it for |
|---|---|---|
| frontier body | [startByte, endByte) in normalized text | Reassemble complete normalized body pages |
| outline | [startByte, directEndByte) or [startByte, endByte) in raw body | Direct content or subtree, including attached anchors |
| section.read | [startByte, endByte) in raw body for the selected mode | Reproduce text exactly, including whitespace |

Raw byte zero follows the closing YAML delimiter line. A BOM in the body counts. headingByte locates the title
line. Apply ranges to the matching body bytes, never UTF-16 indices. Offsets are interchangeable only where
the underlying prefixes are byte-identical. [Round-trip tests](../../../packages/context/tests/runtime/sections.test.ts)
cover emoji, mixed heading depths, BOM and CRLF.

<a id="ctx-hashes"></a>
## Fingerprints hash projections, not raw text

Three distinct fingerprint kinds, all SHA-256 — front matter and source over `compactJson`, body over the normalized text
itself:

- **front matter** — hashes a canonical *projection* built by `frontMatterValue`, not the raw YAML. Reordering keys,
  changing quoting style, or reformatting the block does not change the hash. The projection omits absent relations and source declarations.
  Explicit empty containers are invalid input under the [Document grammar](document-grammar.md#ctx-front-matter).
- **body** — `sha256(normalizedBody)`.
- **source** — `aggregateSourceFingerprint` over the sorted declaration list plus each matched file's path and content
  hash. Declaring the same file set through different but equivalent globs yields a different hash, because declarations
  are part of the input.

The tree fingerprint (`fingerprintTree` in `repository.ts`) hashes an ordered list of `{path, hash}` for every file in
the tree, with paths rewritten to a canonical `context/...` prefix. That last detail is what lets a candidate tree at
`.scratch/runs/<id>/candidate/context/` produce the same fingerprint it will have once renamed to `context/`. Without
the rewrite, committing would always look like a change.

<a id="ctx-ambient"></a>
## No ambient inputs

Runtime does not add wall-clock time, process IDs, environment values or absolute machine paths to read results.
A returned Markdown body can of course contain text supplied by its author. Paths in diagnostics are
repository-relative and are dropped entirely when they cannot be proven safe.

The test coverage here is narrower than the claim: `tests/runtime/protocol.test.ts` asserts only the absolute-path half,
and only for product failures. The wall-clock, PID, and environment halves hold by inspection of the source, not by a
mechanical check. `AGENTS.md` (its output-determinism rule) names timestamps, absolute paths, temporary paths,
environment values, and credentials for generated files and reports; it does not name PIDs, so the no-PID rule is this
Runtime's own.

**One deliberate exception:** `randomUUID()` generates `runId` in `transaction.ts`. A run identity must be unique across
processes, which is irreconcilable with determinism, so it is accepted and isolated to that one value.

**Permission boundary:** readTree includes each file's mode, but fingerprintTree hashes path and content only. chmod
alone does not change a Context tree fingerprint. Ordinary writes preserve confirmation bytes and modes.
Migrate additionally preserves every Markdown byte, path and mode. The [in-place comparison](scope-authorization.md#ctx-upgrade)
checks Markdown permissions separately. Ordinary Markdown modes are outside the content confirmation key.

<a id="ctx-confirmation-key"></a>
## Confirmation identity

confirmationKey hashes compactJson({format, record}) with full SHA-256. The record contains documentId and all three
fingerprints. Canonical record files contain exactly those four fields; format comes from the unique metadata entry.
Plugin release versions, Git revisions, branch names, timestamps and machine paths never enter that identity. A legal
Document path move preserves its key; an ID change changes identity. Identical confirmation inputs create the same file.

Normalization applies to Markdown projections, not arbitrary source bytes. A source path, declaration or raw-byte
change changes the source basis. A third combined body cannot be declared confirmed by selecting hashes from different
records. Hash calculation is a mechanical identity test, not evidence of semantic review.

The separate [view snapshot](capabilities.md#ctx-read-sections) intentionally binds the release version.
A compatible upgrade may invalidate temporary addresses without invalidating a single historical record.

<a id="ctx-build-stability"></a>
## Stability of the build

Two consecutive builds must produce identical artifact bytes, modes, and reports. `.github/workflows/ci.yml` uses
`scripts/verify-delivery.ts --snapshot` to record relative path, SHA-256, and mode for every `dist/` file, including
hidden directories, while rejecting symlinks and special files. It adds the JSON inspect report, builds again, and
diffs both records; any difference fails the job.

The delivery suite also compares repeated `BuildReport` values and snapshots, and confirms that expanding the selected
Platforms preserves the existing Claude/Codex output. `verify:delivery` requires the Runtime and its adjacent license
to have identical bytes across all Platforms, including OpenCode's different delivery root. This artifact-mode check
does not change the separate Context fingerprint boundary described above.

Byte-equivalence is mandated by `AGENTS.md`. The exact registry catalog in `pnpm-workspace.yaml` makes a builder upgrade
explicit; deterministic comparison proves consistency for the selected source and dependency versions, not invariance
across upgrades. See [delivery verification](verification-and-gaps.md#ctx-delivery) for the automated checks and unexecuted host sessions.

The [prompt report](../../../packages/context/scripts/prompts.ts) also uses stable installation-relative
input names, deduplicated files and UTF-8 byte counts. Its estimates exclude elapsed time and model output.
Changing a package release can invalidate a section snapshot without changing the format or a record key.
