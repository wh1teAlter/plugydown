---
schema: plugydown.context.document/v1
id: development-standards
description: Repository-wide development guide — cross-package Chinese TSDoc, code and dependency conventions, safe Git changes, risk-based offline tests, deterministic output and honest validation claims.
kind: domain
domain: development-standards
relations:
  related:
    - engineering
code:
  paths:
    - AGENTS.md
    - eslint.config.mjs
    - package.json
---

<a id="ctx-standards"></a>
# Development standards

Cross-package contributor standards for Plugydown; start with [the repository rules](../../AGENTS.md) before changing any package.

<a id="ctx-scope"></a>
## Ownership and exclusions

This Domain owns repository-wide contributor obligations that apply across every package: coding and comment contracts,
safe Git practices, risk-based offline testing, deterministic artifacts, and honest validation claims.
[ESLint](../../eslint.config.mjs) and [root scripts](../../package.json) enforce only part of these rules.
Use [Engineering](../engineering/domain.md#ctx-ownership) for workspace, catalog, AAPlugin ownership, CI, and release machinery.
A product's protocol, roles, and acceptance evidence belong in its own `package-<name>` Domain, such as
[Context](../package-context/domain.md#ctx-scope).

<a id="ctx-repo-guide"></a>
## Repository development principles

- **Toolchain and dependencies:** Use Node.js 24+, ESM, pnpm workspace/catalog, `@antfu/eslint-config`, Vitest, and
  `tsc --noEmit`; AAPlugin is the sole builder with exact catalog versions, and Turborepo and Changesets are excluded
  ([code and tooling](manual/coding-and-comments.md#ctx-tools), [dependency policy](../engineering/design/workspace-and-delivery.md#ctx-dependencies),
  [prohibited workarounds](../engineering/design/aaplugin-boundaries.md#ctx-forbidden)).
- **Comments and Git safety:** Write Chinese TSDoc and business-variable comments that match actual implementation,
  use Conventional Commits, preserve existing staged/unstaged user work without `reset`/`checkout`/`clean`, and keep
  `.scratch/` and `packages/*/dist/` out of Git ([comments](manual/coding-and-comments.md#ctx-comments),
  [change safety](manual/coding-and-comments.md#ctx-git-safety)).
- **High-risk testing and determinism:** Keep routine tests and CI offline and model-free; cover transaction faults,
  recovery outcomes, concurrency, path refusals, and bounded cursors; verify consecutive-build byte/mode equivalence
  without timestamps, machine paths, environment values, or credentials ([risk coverage](manual/testing-and-validation.md#ctx-risks),
  [reproducibility](manual/testing-and-validation.md#ctx-reproducibility)).
- **Honest verification and durable prose:** Run all seven root gates in order, keep automated checks distinct from
  unexecuted host sessions, and describe mechanisms rather than reciting values rewritten by automation
  ([required gates](manual/testing-and-validation.md#ctx-procedure), [reporting](manual/testing-and-validation.md#ctx-reporting),
  [mechanism rule](reflections/describe-mechanisms-not-rewritten-values.md#ctx-correction)).

<a id="ctx-tasks"></a>
## Route by task

| What am I changing? | Open first | Check before finishing |
|---|---|---|
| TypeScript, scripts or test helpers | [Toolchain](manual/coding-and-comments.md#ctx-tools) | [Chinese TSDoc and local comments](manual/coding-and-comments.md#ctx-comments) |
| A checkout with local work | [Preserve staged and unstaged changes](manual/coding-and-comments.md#ctx-git-safety) | [Report only executed checks](manual/testing-and-validation.md#ctx-reporting) |
| A failure path, cursor or filesystem boundary | [Risk and counterexamples](manual/testing-and-validation.md#ctx-risks) | [Required gates](manual/testing-and-validation.md#ctx-procedure) |
| A distributed artifact | [Reproducibility](manual/testing-and-validation.md#ctx-reproducibility) | [What CI compares](../engineering/design/workspace-and-delivery.md#ctx-ci) |
| Documentation after a version bump | [Replace the recital with the mechanism](reflections/describe-mechanisms-not-rewritten-values.md#ctx-correction) | [When a literal matters](reflections/describe-mechanisms-not-rewritten-values.md#ctx-exceptions) |
