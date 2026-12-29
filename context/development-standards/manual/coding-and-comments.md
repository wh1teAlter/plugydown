---
schema: plugydown.context.document/v1
id: development-standards.coding-and-comments
description: Repository-wide ESM and formatting conventions, the required Chinese TSDoc and business-variable comments, and preservation of user changes under Conventional Commits.
kind: guide
domain: development-standards
relations:
  requires:
    - development-standards
  related:
    - engineering.aaplugin-boundaries
    - development-standards.testing-and-validation
    - development-standards.describe-mechanisms-not-rewritten-values
code:
  paths:
    - AGENTS.md
    - eslint.config.mjs
    - package.json
    - pnpm-workspace.yaml
    - tsconfig.base.json
---

<a id="ctx-coding"></a>
# Coding and comments

Check [the contributor rules](../../../AGENTS.md) before editing. The [ESLint configuration](../../../eslint.config.mjs)
and [shared TypeScript configuration](../../../tsconfig.base.json) enforce only part of this contract.

<a id="ctx-procedure"></a>
## Coding, commenting and change-safety procedure

Apply the toolchain, comment, and Git-safety requirements below to every source file, script, configuration module,
and test helper change across the workspace.

<a id="ctx-tools"></a>
### Code and tooling

Use Node.js 24+ and ESM. Use pnpm workspace/catalog, `@antfu/eslint-config` for lint and formatting, Vitest for tests,
and `tsc --noEmit` for type checks. The root ESLint configuration selects single quotes and no semicolons, disables
additional formatters and excludes Markdown, TOML, YAML, scratch, dependencies and generated `dist/`.

The shared `tsconfig.base.json` uses NodeNext module resolution, strict checking, exact optional property types,
unchecked-index protection, isolated modules and verbatim module syntax. Its noEmit setting keeps type checking out of
delivery generation; package configurations extend the base and select their own source/test inputs.

Do not introduce another builder, Runtime compiler, Turborepo or Changesets. AAPlugin owns delivery rendering;
see [prohibited workarounds](../../engineering/design/aaplugin-boundaries.md#ctx-forbidden) and the
[framework-gap procedure](../../engineering/design/aaplugin-boundaries.md#ctx-gaps).

<a id="ctx-comments"></a>
### Chinese comment contract

The requirements apply to source, scripts, configuration code and test helpers:

- Place Chinese TSDoc before function, method, class, interface, type-alias and enum declarations.
- For public APIs, explain parameters, return values, failure behavior and the calling lifecycle stage. Use parameter
  and return tags where appropriate; a void/never API must still explain that return contract. Internal implementations
  may use one concise line explaining purpose or side effects.
- Document module constants/state and class fields before their declarations. Explain type fields whose units, owner
  or lifecycle are not otherwise clear; distinguish bytes from characters, current evidence from recorded review, and
  temporary ownership from persistent state.
- Add Chinese single-line comments for local variables with independent business meaning. Loop variables, catch
  bindings, simple indices, obvious test actual/expected values and purely syntactic destructuring may be omitted.
- Explain the actual implementation. Do not describe a preference as enforced permission, a successful request as
  successful validation, or source availability as completed semantic review.

Lint passing is not proof that the full prose contract was reviewed. Avoid repeating an identifier in different words;
retain the reason, boundary, unit or lifecycle fact that a reader cannot infer reliably from syntax alone.

For comment-only work, preserve code behavior and test fixtures. Comparing non-comment syntax can detect accidental
edits; it complements type checking and the applicable repository verification gates.

<a id="ctx-git-safety"></a>
### Change safety

Use Conventional Commits. Preserve existing staged and unstaged user changes; do not overwrite them with `reset`,
`checkout` or `clean`. Keep `.scratch/` and `packages/*/dist/` out of version control. Do not modify generated output to
make a test or installation pass.

For a branch with staged work, compare both the index and the working tree before and after the edit.
A successful Context transaction changes files in the working tree. Git staging and committing require their own authority.

<a id="ctx-acceptance"></a>
<a id="ctx-evidence"></a>
## Observable completion and authoritative sources

A change satisfies this guide when `pnpm lint` and `pnpm typecheck` pass without emitting delivery bytes, every new or
modified declaration and business-meaningful local variable meets the Chinese comment contract through direct review
(not lint alone), comment-only edits preserve non-comment syntax and test fixtures, and both the Git index and working
tree retain all unrelated user modifications.

Verify requirements against [AGENTS.md](../../../AGENTS.md), [eslint.config.mjs](../../../eslint.config.mjs),
[tsconfig.base.json](../../../tsconfig.base.json), [package.json](../../../package.json), and
[pnpm-workspace.yaml](../../../pnpm-workspace.yaml). Run the full gate sequence in
[testing and validation](testing-and-validation.md#ctx-procedure) before concluding.
