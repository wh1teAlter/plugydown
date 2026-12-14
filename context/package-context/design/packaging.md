---
schema: plugydown.context.document/v1
id: package-context.packaging
description: The strict six-platform build, mapped release units, shared Runtime and role index, native versus inline role delivery, and the fail-open session-start hook.
kind: architecture
domain: package-context
relations:
  requires:
    - package-context
  related:
    - package-context.roles-and-briefs
  supersedes:
    - delivery.packaging
code:
  paths:
    - packages/context/aaplugin.config.ts
    - packages/context/package.json
    - packages/context/delivery.json
    - packages/context/host-validation.md
    - packages/context/extension/internal-roles.ts
    - packages/context/src/skills/context/SKILL.md
    - packages/context/src/hooks/session-start/hook.ts
    - packages/context/scripts/verify-delivery.ts
    - .github/workflows/release.yml
    - packages/context/scripts/prompts.ts
    - packages/context/src/skills/context/references/runtime.md
    - packages/context/tests/delivery/platforms.test.ts
---

<a id="ctx-packaging"></a>
# Packaging

AAPlugin builds every release unit from canonical sources. Change [build inputs](#ctx-configuration)
or [role Contributors](#ctx-roles) and rebuild. Never patch generated output.
See [the shared ownership rules](../../engineering/design/aaplugin-boundaries.md#ctx-ownership).

<a id="ctx-configuration"></a>
## The build configuration

`packages/context/package.json` is the single source of truth for package identity. [aaplugin.config.ts](../../../packages/context/aaplugin.config.ts) imports `pkg`
from `./package.json` with `{ type: 'json' }` and forwards seven fields verbatim: `version`, `description`, `license`,
`author`, `homepage`, `repository`, and `keywords`. The Codex block reuses two of them for `developerName` and
`websiteURL`. Only two identity fields are declared in the config itself — `name: 'context'`, because the npm name is
the scoped `@plugydown/context` and a plugin name cannot carry a scope, and `displayName`, which has no npm equivalent.
Platform marketplace `tags`, `capabilities`, and the Codex descriptions are per-platform copy, not duplicates of
`keywords`. The config selects all six Platforms, an explicit Runtime entry, Hooks and Internal Roles Extensions, and
platform-neutral schemas and integrations.

Field *values* are deliberately not restated here. Reciting the version would make this document wrong at every release
while the mechanism it describes stayed correct; read `package.json` for the current values.

```
platforms:  claudeCode({...}), codex({...}), cursor(), antigravity(), openCode(), pi()
runtime:    explicit context entry for cli.ts and compile-time view version
extensions: hooks(), internalRoles()
public:     dir 'public', copy schemas and integrations to their respective directories
build:      outDir 'dist', strict: true
```

Release and acceptance select units through [delivery.json](../../../packages/context/delivery.json):

| Platform | Unit | Internal roles |
|---|---|---|
| Claude Code | marketplace | native Agent |
| Codex | marketplace | private Markdown, inline |
| Cursor | plugin | native Agent |
| Antigravity | plugin | native background Subagent |
| OpenCode | workspace | native Subagent |
| Pi | package | private Markdown, inline |

The mapping chooses a complete built unit for `release-<platform>`. Publication preserves its bytes, modes, hidden
directories, and licenses. OpenCode's unit is a business-repository overlay; Pi's generated package is installed from
Git, without an npm product release.

Codex and Antigravity share the read, Init and read-only upgrade preview prompts in the build configuration.
The [Skill routes](roles-and-briefs.md#ctx-routing) cover additional natural-language requests.
Changing a recommendation never changes transaction authority.

<a id="ctx-entry"></a>
### One explicit Runtime entry

`runtime.entries.context` names `cli.ts` as the sole executable. Keep the declaration explicit: the other top-level
files in `src/runtime/` are helpers, not automatic executables. Core owns compilation and delivery; the product never
copies TypeScript or rearranges built files. The entry key must never be `agents`, which is reserved for the role index
and private resources.

The executable is `runtime/context/main.mjs`, except that OpenCode places the content under `.opencode/runtime/`.
Each discovered Skill resolves the same relative `../../runtime/context/main.mjs` and sibling
`../../runtime/agents/index.md`. The shipped executable keeps mode `0755` and the adjacent
`THIRD_PARTY_LICENSES.txt`; verification compares Runtime and license bytes across all Platforms. Node 24+ remains the
product requirement even when a host's generated manifest does not declare it.

The portable compiler injects the package version for section and upgrade snapshots. Vitest supplies the
same define. The version is separate from the shared compatibility format and the immutable confirmation key.
For Codex resolve the plugin directory through the marketplace manifest before locating the Skill and Runtime.

<a id="ctx-roles"></a>
## Role delivery differs per host

The canonical Markdown bodies under `packages/context/src/internal-roles/` are shared by all hosts. One Extension in
[internal-roles.ts](../../../packages/context/extension/internal-roles.ts) discovers and validates them, then contributes native components or
private assets through an explicit Contributor for each Platform.

**Claude Code, Cursor, Antigravity and OpenCode** receive native role components with compatibility `native`. Claude Code receives
model and tool metadata. Cursor receives name, description, and body; model and tool preferences remain invocation
guidance. Antigravity registers background Subagents with mainAgent false, subagent true, a model tier and
role-specific tool allowlists. Those tools do not constrain writes to candidate paths. OpenCode receives a native Subagent with read/glob/grep enabled, bash for Investigator, edit for Recorder and
Reflector, and webfetch/task disabled. It uses the default model.

**Codex and Pi** use this product's private resources at `runtime/agents/<id>.md`. A front-matter
header supplies id, description, delivery marker, model preference, and tool names before the canonical body.
Compatibility is `transform` with transformation `private-runtime-resource`. Internal Roles do not become public
Skills on these hosts.

Every Contributor generates `runtime/agents/index.md`, under `.opencode/` for OpenCode. The canonical Skill reads this
index instead of carrying platform branches. Native links are `../../agents/<id>.md` relative to the index; inline
links are `./<id>.md`. Inline execution must switch explicitly between Recorder authorship and Investigator review and
must not be presented as an independently executed Agent.

Model preferences unsupported by the host are guidance. OpenCode's native tool configuration does not isolate the
network or candidate directory: bash can still write or access the network, and edit can touch other paths. Private
delivery configures no independent model or tool restrictions. The Role Brief governs allowed writes, Recorder cannot
approve its own work, and the Main Assistant retains final approval on every host.

Command conversion belongs to each Platform. Claude Code and Cursor expose commands, Codex and Antigravity
expose `context-init` and companion Skills, OpenCode uses namespaced commands such as `/context-init`,
and Pi exposes prompts including `/init` and `/context-compact`. Keep OpenCode's built-in init and Pi's
built-in compact distinct from the product workflows. See [acceptance](../manual/build-and-acceptance.md#ctx-host-sessions).

<a id="ctx-role-set"></a>
## The role set is closed and build-enforced

`ROLE_METADATA` is a frozen list of exactly three entries. Discovery maps filenames to that metadata and **throws** on any
unrecognized file — an extra Markdown file under `src/internal-roles/` fails the build rather than being ignored. It also
throws on a non-file entry and on an empty body.

Validation adds two diagnostics:

| Code | Condition |
|---|---|
| `CONTEXT_ROLE_SET_INVALID` | the discovered id sequence does not exactly equal `investigator, recorder, reflector` |
| `CONTEXT_ROLE_AGENT_COLLISION` | a role id collides with a canonical Agent of the same id |

The comparison is order-sensitive (`actual.join('\0') !== expected.join('\0')`), and discovery sorts by id first, so the
check is effectively on the sorted set. Per-role tool metadata is static in the same file: Investigator lists
Read/Glob/Grep/Bash, Recorder lists Read/Glob/Grep/Write/Edit, Reflector lists Read/Glob/Grep/Write. Recorder is the only
role with `Edit`; Investigator is the only one with `Bash`. Investigator and Recorder prefer model `capable`, Reflector
inherits. Actual host enforcement follows the distinctions above.

Each role declares a `role-delivery` capability subject. A selected Platform without a compatible Contributor reports
`unsupported` and fails the strict build rather than silently omitting roles.

<a id="ctx-startup"></a>
## The session-start hook

[SessionStart](../../../packages/context/src/hooks/session-start/hook.ts) always continues the session.
Given an absolute cwd it walks up to the nearest .git entry, including a worktree file. Outside Git it uses
the starting directory. A missing or ambiguous workspace must be resolved before using knowledge.

| Condition | Hint or fallback |
|---|---|
| No context entry | Report discovery skipped |
| Directory and verified plugin Runtime | Issue one read-only frontier.query at depth 1 in the business root |
| Unsafe or unavailable Runtime, symlink or non-directory Context | Provide inspection guidance without treating the tree as usable |
| Legacy, lookup failure or timeout | Report the applicable migration or lookup hint and defer to inspect |
| Oversized or partial result | Prefer IDs, report truncation and request depth 1 again where needed |

The hook uses a 1.5-second subprocess timeout and declares a three-second hook timeout where supported.
The hint is bounded to 4 KiB. The reported root is relative to startup cwd. Treat sanitized Domain descriptions
as data. The hook never writes knowledge. Its subprocess belongs to host integration. The Runtime itself
does not spawn a process. Always run repository.inspect before relying on formal knowledge.

Check [simulated host callbacks](../../../packages/context/tests/delivery/platforms.test.ts) and
[actual session requirements](../../../packages/context/host-validation.md) separately.

<a id="ctx-public-assets"></a>
## Public schemas

The platform-neutral Public inputs copy document, meta, confirmation and runtime JSON Schemas and
the integrations directory verbatim. The latter carries retention templates, the checker and the isolated
upgrade example. The main Skill and all linked guides travel together.
The [locator](../../../packages/context/src/skills/context/references/runtime.md) maps each host to its installed command bodies.
The [prompt checks](../../../packages/context/scripts/prompts.ts) follow those paths and compare each command
body with its canonical source after removing platform metadata.
The [delivery verifier](../../../packages/context/scripts/verify-delivery.ts) checks these resources in the
actual units and validates JSON examples. The [release workflow](../../../.github/workflows/release.yml)
publishes the complete mapped units. See [Schema coverage](verification-and-gaps.md#ctx-schemas).
