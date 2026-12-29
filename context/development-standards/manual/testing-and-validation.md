---
schema: plugydown.context.document/v1
id: development-standards.testing-and-validation
description: Shared validation sequence, risk-based failure and recovery coverage, offline/model-free tests, deterministic artifacts and the separation of automated checks from actual host acceptance.
kind: guide
domain: development-standards
relations:
  requires:
    - development-standards
  related:
    - engineering.workspace-and-delivery
    - package-context.delivery-and-verification
code:
  paths:
    - AGENTS.md
    - package.json
    - .github/workflows/ci.yml
---

<a id="ctx-checks"></a>
# Testing and validation

Run the [repository gates](../../../AGENTS.md) offline and without model calls, covering high-risk failure paths,
deterministic outputs, and only executed verification evidence.

<a id="ctx-procedure"></a>
## Required gate sequence

Run the repository gates from the workspace root in this order:

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm validate
pnpm inspect
pnpm verify:delivery
```

`pnpm check` covers only the first four. Type checking must not emit delivery bytes; the build path is AAPlugin.
Recursive scripts skip missing package scripts, so package onboarding must explicitly provide the applicable checks.

<a id="ctx-risks"></a>
## Test risks, not just happy paths

Add tests according to feature risk. The repository names transaction failures and fault injection, recovery outcomes,
concurrent access, path-safety refusals, and cursor returns on budget exhaustion as required high-risk coverage.
For a transactional product, distinguish completed candidate, restored original and inability to identify a trusted
copy; preserve conflicting copies when recovery cannot choose safely. Do not replace missing fixtures with broad skips.

Routine tests and CI are offline and invoke no models. Tests must not depend on ambient time, randomness, machine paths
or environment values. Isolated temporary fixtures and fixed inputs may exercise these boundaries without letting the
machine's ambient state determine expected behavior. A pass establishes the assertions executed, not unmeasured coverage.

For a bounded result, test both outcomes. If an item fits but the next one does not, the cursor must advance.
If the first complete item cannot fit, require an actionable failure and no stalled cursor.
The [section tests](../../../packages/context/tests/runtime/sections.test.ts) exercise both cases.

<a id="ctx-reproducibility"></a>
## Deterministic delivery

Generated files and reports must not contain timestamps, absolute or temporary paths, environment values or credentials.
Compare two consecutive builds for artifact bytes and reports; preserve hidden directories, permissions and licenses.
AAPlugin dependencies are exact catalog versions because silently changing the builder would invalidate byte-equivalence
assumptions. Follow the [CI comparison](../../../.github/workflows/ci.yml).
The [Context procedure](../../package-context/design/delivery-and-verification.md#ctx-verification) shows how to reproduce
it locally.

<a id="ctx-acceptance"></a>
<a id="ctx-evidence"></a>
<a id="ctx-reporting"></a>
## Observable completion, verification and honest reporting

Automated validation is complete only after all seven gates succeed offline, consecutive builds match in bytes,
permissions, and inspect reports per [ci.yml](../../../.github/workflows/ci.yml), and every newly added risk boundary
is covered by deterministic negative assertions (for example, progressing vs `BUDGET_TOO_SMALL` cursor bounds in
[sections.test.ts](../../../packages/context/tests/runtime/sections.test.ts) and root gate definitions in
[package.json](../../../package.json)).

Distinguish automated schema/layout checks, execution of a built Node Runtime, simulated host callbacks and actual host
sessions. None substitutes for the next. Record unsupported or unexecuted host behavior explicitly; tool/model
preferences must not be described as enforced Runtime permissions. For Context's actual acceptance procedures and
current gaps, use [host acceptance](../../package-context/design/delivery-and-verification.md#ctx-verification) and
[verification limits](../../package-context/design/delivery-and-verification.md#ctx-verification).
