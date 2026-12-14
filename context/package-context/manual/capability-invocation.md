---
schema: plugydown.context.document/v1
id: package-context.capability-invocation
description: How each host locates the shared private Runtime and role index, per-capability inputs, the Git-evidence leaf, and transport versus Runtime status.
kind: reference
domain: package-context
relations:
  requires:
    - package-context
  related:
    - package-context.wire-contract
    - package-context.budgets-and-cursors
  supersedes:
    - runtime-protocol.capability-invocation
code:
  paths:
    - packages/context/src/runtime/cli.ts
    - packages/context/src/runtime/protocol.ts
    - packages/context/src/runtime/handler.ts
    - packages/context/src/runtime/queries.ts
    - packages/context/src/runtime/repository.ts
    - packages/context/src/skills/context/references/runtime.md
    - packages/context/aaplugin.config.ts
    - packages/context/README.md
    - packages/context/extension/internal-roles.ts
    - packages/context/src/skills/context/SKILL.md
    - packages/context/src/skills/context/references/reading.md
    - packages/context/src/skills/context/references/upgrade.md
    - packages/context/src/skills/context/references/examples.md
    - packages/context/src/skills/context/references/transaction.md
    - packages/context/src/skills/context/references/recovery.md
    - packages/context/src/skills/context/references/audit.md
    - packages/context/src/commands/update.md
    - packages/context/tests/runtime/upgrade.test.ts
---

<a id="ctx-invoke"></a>
# Capability invocation

Run the private Node ESM Runtime from the business repository. [cli.ts](../../../packages/context/src/runtime/cli.ts)
accepts one JSON request on stdin and emits one JSON response on stdout.
[handleRequest](../../../packages/context/src/runtime/handler.ts) dispatches validated inputs.
Locate the installation with [Runtime](../../../packages/context/src/skills/context/references/runtime.md).
Consult [wire examples](../../../packages/context/src/skills/context/references/examples.md) only when useful.
Use the [reading guide](../../../packages/context/src/skills/context/references/reading.md) for selectors, budgets and evidence.
Check [response legality](../design/wire-contract.md#ctx-statuses),
[serialization](../design/determinism.md#ctx-json) and [outcomes](../design/outcomes-and-recovery.md#ctx-outcomes)
before interpreting a result.

<a id="ctx-locate"></a>
## Locate the executable

From the directory of the loaded Context `SKILL.md`, resolve `../../runtime/context/main.mjs`. The target must be a
regular, non-symlink file inside the complete installed delivery unit. Use Node.js 24 or later as `node` on PATH and
start it with the business repository root as `cwd`. **Do not pass the repository root in JSON** — `cli.ts` uses
`process.cwd()`.

| Host | Path source |
|---|---|
| Claude Code, Codex, Cursor, Pi | the loaded Skill's source directory |
| Antigravity | Use the Skill directory or the shared plugin installation. For CLI discovery use `agy plugin list --json` |
| OpenCode | the actual business repository root, then `.opencode/runtime/context/main.mjs` |

OpenCode places its Skills and Runtime together under `.opencode/`, so the same Skill-relative path still works.
Other hosts keep Runtime under the installation's `runtime/`. Do not assume Hook variables expand in Skill text or
an arbitrary shell. Keep the complete delivery unit, including Skills, Runtime, role resources, and licenses;
copying a Skill alone breaks these relative references.

`aaplugin.config.ts` explicitly declares only `runtime.entries.context`, targeting `cli.ts`. Other top-level Runtime
files are helpers, not executable entries. The key must never be `agents`: that sibling directory is reserved for
the role index and private resources.

Before invoking an Internal Role, read `../../runtime/agents/index.md` relative to the Skill. Claude Code, Cursor,
Antigravity and OpenCode use native role definitions. Codex and Pi read the linked private Markdown and execute the
Brief inline. Inline authorship and review are distinct roles but not independently executed Agents. Follow the
index's model/tool guidance and the Brief's write scope; native tool configuration does not enforce candidate-only
filesystem access or general network isolation. The Main Assistant retains final approval.

Every request carries `protocol: 'plugydown.context.runtime'`, `format: 1`, a `capability`, and `input`. Confirm both exit status
and stdout shape. Shipped `runtime.schema.json` describes the wire shape, and the [fixture](../../../packages/context/tests/runtime/fixture.ts)
checks the requests and responses exercised through it. Runtime also checks semantic constraints.

<a id="ctx-transport"></a>
## Transport versus Runtime

These envelopes are disjoint. A caller that inspects only `status` will misread a malformed request as a knowledge
failure.

| Kind | Shape | Exit |
|---|---|---|
| Runtime response | `{protocol, format, capability, status, data?, cursor?, diagnostics?}` | 0 |
| Transport failure | `{transport:'plugydown.context.runtime.transport', format:1, status:'failed', diagnostics}` | 1 |

Only two codes reach the transport envelope: `REQUEST_SIZE_EXCEEDED` (stdin over 1 MiB) and `TRANSPORT_INVALID` (stdin
is not strict UTF-8, JSON that never parsed, or an unexpected non-`RuntimeFault` exception while handling the request).
Expected product failures use the Runtime envelope, with the status required by their failed, continuable or recovery
outcome. Transport failure is **not** a Runtime status.

<a id="ctx-capabilities"></a>
## Closed capability set

Choose the operation from the [closed wire table](../design/wire-contract.md#ctx-capabilities).
Only transaction requests carry an action. Follow [negotiation](#ctx-negotiate) before requesting an extension.

| Goal | Call |
|---|---|
| Discover or read knowledge | repository.inspect, frontier.query, document.outline, section.read and section.references |
| Check structure, exact matches or retention | graph.validate, confirmation.check or confirmation.retention, respectively |
| Investigate impact, growth or feedback | delta.compute, growth.measure or feedback.match |
| Inventory or compare a reorganization | upgrade.preview |
| Stage, validate, commit or resume a write | transaction with the matching action |

Depth 1 disallows requiresClosure. Depths 2 and 3 require a selector. With depth 3, only explicitly named
documentIds receive normalized bodies. For a strict older peer keep its existing shapes unchanged.

<a id="ctx-negotiate"></a>
## Can this installation serve sections?

Run ordinary `repository.inspect` first. Resolve any active run before writing. For ready Context send
one standalone probe. Each fenced JSON block is a separate request.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","input":{"capabilities":true}}
```

| Observed response | Action |
|---|---|
| data.capabilities.sections equals 1 | Use native outlines, reads and references after routing and required reading |
| data.capabilities.upgradePreview equals 1 | Use [the scoped preview](#ctx-upgrade) for structural maintenance |
| The exact probe alone returns a single REQUEST_FIELD_UNKNOWN | Keep the original frontier flow, and upgrade the complete installation before structural checks |
| Other errors, invalid status or changed checkout | Diagnose or refresh. Do not guess support or suppress the failure |

For example, after L1 routing, domain.md and L2 prerequisites, read the budget decision here by stable name.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"section.read","input":{"documentId":"package-context.budgets-and-cursors","anchors":["ctx-whole-items"]}}
```

If the name is unknown, request `document.outline` with documentId first. Use its snapshotFingerprint with
sectionIds or anchors in subsequent reads and references. Keep cross-document contextFingerprint consistent.
Check [the compatibility tests](../../../packages/context/tests/runtime/upgrade.test.ts).

<a id="ctx-upgrade"></a>
## How do I reorganize existing Context safely?

Start with [inspection and negotiation](#ctx-negotiate). For absent Context propose Init. For invalid Context
stop and diagnose. For legacy, obtain explicit migration authorization and preserve the Markdown bytes before
planning a separate content Update.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"upgrade.preview","input":{"scope":{"kind":"domains","ids":["package-context"]}}}
```

1. Read every page and inspect the full original Documents, sources, prerequisites, exceptions and callers.
   Name any external Markdown files explicitly. Present what to keep or change, why, at what reading cost,
   and which evidence is missing. Preview alone never authorizes writes.
2. Recompute for the authorized selection. Check snapshotFingerprint again before Update. Use Deep for
   structural application. Bind external files in evidencePaths. Omit confirmedDocumentIds.
3. One Recorder edits [only the official candidate](../design/scope-authorization.md#ctx-upgrade).
   Compare it using the same preview input plus runId. Use destination rows to map every changed old section
   to one or more candidate addresses in decisions. Report partial coverage, conflicting evidence or unresolved links.
4. Extract any authorized dry-run diff before validate cleans that run. Recreate and revalidate the real candidate.
   Check the bound plans again after validation. Compare candidateFingerprint, actual changes and sources.
   Present material changes and obtain any needed decisions before [review and approval](../design/roles-and-briefs.md#ctx-review).
5. Recheck the committed graph, confirmations and links. Skip unchanged work. For interruptions use
   [resume](../design/outcomes-and-recovery.md#ctx-resume). For reversal after success use a newly reviewed Update.

Use the [upgrade guide](../../../packages/context/src/skills/context/references/upgrade.md) for the read-only plan.
A preview cannot collect a Git evidence leaf, stage a dry run or advance an active transaction.
For authorized application follow [Update](../../../packages/context/src/commands/update.md) and
[Transaction](../../../packages/context/src/skills/context/references/transaction.md).
Workflow mappings remain review material outside the knowledge tree.

<a id="ctx-paging"></a>
## Paging

Send budget and cursor at the top level. Graph validation, confirmation retention and transactions reject both.
For other reads use [the published limits](../design/budgets-and-cursors.md#ctx-limits).
Continue an incomplete page with the same inputs. A stale plan or snapshot means the consumer must start again.
Never certify whole-repository CI coverage from a single partial page.

<a id="ctx-scope"></a>
## Scope

Exactly one of:

| Kind | Shape |
|---|---|
| `repository` | `{kind:'repository'}` |
| `domains` | `{kind:'domains', ids:[…]}` |
| `documents` | `{kind:'documents', ids:[…]}` |
| `paths` | `{kind:'paths', paths:[…]}` |

Transaction and confirmation scopes can select paths. An in-place upgrade accepts only the first three scopes.
A selection for reading does not authorize changes. Check [scope resolution](../design/scope-authorization.md#ctx-grants).

<a id="ctx-git-evidence"></a>
## Git evidence leaf

Runtime never executes Git. Collect fixed HEAD and porcelain bytes in a uniquely owned
[Git evidence leaf](../design/git-evidence.md#ctx-evidence-files) under `.scratch/evidence/<id>/`.

```text
head.txt, mid-operation.json, status.bin, diff.bin?, comparison.json?
```

Use git rev-parse HEAD and git status --porcelain=v2 --branch -z --untracked-files=all. The untracked flag prevents a
collapsed `? dir/` result, which Runtime rejects. Check the actual Git operation state, writing exactly {"active":false}
or {"active":true,"kind":"merge|rebase|cherry-pick|revert|bisect"}, with one valid kind rather than the displayed alternatives.

Historical comparison is optional. Fix full base/head IDs, then collect git diff --name-status -z <base> <head>. Pair the
raw diff.bin with comparison.json containing exactly kind: two-tree, base and head; head must equal head.txt. Resolve
merge-base explicitly if it is the desired base. Recheck HEAD and operation state after collection; recollect if moved.

The two .bin files must not be line-split, trimmed or rewritten. Without diff/comparison, Delta reports
historyCoverage: not_provided, not "no changes". Confirmation matching needs no historical baseline or Git object access.

<a id="ctx-transactions"></a>
## Transaction actions

| Action | Input |
|---|---|
| `begin` | `command`, `mode`, `dryRun`, `scope`, `gitEvidencePath`, `evidencePaths`; may add `confirmedDocumentIds` or command-required `migrationStrategy` |
| `validate` | `runId` |
| `resume` | `runId`; may add `disposition: continue\|abandon` |
| `commit` | `runId` plus `approval: {approved:true, candidateFingerprint, sourceEvidenceFingerprint, summary}` |

Pass confirmedDocumentIds only for existing authorized Documents actually reviewed and still accurate. Update can
create their new confirmations without changing Markdown. Unlisted, unedited Documents receive no automatic new record;
being in scope is not semantic approval. A listed Document may still be edited if review uncovers a mistake.

Init, Prune, Migrate and Compact require Deep. Init, Migrate and Compact require repository scope.
Migrate requires an explicit import-trusted or reconfirm strategy. No Recorder edits its candidate.
Supply evidencePaths even when empty. Normal validation reads all candidate source declarations.
An ordinary Update can begin with unavailable sources and correct their declarations in its candidate.

Ordinary validation ready for review returns candidateFingerprint and sourceEvidenceFingerprint, with a bounded confirmation summary containing
documentCount, newRecordCount and planFingerprint. Final semantic approval binds both fingerprints. Current metadata and
confirmation files are Runtime-owned, and Update never advances either baseline.

For [Compact](../design/meta-ledger.md#ctx-retention) validate the frozen retention plan without Recorder edits.
Check retention_review and use the exact fingerprint pair. For in-place [upgrades](#ctx-upgrade) omit
confirmedDocumentIds. The dry_run and no_change outcomes are terminal.

<a id="ctx-statuses"></a>
## Statuses

`success | no_change | dry_run | incomplete | failed`. Transport failure is not one of these.

| Status | Host action |
|---|---|
| `success` | use the complete result |
| `no_change` | formal bytes unchanged; run already cleaned |
| `dry_run` | validation without a formal write; cleaned; cannot resume |
| `incomplete` | follow only the returned cursor, `nextAction`, active run, evidence, authorization, review, or recovery need |
| `failed` | stop; if `manualRecoveryRequired`, preserve named leaves and lock |

Outcomes such as `candidate_edit_required`, `candidate_stale`, `approval_mismatch`, `active_run`, `snapshot_stale`,
`manual_recovery` / `no_trusted_copy` are distinct — see `package-context.outcomes-and-recovery`. Never collapse them into a generic retry.

<a id="ctx-consumers"></a>
## Confirmation and migration consumers

Use confirmation.check for matched/unmatched/unavailable states and complete-snapshot summary counts. A successful
computation can still identify unconfirmed or unavailable inputs. Full-repository CI consumes every page and verifies
format, scope, counts and its explicit policy; graph.validate success alone does not establish confirmation matching.

Migrate is a one-time conversion, not a step after every rebase. It preserves old Markdown and baselines, imports only
eligible historical tuples under import-trusted, or imports none under reconfirm. Legacy unfinished reviews do not become
valid confirmations. Follow [migration and confirmation](migration-and-confirmation.md#ctx-legacy) and [Audit](../../../packages/context/src/skills/context/references/audit.md).
