---
schema: plugydown.context.document/v1
id: package-context.build-and-acceptance
description: Operator gates for six-platform delivery, repeated-build bytes and modes, mapped Git publishing, and separate real-host acceptance.
kind: guide
domain: package-context
relations:
  requires:
    - package-context
  related:
    - package-context.verification-and-gaps
    - package-context.packaging
  supersedes:
    - delivery.build-and-acceptance
code:
  paths:
    - package.json
    - packages/context/package.json
    - packages/context/vitest.config.ts
    - packages/context/delivery.json
    - packages/context/scripts/verify-delivery.ts
    - packages/context/README.md
    - packages/context/host-validation.md
    - AGENTS.md
    - .github/workflows/ci.yml
    - .github/workflows/release.yml
    - packages/context/prompts.md
    - packages/context/scripts/prompts.ts
    - packages/context/tests/delivery/prompts.test.ts
    - packages/context/public/integrations/sections-demo.mjs
    - packages/context/sections.md
---

<a id="ctx-acceptance"></a>
# Build and acceptance

Use Node.js 24 or later and the root-pinned pnpm. Install with `pnpm install --frozen-lockfile`.
For why each check matters, see [the verification boundaries](../design/verification-and-gaps.md#ctx-limits).
Use the [packaging contract](../design/packaging.md#ctx-configuration) to locate the complete release unit.

<a id="ctx-gates"></a>
## The gates

Run the [required gates](../../../AGENTS.md) in order.

```
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm validate
pnpm inspect
pnpm verify:delivery
```

`pnpm check` is `lint && typecheck && test && build`. If you use it, still run `validate`, `inspect`, and
`verify:delivery` afterwards.

Root `lint` is `eslint .`. `typecheck`, `test`, `build`, `validate`, `inspect`, and `verify:delivery` fan out with
`pnpm -r --if-present run <name>`. The package `@plugydown/context` supplies `typecheck` (`tsc --noEmit`), `test`
(`vitest run`), `dev`/`build`/`validate`/`inspect` via aaplugin, and the read-only delivery verifier.

| Command | Operator meaning of failure |
|---|---|
| `pnpm lint` | format or lint (`eslint`) |
| `pnpm typecheck` | types (`tsc --noEmit`; it cannot emit) |
| `pnpm test` | a Runtime or delivery assertion failed within the recursive `tests/**/*.test.ts` include |
| `pnpm build` | `aaplugin build` refused the package. It is the only emitter |
| `pnpm validate` | plugin/package shape (`aaplugin validate`) |
| `pnpm inspect` | inspect of the built package (`aaplugin inspect --json`) |
| `pnpm verify:delivery` | a mapped release unit, Runtime/license, role/Skill path, or shipped Runtime response failed verification |

`packages/context/vitest.config.ts` collects nested test files through `tests/**/*.test.ts` and leaves coverage
disabled. Passing tests establish those assertions, not a branch-coverage or real-host acceptance claim.

<a id="ctx-compare-builds"></a>
## Compare consecutive builds

Byte and mode equivalence is an acceptance criterion. Capture the following output after each of two consecutive
`pnpm build` invocations and diff the captures:

```sh
node packages/context/scripts/verify-delivery.ts --snapshot
pnpm --silent --filter @plugydown/context run inspect
```

The snapshot includes relative paths, SHA-256, and modes for all `dist/` files, including hidden directories. The
inspect output covers the report. A mismatch is a product failure. Generated output must not include timestamps,
absolute or temporary paths, environment values, or credentials.

CI runs this for you on pushes to `main` and `dev` and on pull requests, and as the first stage of a release: the gates
up to `validate`, then the repeated-build comparison, then `verify:delivery`. The verifier executes the mapped
Runtime for every Platform with a separate business repository as cwd and requires an absent-Context response.
The [verifier](../../../packages/context/scripts/verify-delivery.ts) also checks Runtime mode `0755`, licenses,
role links and bodies, schema bytes, the shipped integrations, references and JSON examples. Do not substitute
checking only marketplace directories: OpenCode and Pi deliver workspace and package units.

<a id="ctx-prompt-cost"></a>
## How much prompt material does a task require?

After building, run `pnpm --silent --filter @plugydown/context run bench:prompts`.
The [measurement](../../../packages/context/scripts/prompts.ts) reads the mapped installation for each host.
Compare core, start and the relevant required route. Deep estimates add the role guide, index, Investigator
and the Recorder where applicable. Each file counts once including its host metadata.

Use [the method and baseline](../../../packages/context/prompts.md) to interpret the results.
Optional branches, user messages, Runtime replies and repeated injections can change actual cost.
Check [behavior separately](../design/verification-and-gaps.md#ctx-prompt-tests).

<a id="ctx-publish"></a>
## Publishing

To publish, bump the version in `packages/context/package.json`, merge to `main`, then run the release workflow by hand
(a dry run is available). It reuses CI, selects complete units through `packages/context/delivery.json`, publishes
`release-<platform>` branches, then creates `context--v<version>` and the GitHub Release. Preserve output bytes,
modes, hidden directories, and licenses; do not patch `dist/` to make installation work. Check the [release retry rules](../../engineering/design/workspace-and-delivery.md#ctx-release) for partial publication.

Consumers should pin a verified publication revision and corresponding digest, resolve Codex's plugin path
from the marketplace and update the complete installation. Refresh hook trust where applicable.
Use the [package instructions](../../../packages/context/README.md) for CI and client rollout.
A plugin update alone never starts a content upgrade.

<a id="ctx-examples"></a>
## How do I reproduce the upgrade and retrieval checks?

After building, run `pnpm --filter @plugydown/context bench:sections` at the repository root.
The [shipped demo](../../../packages/context/public/integrations/sections-demo.mjs) runs the actual Node CLI
in isolated synthetic repositories. It supplies fixed role decisions and Git evidence.
Compare total response bytes, estimated tokens, call counts, repeated elapsed times and required facts separately.
A smaller response can require more calls. Read the [experiment design](../../../packages/context/sections.md).

For a read-only check, run `node "$UNIT/integrations/sections.mjs"` from the target repository root.
Set UNIT to the installed directory containing integrations. Append explicitly selected external Markdown paths
as needed. Link errors fail the check, while structural suggestions alone are advisory.
Keep existing confirmation gates in place. No model session is exercised by either command.

<a id="ctx-host-sessions"></a>
## Real-host acceptance

After the automated gates, use [the README](../../../packages/context/README.md) for each host's complete-unit installation and
[the host checklist](../../../packages/context/host-validation.md) for acceptance in a disposable business Git repository. Keep Node 24+ on PATH.
OpenCode merges `.opencode/`, `schemas/` and `integrations/` with existing repository configuration, and Pi can install its Git
package ref. Treat Antigravity CLI evidence as specific to that client.

Record host version and installation source, confirm workflow discovery, resolve the actual Skill/Runtime/index paths,
and send `repository.inspect` from business cwd. Exercise the native Agent or inline role indicated by the index, then
explicitly run Init through candidate, validation, review, approval, and commit. Restart the host to check the Hook
hint, including OpenCode deduplication and Pi's lack of an unsolicited new turn.

For the current confirmation model, exercise explicit legacy migration, source-unavailable recovery in a candidate,
confirmation.check with full pagination, and an Update that confirms accurate prose without editing it. Rebase should
preserve exact input matches and leave a third content combination unmatched. Test discovery for current, legacy and
incomplete Context directories. A business CI adapter must explicitly select its confirmation policy and validate the
new envelope; a plugin upgrade alone does not update that adapter.

The source host-validation checklist records the full real-host matrix as unexecuted. Record only scenarios actually
performed; schema checks, direct Node execution and simulated callbacks do not establish every host lifecycle behavior.

For Codex, separately check the marketplace source, installed files, hook trust, actual process event and
model-visible startup data from a subdirectory. For the recommended architecture, ask for a no-write preview
first. Then exercise a scoped authorized Update, a second preview and an ordinary incremental edit.
Report these separately from the [offline example](#ctx-examples).
