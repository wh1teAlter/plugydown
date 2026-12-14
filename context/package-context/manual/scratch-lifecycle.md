---
schema: plugydown.context.document/v1
id: package-context.scratch-lifecycle
description: The five .scratch collections, their naming rules, the identity-hash convention, and who owns cleanup of each leaf at which terminal point.
kind: guide
domain: package-context
relations:
  requires:
    - package-context
  related:
    - package-context.outcomes-and-recovery
  supersedes:
    - authority-workflow.scratch-lifecycle
code:
  paths:
    - packages/context/src/runtime/repository.ts
    - packages/context/README.md
    - packages/context/src/skills/context/references/roles.md
    - packages/context/src/skills/context/references/transaction.md
    - packages/context/src/skills/context/references/recovery.md
    - packages/context/src/internal-roles/investigator.md
    - packages/context/src/internal-roles/reflector.md
---

<a id="ctx-scratch"></a>
# Scratch lifecycle

Temporary work lives in the business repository's own `.scratch/`. There is no plugin-side workspace — an installed plugin
writes into the repository it is operating on, using these five shapes and no others:

```text
.scratch/evidence/<evidence-id>/
.scratch/feedback/<slug>-<short-identity-hash>.md
.scratch/investigations/<slug>-<short-identity-hash>.md
.scratch/runs/<runtime-uuid>/
.scratch/locks/context-write/
```

The constants are in [repository.ts](../../../packages/context/src/runtime/repository.ts): `EVIDENCE_ROOT`, `FEEDBACK_ROOT`, `RUNS_ROOT`,
`LOCK_ROOT`.

<a id="ctx-names"></a>
## Naming rules

- Collections are lowercase and plural. The singleton lock is kebab-case.
- Run ids are Runtime-generated UUIDs. A caller never invents one; `parseRunId` rejects anything that is not a v4 UUID.
- Human Markdown names are an ASCII slug plus an 8-hex **stable identity hash**.
- **Never put a timestamp in a name or in contents.** Timestamps would break the determinism the rest of the product
  depends on.

<a id="ctx-identity"></a>
### Identity hashes are not file hashes

This is the detail most often gotten wrong. The 8-hex suffix is a hash of a small set of normalized identifying fields,
not of the whole file:

- **Feedback** identity = its four matching fields (`Context`, `Observed behavior`, `Outcome or correction`,
  `Reuse boundary`), each NFKC-normalized, lowercased, and whitespace-collapsed. The `Evidence` section is deliberately
  excluded.
- **Investigation** identity = the Role Brief's goal, questions, and scope.

The point is that appending evidence to an existing file never forces a rename. The Feedback half of this is
machine-enforced: `feedbackMatch` recomputes the identity and fails with `FEEDBACK_IDENTITY_INVALID` if the filename does
not match. The Investigation half is prose only.

The [Roles guide](../../../packages/context/src/skills/context/references/roles.md) defines identity and ownership.
The six-section Reflector handoff stays inline. For an authorized Feedback file use the five storage headings
and the suggested identity returned by feedback.match.

<a id="ctx-runtime"></a>
## Runtime representation

| Collection | Runtime awareness |
|---|---|
| `evidence/` | full — path shape, exact file set, strict parsing, fingerprinting, cleanup |
| `runs/` | full — created, written, and removed by the transaction plane |
| `locks/` | full — created, classified, and removed by the transaction plane |
| `feedback/` | read and strictly validated by [feedback.match](../design/capabilities.md#ctx-feedback), never written or deleted by Runtime |
| `investigations/` | **none whatsoever** |

The [Investigator](../../../packages/context/src/internal-roles/investigator.md) can use an explicitly authorized
Investigation leaf only for evidence that must survive a budget boundary or resume. Its naming, identity
derivation and deletion are entirely the host's responsibility.

<a id="ctx-cleanup"></a>
## Ownership of cleanup

The Runtime removes the evidence leaf, the run directory, and the lock together, on: `success`-bearing terminal outcomes,
`no_change`, `dry_run`, trusted-backup restoration, and safe pre-write failures. The full preserve-versus-clean table is
in [the outcome guide](../design/outcomes-and-recovery.md#ctx-cleanup).

The host removes workflow-owned Investigation files at the same safe terminal point, and removes Feedback only after its
Reflection candidate has committed successfully, or when the user explicitly discards it. Unpromoted and
failed-promotion Feedback is kept for later use.

Follow [Transaction](../../../packages/context/src/skills/context/references/transaction.md) and [Recovery](../../../packages/context/src/skills/context/references/recovery.md)
for the cleanup rules.

- Never delete `.scratch/` itself.
- Never delete a collection root.
- Never delete unknown siblings.

The Runtime's own deletion helper enforces the spirit of this: `removeOwnedLeaf` refuses any leaf name that is not a
single fixed path segment, and validates that the parent is a real non-symlink directory before touching anything.

An architecture review keeps old-to-new mappings in the current review material. Do not write a permanent
section index. For a dry run, extract the diff before validate removes the run.

<a id="ctx-locks"></a>
## Locks never expire

Transaction locks have no timeout or PID expiry. The transaction leaves no archive or persistent run report. A lock goes away when
its own run reaches a terminal outcome, or when a human decides. On `manualRecoveryRequired` or `no_trusted_copy`, the
run, evidence, investigation files, and lock are all preserved and new writes are blocked until a human intervenes.

Deleting a foreign lock to unblock yourself destroys the only remaining evidence of what the other run was doing. Report the active run and resume only under the existing authority.

<a id="ctx-transport"></a>
## Transport failure

A transport failure is not a status (see [transport envelopes](../design/wire-contract.md#ctx-envelopes)). If a run was established, preserve it exactly
as found and stop. If no run was established, remove only this workflow's now-unused evidence or Investigation leaf. Never
present a transport failure as absent knowledge, no change, or success.
