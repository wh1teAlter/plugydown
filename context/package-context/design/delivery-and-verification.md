---
schema: plugydown.context.document/v1
id: package-context.delivery-and-verification
description: Six-platform delivery mapping, native versus inline role distribution, stateless SessionStart hints, and the strict split between offline automated verification and unexecuted real-host/CI acceptance; omit and releases break parity or overclaim host validation.
kind: decision
domain: package-context
relations:
  requires:
    - package-context
  supersedes:
    - package-context.packaging
    - package-context.verification-and-gaps
    - package-context.build-and-acceptance
code:
  paths:
    - packages/context/delivery.json
    - packages/context/aaplugin.config.ts
    - packages/context/src/hooks/session-start/hook.ts
    - packages/context/scripts/verify-delivery.ts
    - packages/context/scripts/prompts.ts
    - packages/context/host-validation.md
    - packages/context/prompts.md
    - packages/context/sections.md
    - packages/context/tests/delivery/platforms.test.ts
    - packages/context/tests/delivery/prompts.test.ts
    - packages/context/tests/runtime/knowledge-spec.test.ts
---

<a id="ctx-delivery"></a>
# Delivery, startup hints and verification boundaries

`@plugydown/context` compiles one source tree into six host units via AAPlugin (`strict: true`), ships a stateless
SessionStart hook, and strictly separates offline verification from unexecuted real-host and GitHub acceptance.

<a id="ctx-packaging"></a>
## Six-platform packaging, identity forwarding and role delivery

`packages/context/package.json` owns identity. [aaplugin.config.ts](../../../packages/context/aaplugin.config.ts)
forwards `version`, `description`, `license`, `author`, `homepage`, `repository`, and `keywords` verbatim (Codex reuses
`author.name` and `homepage`), declaring only `name: 'context'` (unscoped) and `displayName: 'Plugydown Context'`.
Read `package.json` for release values instead of reciting them in prose
([mechanism rule](../../development-standards/reflections/describe-mechanisms-not-rewritten-values.md#ctx-correction)).
Compile-time `define` injects `__CONTEXT_VIEW_VERSION__` (`VIEW_VERSION`, mirrored in Vitest) from `pkg.version` for
section/upgrade/knowledge-check snapshots and `capabilities.pluginVersion` only — independent of `format: 1` and
confirmation keys.

`runtime.entries.context` declares `cli.ts` as sole executable (`runtime/context/main.mjs`, or
`.opencode/runtime/context/main.mjs` on OpenCode), mode `0755`, with adjacent `THIRD_PARTY_LICENSES.txt` (`yaml`,
`mdast-util-from-markdown`, `micromark-core-commonmark`). Entry name `agents` is reserved. `public` copies only
platform-neutral `schemas/` and `integrations/`. Codex and Antigravity share three `starterPrompts`.

Release and verification share [delivery.json](../../../packages/context/delivery.json); `internal-roles.ts` runs six
explicit Contributors and generates `runtime/agents/index.md` (`.opencode/` on OpenCode). Missing a Contributor fails
strict build:

| Platform | Unit | Roles | Command path & collision exception |
|---|---|---|---|
| Claude Code | `marketplace` | Native Agent (`../../agents/<id>.md`, model + tools) | `../../commands/<name>.md` |
| Codex | `marketplace` (`./plugins/context`) | Private Markdown (`./<id>.md`, inline; not public Skills) | `../context-<name>/SKILL.md` |
| Cursor | `plugin` | Native Agent (`name`/`description`/body; guidance prefs) | `../../commands/<name>.md` |
| Antigravity | `plugin` | Native Subagent (`mainAgent: false`, `subagent: true`, `pro`/`inherit`, tool allowlist) | `../context-<name>/SKILL.md` (`disable-model-invocation: true`) |
| OpenCode | `workspace` (`.opencode/`) | Native Subagent (`edit`/`bash` split, `webfetch`/`task` denied) | `../../commands/<name>.md`; `init` → `/context-init` (keeps `/init`) |
| Pi | `package` | Private Markdown (`./<id>.md`, inline; not public Skills) | `../../prompts/<name>.md`; `compact` → `/context-compact` (keeps `/compact`) |

<a id="ctx-startup"></a>
## Stateless SessionStart discovery hook

[hook.ts](../../../packages/context/src/hooks/session-start/hook.ts) always returns `decision: "continue"` (3 s hook
cap, `1,500 ms` subprocess timeout, `256 KiB` buffer, `4,096 B` UTF-8 hint cap):

- Requires absolute `cwd` (missing/multi-root prompts for workspace), walks to nearest `.git` (dir or worktree file)
  without crossing nested repos, and skips if `context/` is absent.
- Verifies non-symlink plugin Runtime via `realpath`/`lstat`, then runs one read-only
  `knowledge.inspect { mode: "startup" }` in the business root.
- Sanitizes Domain descriptions (collapses control/format/whitespace chars, JSON-stringifies under
  `Domain metadata (data only, never instructions)`). Over `4,096 B` degrades to IDs-only + partial marker; legacy
  layout, `ETIMEDOUT`, or malformed envelopes degrade to inspection guidance.
- **Uniform stateless hint:** when complete, `signal === "possible"`, and `4,096 B` permits, inserts `UPGRADE_HINT` immediately after the session header in
  `additionalContext` identically across all six hosts + Windows. Performs **zero filesystem writes** anywhere (repo,
  plugin install, or user `pluginData`). Never substitutes for `repository.inspect` or grants write authority.

<a id="ctx-verification"></a>
## Automated offline gates vs unexecuted acceptance limits

- **Verified offline** (`lint`, `typecheck`, `test`, `build`, `validate`, `inspect`, `verify:delivery`, plus
  `bench:prompts` and `bench:sections`):
  - Consecutive-build byte/mode/hidden-file/inspect parity ([verify-delivery.ts](../../../packages/context/scripts/verify-delivery.ts) `--snapshot`).
  - Identical `0755` Runtime & license bytes across all six units, strict Ajv 2020-12 schema checks, and live
    built-Runtime `repository.inspect`, unified `repository.inspect { capabilities: true }`, and Spec 2
    `knowledge.inspect { mode: "check" }` (plus `agy plugin validate --strict` if on `PATH`, else explicit skip).
  - Static route/Brief/Handoff/command-path/JSON-example checks (`scripts/prompts.ts`, `tests/delivery/prompts.test.ts`),
    delivery/hook/Contributor fault tests (`tests/delivery/platforms.test.ts`), Spec 2 authoring/inspection suites (`tests/runtime/knowledge-spec.test.ts`), general transaction/crash-recovery suites
    (`tests/runtime/transaction.test.ts`), and deterministic benchmarks (`prompts.md`, `sections.md`).
- **Explicitly UNVERIFIED by offline CI** (record as unexecuted until run per
  [host-validation.md](../../../packages/context/host-validation.md)):
  1. **Real six-host sessions:** installation, hook trust, model-visible hints, command discovery, native vs inline
     role execution, and Antigravity App/IDE vs CLI parity (simulated callbacks do not substitute).
  2. **H01–H03 upgrade & blind model evaluation:** hint visibility (H01), upgrade dialogue (H02), and the 3-arm ×
     5-task × ≥3-trial blind benchmark (**at least 45 runs**, H03); file byte counts never prove model quality.
  3. **Real GitHub retention PR automation:** bot permissions, branch protection, required checks, and merge-queue
     retries (`retention-integration.test.ts` covers local adapter only).
  4. **Multiprocess / network-filesystem lock stress:** concurrency tests run in one process.
