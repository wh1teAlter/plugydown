---
schema: plugydown.context.document/v1
id: engineering.workspace-and-delivery
description: Root-owned pnpm workspace and exact catalog dependencies, recursive checks, the single AAPlugin build path, and CI/release steps that still explicitly target Context.
kind: architecture
domain: engineering
relations:
  requires:
    - engineering
  related:
    - engineering.aaplugin-boundaries
    - engineering.adding-a-package
    - development-standards.testing-and-validation
    - package-context.delivery-and-verification
code:
  paths:
    - README.md
    - AGENTS.md
    - package.json
    - pnpm-workspace.yaml
    - .github/workflows/ci.yml
    - .github/workflows/release.yml
---

<a id="ctx-workspace"></a>
# Workspace and delivery infrastructure

For new work, check [package discovery](../manual/adding-a-package.md#ctx-procedure), then verify
[CI coverage](#ctx-ci) and [release eligibility](#ctx-release) separately.

<a id="ctx-ownership"></a>
<a id="ctx-dependencies"></a>
## Toolchain and dependency ownership

Development and delivered Runtimes require Node.js 24 or later and ESM. The root `packageManager` pins pnpm;
`pnpm-workspace.yaml` discovers `packages/*` and centralizes versions in its catalog. Packages consume catalog entries
instead of inventing parallel version declarations. Do not use npm/yarn, Turborepo or Changesets.

AAPlugin kit, Platforms and Extensions must use exact registry versions. This applies to both stable and prerelease versions.
A range could silently change the builder and therefore the delivered bytes. Upgrades are explicit reviewed changes.
The current catalog also pins tooling exactly, uses manual catalog mode and removes unused catalog entries. Read the
[catalog](../../../pnpm-workspace.yaml) for current versions. Final product dependencies cannot use `file:`, outside-repository `workspace:`, or Git
SHA/URL sources.

<a id="ctx-mechanism"></a>
<a id="ctx-scripts"></a>
## Root commands

`lint` runs root ESLint. `typecheck`, `test`, `build`, `validate`, `inspect` and `verify:delivery` delegate with
`pnpm -r --if-present run <name>`. A new package participates by supplying the appropriate scripts; `--if-present`
does not prove that every package implemented every required gate. Root `dev` currently selects `@plugydown/context`.

`pnpm check` runs only `lint`, `typecheck`, `test` and `build`. The remaining `validate`, `inspect` and
`verify:delivery` gates are explicit; see
[the full gate sequence](../../development-standards/manual/testing-and-validation.md#ctx-procedure). `tsc --noEmit`
checks types and must never produce delivery bytes. AAPlugin is the only builder, and no step may patch its output
afterward.

<a id="ctx-ci"></a>
## CI and reproducibility

[ci.yml](../../../.github/workflows/ci.yml) runs on pushes to `main`/`dev`, pull requests and workflow calls. It
installs the pinned pnpm and Node 24, runs `pnpm install --frozen-lockfile`, then executes `pnpm lint`,
`pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm validate`, the repeated-build snapshot comparison, and
`pnpm verify:delivery` without model calls. There is no Node version matrix or publication step in CI.

CI does **not** run root recursive `pnpm inspect` (`pnpm -r --if-present run inspect`): it invokes
`pnpm --silent --filter @plugydown/context run inspect` solely inside the Context-specific repeated-build snapshot
step alongside `node packages/context/scripts/verify-delivery.ts --snapshot`. That step compares relative paths,
SHA-256 bytes, permissions and the inspect report across two builds, including hidden files. Root recursive commands
can discover another package, but both this filtered inspect/snapshot comparison and any new package's `inspect`
coverage must be extended explicitly when another package gains delivery output.

<a id="ctx-release"></a>
## Publication is currently Context-specific

[release.yml](../../../.github/workflows/release.yml) is manually dispatched on `main`, serialized by a release
concurrency group, and has `prepare`, `verify` and `publish` jobs. `prepare` reads Context's package version and
refuses an existing `context--v<version>` tag. `verify` reuses CI at the selected commit. `publish` builds, reads
Context's delivery map, writes complete output units to the six `release-<platform>` branches, then creates the tag
and GitHub Release.

Branches are published before the tag so an interrupted release can be retried; a branch already containing the same
build is skipped. `dry_run` builds and reports without pushes, tags or Releases. Hidden directories, executable modes
and licenses are preserved. Root and Context are private packages; there is no npm publishing pipeline.

A future product needs an explicit release target, namespace and complete-unit mapping. Existing Context release
branches must not be reused as if the workflow already multiplexed products. Package-specific installation and host
acceptance remain with that package's knowledge, as in
[Context host acceptance](../../package-context/design/delivery-and-verification.md#ctx-verification).

<a id="ctx-invariants"></a>
## Cross-workflow invariants

- `--if-present` silently skips missing package scripts, and CI does not run recursive `pnpm inspect`; adding a
  deliverable package requires implementing its own scripts and extending both the repeated-build snapshot step and a
  separate release workflow/namespace.
- Publishing release branches before creating the tag keeps interrupted releases idempotent while preserving hidden
  directories, executable modes, and adjacent licenses.

<a id="ctx-evidence"></a>
## Verification

Check exact catalog pins and manual catalog mode in [pnpm-workspace.yaml](../../../pnpm-workspace.yaml), root script
delegation in [package.json](../../../package.json), the two-build `diff` (`verify-delivery.ts --snapshot` + filtered
`@plugydown/context` `inspect`) in [ci.yml](../../../.github/workflows/ci.yml), and pre-tag branch publishing plus
`dry_run` handling in [release.yml](../../../.github/workflows/release.yml).
