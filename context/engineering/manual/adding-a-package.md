---
schema: plugydown.context.document/v1
id: engineering.adding-a-package
description: How to add a product under packages/ and a matching package Domain, including shared catalog use and the CI/release integration that workspace discovery does not provide automatically.
kind: guide
domain: engineering
relations:
  requires:
    - engineering.workspace-and-delivery
    - engineering.aaplugin-boundaries
  related:
    - development-standards.coding-and-comments
    - development-standards.testing-and-validation
code:
  paths:
    - README.md
    - AGENTS.md
    - package.json
    - pnpm-workspace.yaml
    - .github/workflows/ci.yml
    - .github/workflows/release.yml
---

<a id="ctx-onboarding"></a>
# Adding a package

Use this procedure when introducing a new product package under `packages/<name>` and its matching `package-<name>`
Domain so it integrates cleanly with the shared catalog, AAPlugin boundaries, CI checks, and release namespace.

<a id="ctx-procedure"></a>
## Onboarding steps

1. Create the product in `packages/<name>` with its own package identity, ESM configuration and Node 24+ requirement.
   Add it to the [root inventory](../../../README.md). Workspace discovery already covers the directory pattern.
2. Reuse the [workspace catalog](../../../pnpm-workspace.yaml). Any new AAPlugin dependency must have an exact catalog
   version. Keep the product implementation in its package; do not copy Context's Runtime or turn it into an implicit
   shared framework.
3. Declare canonical AAPlugin inputs, the Platforms actually supported, any explicit unique Runtime entry and official
   Hook handlers. Use public Extension/Contributor contracts for package-specific integration. Do not write manifests
   or post-process `dist/`.
4. Supply package scripts so root recursive gates include it. Add risk-appropriate offline tests and a complete-unit
   delivery check. Extend the [CI comparison](../design/workspace-and-delivery.md#ctx-ci) for this output.
5. If publication is needed, extend the [release workflow](../../../.github/workflows/release.yml) or provide a
   package-specific one with its own namespace. Merely placing the package in the workspace does not change the
   Context-only version/tag/map assumptions in `release.yml`.
6. Through an authorized Context transaction, create `context/package-<name>/domain.md`. Its id and domain are
   `package-<name>`; child IDs begin with that prefix. Add only the populated standard category directories.
7. Keep implementation and acceptance documents in that package Domain. Link shared tooling to `engineering`, and
   coding/testing requirements to `development-standards`. A genuinely new shared contract belongs in a shared Domain
   once; do not duplicate it in every package.
8. Validate graph relations, document placement and source declarations before committing the candidate. Cite real
   tracked source paths such as `packages/<name>/src/**`, not generated or ignored output. Keep descriptions useful
   for selecting a small reading frontier. Link task questions to stable addresses in the owning Documents.
   Keep branches and evidence beside the rule. See
   [writing guidance](../../package-context/design/knowledge-and-safety.md#ctx-spec2).

<a id="ctx-acceptance"></a>
<a id="ctx-evidence"></a>
## Observable completion and verification

Onboarding is complete when:

- exact AAPlugin dependency pins exist in [pnpm-workspace.yaml](../../../pnpm-workspace.yaml) with no `file:` or Git
  URL references;
- root recursive gates in [package.json](../../../package.json) execute the new package's scripts and
  [ci.yml](../../../.github/workflows/ci.yml) compares repeated-build bytes/modes and inspect reports for its delivery
  output;
- any release target uses an explicit namespace and unit map in [release.yml](../../../.github/workflows/release.yml)
  rather than reusing Context's branches; and
- `graph.validate` passes on the new `package-<name>` Domain.

The package Domain is a routing boundary, not proof that every file or capability has been reviewed. Record host
acceptance separately from automated checks and declare unsupported delivery capabilities explicitly.
