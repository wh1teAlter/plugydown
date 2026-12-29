---
schema: plugydown.context.document/v1
id: package-context.knowledge-and-safety
description: Formal Document layout, closed v1 front matter, simplified Spec 2 retrieval-only hard gates, knowledge.inspect modes, and lexical/physical path, glob and resource safety; omit and candidates fail placement, authoring or symlink checks.
kind: architecture
domain: package-context
relations:
  requires:
    - package-context
  supersedes:
    - package-context.document-grammar
    - package-context.path-and-glob-safety
    - package-context.knowledge-spec
code:
  paths:
    - packages/context/src/runtime/document.ts
    - packages/context/src/runtime/graph.ts
    - packages/context/src/runtime/markdown.ts
    - packages/context/src/runtime/repository.ts
    - packages/context/src/runtime/authoring.ts
    - packages/context/src/runtime/knowledge.ts
    - packages/context/public/schemas/document.schema.json
    - packages/context/src/skills/context/references/writing.md
    - packages/context/src/skills/context/references/knowledge-quality.md
---

<a id="ctx-knowledge"></a>
# Knowledge grammar, Spec 2 and repository safety

Layout, front matter, Spec 2 retrieval checks, and filesystem safety are enforced in
[document.ts](../../../packages/context/src/runtime/document.ts),
[authoring.ts](../../../packages/context/src/runtime/authoring.ts), and
[repository.ts](../../../packages/context/src/runtime/repository.ts) (schema in
[document.schema.json](../../../packages/context/public/schemas/document.schema.json)). Structural validity never
proves confirmation match or semantic accuracy.

<a id="ctx-placement"></a>
## Placement, front matter and graph invariants

Formal Context uses a strict **flat peer Domain layout** under `context/`:

```text
context/<domain>/domain.md                 # kind: domain, id === domain
context/<domain>/design/<name>.md          # kind: architecture | decision
context/<domain>/manual/<name>.md          # kind: guide | reference
context/<domain>/reflections/<name>.md     # kind: reflection
```

- **Placement:** extra nesting (e.g. `context/packages/<name>/`) fails `DOCUMENT_PLACEMENT_INVALID`; empty category
  dirs fail `DOCUMENT_CATEGORY_EMPTY`; missing `domain.md` fails `DOMAIN_DOCUMENT_MISSING`; zero Domains fails
  `DOMAIN_MISSING`. Non-Domain `id` must start with `<domain>.`; filenames are lowercase kebab-case `.md`.
- **Closed `plugydown.context.document/v1` YAML:** required `schema`, `id`, `description`, `kind`, `domain`; optional
  `relations` (`requires`, `related`, `supersedes` — non-empty unique IDs when present) and `code: { paths: [...] }`.
  Unknown keys fail `DOCUMENT_FIELD_UNKNOWN`. Caps: Markdown ≤ `1 MiB` (`DOCUMENT_SIZE_EXCEEDED`), YAML ≤ `64 KiB`
  (`DOCUMENT_FRONT_MATTER_SIZE_EXCEEDED`).
- **Graph rules (`graph.ts`):** globally unique `id` (`DOCUMENT_ID_DUPLICATE`), `domain` equals directory
  (`DOCUMENT_DOMAIN_MISMATCH`), no self-edges (`DOCUMENT_RELATION_SELF`), no dangling `requires`/`related`
  (`DOCUMENT_RELATION_DANGLING`; `supersedes` allows retired IDs), no `requires` cycles (`DOCUMENT_REQUIRES_CYCLE`).
- **Body & sources:** non-empty body (`DOCUMENT_BODY_EMPTY`); Git conflict markers (`<<<<<<<`, `>>>>>>>`, `|||||||`)
  invalidate formal layout (`DOCUMENT_CONFLICT_MARKER`). `code.paths` tracks versioned files only — never ignored build
  outputs (`dist/`).

<a id="ctx-spec2"></a>
## Specification 2 retrieval gates and `knowledge.inspect`

`authoring.ts` hard-enforces **only three retrieval invariants** (zero per-kind mandatory body-anchor templates):

1. **Single nonempty H1 + direct lead (`AUTHORING_TITLE_INVALID`):** one H1 followed by substantive direct text (no
   substantive pre-H1 preamble; code fences, HTML comments, empty table headers, and `TODO`/`TBD`/`待补充`/`暂无`
   placeholders are excluded by `markdown.ts`).
2. **Unique repository guide (`AUTHORING_REPOSITORY_GUIDE_MISSING` / `AUTHORING_REPOSITORY_GUIDE_DUPLICATE`):**
   repository checks require exactly one Domain with `<a id="ctx-repo-guide"></a>` on a populated H2/H3
   (`AUTHORING_SECTION_MISSING` / `AUTHORING_SECTION_EMPTY` if misplaced or empty).
3. **Domain `ctx-tasks` routing, clean links and unique anchors:** every Domain attaches `<a id="ctx-tasks"></a>` to a
   populated H2/H3 whose subtree links every child Document to a unique explicit heading anchor
   (`AUTHORING_DOCUMENT_UNREACHABLE`; linked via an explicit heading anchor only outside `ctx-tasks` →
   `AUTHORING_ROUTE_OUTSIDE_TASKS`, so valid legacy links are preserved and surfaced under `ctx-tasks`). Any unresolved/unsafe link (including `.git/` or `.scratch/`), or any Context Document link inside `ctx-tasks` that
   loops to `ctx-tasks` or lacks a unique explicit heading anchor fails `AUTHORING_ROUTE_UNRESOLVED` (non-anchor repo
   file links and external URLs inside `ctx-tasks` remain valid); duplicate explicit anchors fail `AUTHORING_ANCHOR_AMBIGUOUS`;
   unparseable Markdown fails `AUTHORING_PARSE_FAILED`.

`AUTHORING_REVIEW_SCOPE` is a non-blocking **warning** (`advice`) for `relations.requires.length > 4` or a trailing
`/**` (`p.endsWith('/**')`) in `code.paths`. Per-kind body guidance lives solely as soft advice in
[writing.md](../../../packages/context/src/skills/context/references/writing.md).

`knowledge.ts` has exactly **two** modes (no `probe` mode — negotiation uses `repository.inspect { capabilities: true }`):

- **`startup`** (`{ mode: "startup" }`, unpaged — `budget`/`cursor` fail `REQUEST_FIELD_INVALID` before `parseBudget`;
  requires `formalState === "ready"`): bounded to `100` Domains, `128 KiB` Domain `rawBody`, `1,024 B`/description
  (longer descriptions drop and set `partial: true`). Never reads child docs or sources. Returns `signal: "unknown"` on
  `partial`, over cap, any write lock (checked before & after parse), or parse failure; else `"possible"` on any Domain
  error or `guides.length !== 1`, else `"no_signal"` (never certifies child docs). Emits `guide` whenever
  `guides.length === 1` regardless of `signal`.
- **`check`** (`{ mode: "check", spec: 2, scope, runId? }`, paged; `scope`: `repository | domains | documents`, rejects
  `paths`): without `runId`, refuses any live write lock (`PREVIEW_ACTIVE_RUN`); with `runId`, locates the active
  authoring candidate via `writingCandidatePath` (exact scope + fresh snapshot), sets `target: "candidate"`, and
  returns `candidateFingerprint`. Reports `scopeStatus` (`current | partial | upgrade_available | unknown`) separately
  from `repositoryStatus` (`unchecked` unless repository-scoped).

<a id="ctx-safety"></a>
## Lexical/physical path safety, restricted globs and ceilings

- **Lexical (`assertSafeRelativePath`):** rejects empty, `> 1,024` chars, `\`, absolute/drive paths, control chars
  (`<= 0x1F`, `0x7F`), `$`/`%VAR%`, `~`, empty segments, `.`, and `..`.
- **Physical confinement & zero symlinks:** resolves `realRoot`, checks containment, and `lstat`s every segment,
  refusing **all** symlinks (`PATH_SYMLINK`) even inside the repo:
  - `inspectMetadataLayout`: checks `context/`, `context/meta.json`, `context/.meta`, and its direct children
    (`context/.meta/*`) for symlinks (`PATH_SYMLINK`), while nested symlinks under `confirmations/` are rejected by
    `readTree`/`fingerprintTree` (`PATH_SYMLINK`) and `readConfirmationStore` (`CONFIRMATION_DIRECTORY_INVALID` /
    `CONFIRMATION_PATH_INVALID`);
    non-symlink non-regular `context/meta.json` → `META_NOT_REGULAR_FILE`; coexisting `meta.json` + `.meta/` →
    `METADATA_LAYOUT_CONFLICT`; missing `.meta/manifest.json` → `METADATA_MANIFEST_MISSING`; extra `.meta/` entries →
    `METADATA_ENTRY_INVALID`.
  - `loadDocuments` / `readTree`: symlinked knowledge entries → `KNOWLEDGE_SYMLINK`; non-regular `domain.md` →
    `DOCUMENT_NOT_REGULAR_FILE`; special files → `PATH_SPECIAL_FILE`.
- **Restricted globs (`assertSourcePattern`):** permits only single-segment `*` and ≤ 1 standalone `**` segment
  (`GLOB_RECURSION_INVALID`). Must start with a concrete dir (`GLOB_ANCHOR_INVALID` — no root globs). Rejects `?`,
  `[...]`, `{...}`, `!` (`GLOB_SYNTAX_INVALID`). Forbids `.git`, `.scratch`, `context` as first segment only (so
  `packages/context/**` is legal) and `node_modules` at any depth (`SOURCE_ROOT_FORBIDDEN`). Expansion prunes
  unmatchable dirs (`couldContainMatch`), skips `node_modules`, rejects symlinks/special files on matching/descending
  paths, and fails missing exact files (`SOURCE_EXACT_MISSING`) and zero-match globs (`SOURCE_GLOB_ZERO_MATCH`).
- **Ceilings:** `10,000` files (`MAX_SOURCE_FILES`) and `512 MiB` (`MAX_SOURCE_BYTES`) per formal scan or deduplicated
  source expansion (streaming SHA-256 once per unique file); `4 MiB` JSON/feedback cap; `4 KiB` confirmation cap;
  `16 MiB` Git evidence cap. Expansion limit breaches (`SOURCE_FILE_LIMIT_EXCEEDED`, `SOURCE_BYTE_LIMIT_EXCEEDED`)
  abort the full operation rather than downgrading per document.

Tests: [knowledge.test.ts](../../../packages/context/tests/runtime/knowledge.test.ts),
[knowledge-spec.test.ts](../../../packages/context/tests/runtime/knowledge-spec.test.ts).
