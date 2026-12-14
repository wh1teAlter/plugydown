---
schema: plugydown.context.document/v1
id: development-standards
description: Cross-package development requirements — Chinese TSDoc, code and dependency conventions, safe Git changes, risk-based offline tests, deterministic output and honest validation claims.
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

Start with [the repository rules](../../AGENTS.md). They apply to every package. ESLint and root scripts check
only part of them. Use [Engineering](../engineering/domain.md#ctx-ownership) for the machinery that runs the checks.
A product's protocol, roles and acceptance evidence belong in its own `package-<name>` Domain.

| What am I changing? | Open first | Check before finishing |
|---|---|---|
| TypeScript, scripts or test helpers | [Toolchain](manual/coding-and-comments.md#ctx-tools) | [Chinese TSDoc and local comments](manual/coding-and-comments.md#ctx-comments) |
| A checkout with local work | [Preserve staged and unstaged changes](manual/coding-and-comments.md#ctx-git-safety) | [Report only executed checks](manual/testing-and-validation.md#ctx-reporting) |
| A failure path, cursor or filesystem boundary | [Risk and counterexamples](manual/testing-and-validation.md#ctx-risks) | [Required gates](manual/testing-and-validation.md#ctx-checks) |
| A distributed artifact | [Reproducibility](manual/testing-and-validation.md#ctx-reproducibility) | [What CI compares](../engineering/design/workspace-and-delivery.md#ctx-ci) |
| Documentation after a version bump | [Replace the recital with the mechanism](reflections/describe-mechanisms-not-rewritten-values.md#ctx-correction) | [When a literal matters](reflections/describe-mechanisms-not-rewritten-values.md#ctx-exceptions) |
