---
schema: plugydown.context.document/v1
id: engineering
description: Shared monorepo engineering — workspace and toolchain, AAPlugin ownership, CI/release infrastructure and adding packages. Product implementation belongs to its package Domain.
kind: domain
domain: engineering
relations:
  related:
    - development-standards
    - package-context
  supersedes:
    - delivery
code:
  paths:
    - README.md
    - AGENTS.md
    - package.json
    - pnpm-workspace.yaml
    - .github/workflows/ci.yml
    - .github/workflows/release.yml
---

<a id="ctx-engineering"></a>
# Shared engineering

Plugydown is a monorepo of AI workflow products. Each directory under `packages/` owns a product built with AAPlugin;
framework lifecycle and host rendering belong upstream. This Domain owns infrastructure and boundaries shared by those
products. It does not make `packages/context` internals into a reusable framework.

<a id="ctx-scope"></a>
## Ownership and domain boundaries

Use flat peer Domains. Put each product's implementation and delivery decisions in `package-<directory-name>`.
Put shared tooling in `engineering` and contributor obligations in `development-standards`. Each Domain has a
`domain.md` and may have populated `design/`, `manual/` and `reflections/` directories.
An extra `context/packages/<name>/` layer fails [placement checks](../package-context/design/knowledge-and-safety.md#ctx-placement).
Reserve `requires` for essential reading and `related` for optional context.

<a id="ctx-expansion"></a>
### Current expansion boundary

Workspace discovery and several root commands already cover `packages/*`. The current CI byte comparison and release
workflow explicitly target Context. Adding a workspace package alone does not publish it. The onboarding guide names
the integration work needed to extend those package-specific steps without adding a second builder.

<a id="ctx-tasks"></a>
<a id="ctx-ownership"></a>
## Route by ownership

| Question | Start here | Follow when relevant |
|---|---|---|
| Can I change a dependency or build input? | [Version policy](design/workspace-and-delivery.md#ctx-dependencies) | [Ownership](design/aaplugin-boundaries.md#ctx-ownership) |
| A platform output is missing. Can I patch it? | [Prohibited workarounds](design/aaplugin-boundaries.md#ctx-forbidden) | [Investigate a framework gap](design/aaplugin-boundaries.md#ctx-gaps) |
| What runs locally and in CI? | [Root scripts](design/workspace-and-delivery.md#ctx-scripts) | [Repeated-build comparison](design/workspace-and-delivery.md#ctx-ci) |
| How does a release retry work? | [Branches, tag and dry run](design/workspace-and-delivery.md#ctx-release) | [Context acceptance](../package-context/design/delivery-and-verification.md#ctx-verification) |
| How do I add a product? | [Onboarding steps](manual/adding-a-package.md#ctx-procedure) | [Publication boundary](#ctx-expansion) |
| What must contributors check? | [Development standards](../development-standards/domain.md#ctx-standards) | [Git safety](../development-standards/manual/coding-and-comments.md#ctx-git-safety) |
| How does the Context product work? | [Runtime and maintenance](../package-context/domain.md#ctx-tasks) | [Platform delivery](../package-context/design/delivery-and-verification.md#ctx-packaging) |
