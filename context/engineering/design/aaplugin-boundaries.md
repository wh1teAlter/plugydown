---
schema: plugydown.context.document/v1
id: engineering.aaplugin-boundaries
description: Shared AAPlugin ownership boundaries, prohibited workarounds and the framework investigation procedure, distinct from package-specific Runtime behavior.
kind: decision
domain: engineering
relations:
  requires:
    - engineering
  related:
    - engineering.workspace-and-delivery
    - development-standards
    - package-context.delivery-and-verification
  supersedes:
    - delivery.ownership-boundary
code:
  paths:
    - AGENTS.md
    - package.json
    - pnpm-workspace.yaml
---

<a id="ctx-framework"></a>
# AAPlugin ownership boundaries

[Repository rules](../../../AGENTS.md) define the boundary. Each subpackage is a product, while framework capability belongs to
upstream AAPlugin. The boundary applies to future packages as well as Context.

<a id="ctx-scope"></a>
<a id="ctx-decision"></a>
<a id="ctx-ownership"></a>
## Ownership decision and scope

| Layer | Owner | Plugydown supplies |
|---|---|---|
| Build lifecycle, diagnostics and build transactions | AAPlugin Core | inputs only |
| Command/Skill discovery and conversion | Core + Platform | canonical sources |
| Runtime compilation and delivery | Core | src/runtime and explicit entry declarations |
| Host manifests, paths and naming | Platform | public Contributor inputs, never direct manifest writes |
| Hook wire and handler packaging | official Hooks Extension | src/hooks/<id>/hook.ts |

A package may implement its own business Runtime and public Extensions; that does not transfer ownership of the
builder, renderer or host manifests. Context's knowledge transaction is product logic and is distinct from AAPlugin's
build transaction. The [role Contributors](../../package-context/design/delivery-and-verification.md#ctx-packaging) illustrate the pattern.

<a id="ctx-forbidden"></a>
### Prohibited workarounds

1. No post-build rename, copy, patch or deletion inside dist.
2. No direct writes to Platform-owned manifests.
3. No second renderer or builder.
4. No file-by-file TypeScript delivery or custom Runtime compiler.
5. No legacy ACPlugin compatibility layer.
6. No AAPlugin modification for package-specific business logic.
7. No platform-specific resources through Public copy, which copies to every Platform.
8. No broad test skips in place of missing fixtures.

Platform-neutral schemas, checkers and examples may use Public.
For example, the [Context build inputs](../../../packages/context/aaplugin.config.ts) copy shared resources to all six hosts. Host-specific resources require appropriate Contributor inputs. Release must
select complete AAPlugin output units and preserve hidden directories, permissions and licenses instead of repairing
output after the build. Missing required delivery must fail strict validation or be explicitly declared degraded.

<a id="ctx-rationale"></a>
## Why keep product and framework ownership separate?

Keeping `aaplugin build` as the single builder and confining each subpackage to canonical inputs preserves
byte-reproducible six-platform delivery without parallel renderers, ad hoc compilers, or post-build patching.
The cost is that missing framework features cannot be hidden behind local monkey-patches or forks: they must be
investigated cleanly, proposed upstream only when generally useful, or explicitly declared degraded until resolved.

<a id="ctx-boundary"></a>
<a id="ctx-gaps"></a>
## Boundaries and framework capability gaps

First exhaust clean Extension, Contributor, Public and Runtime combinations. Record an independent investigation in
`.scratch/investigations/`; never hide the gap with monkey-patching, post-processing or a private fork. Raise an upstream
issue only for a general, worthwhile framework capability. Until it is resolved, explicitly state any unavailable
capability rather than silently omitting it.

A product Runtime defect belongs to that package unless evidence establishes a framework gap. Product-specific
filesystem and maintenance rules belong in its package Domain. Context's rules are documented under
[repository paths](../../package-context/design/knowledge-and-safety.md#ctx-safety) and
[scratch ownership](../../package-context/design/transactions-and-recovery.md#ctx-scratch).

<a id="ctx-standards"></a>
### Related repository requirements

Use pnpm workspace/catalog and the sole aaplugin build path; tsc is no-emit only. AAPlugin versions must be exact, and
final product dependencies cannot use file:, outside-repository workspace:, or Git SHA/URL sources. Turborepo and
Changesets are explicitly excluded; the latter has no npm publishing pipeline to drive. Details belong to
[toolchain and dependency policy](workspace-and-delivery.md#ctx-dependencies).

`development-standards` owns Chinese TSDoc, risk-based testing, deterministic output and Git change safety. Host tool or
model preferences must never be presented as Runtime-enforced permissions. Actual host sessions must remain unverified
until executed; automated checks do not establish host behavior.

<a id="ctx-evidence"></a>
## Adoption authority and evidence

This decision is adopted in [AGENTS.md](../../../AGENTS.md) and enforced across workspace configuration in
[package.json](../../../package.json) and [pnpm-workspace.yaml](../../../pnpm-workspace.yaml). See
[Context build inputs](../../../packages/context/aaplugin.config.ts) and
[role Contributors](../../package-context/design/delivery-and-verification.md#ctx-packaging) for the shipped Extension/Contributor pattern.
