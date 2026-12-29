---
schema: plugydown.context.document/v1
id: development-standards.describe-mechanisms-not-rewritten-values
description: Prose that quotes a value an automated step rewrites goes false at every rewrite while the mechanism stays true, so a Document should describe the mechanism and name where the current value lives.
kind: reflection
domain: development-standards
relations:
  requires:
    - development-standards
  related:
    - development-standards.coding-and-comments
    - package-context.delivery-and-verification
    - package-context.transactions-and-recovery
  supersedes:
    - authority-workflow.describe-mechanisms-not-rewritten-values
code:
  paths:
    - packages/context/src/internal-roles/recorder.md
    - packages/context/src/skills/context/references/writing.md
---

<a id="ctx-mechanisms"></a>
# Describe mechanisms, not the values an automated step rewrites

When release automation changes an input, first ask whether the claim would survive a value-only change.
See the [boundary test](#ctx-boundary) and the [exceptions](#ctx-exceptions) before rewriting a reference.

<a id="ctx-trigger"></a>
<a id="ctx-signals"></a>
## Trigger signal

Either of these means the pattern is present:

- A Document's `code.paths` include a file that releases rewrite, such as a `package.json`, and its body quotes a value
  taken from that file.
- A confirmation review finds that the only drift in a stale Document is that quoted value.

<a id="ctx-observation"></a>
<a id="ctx-pattern"></a>
## Observation and pattern

Prose that quotes a value an automated step rewrites — a release version, a hash, a generated id, a count that drifts
with routine work — goes false at every such step. The mechanism the prose was written to explain stays true throughout.
Each rewrite therefore turns a correct Document into an incorrect one, and each repair is knowledge-maintenance work
that told the reader nothing new.

<a id="ctx-cause"></a>
<a id="ctx-failure"></a>
## Cause and the common failure

"Repairing" the Document by updating the value to the new one creates a second source of truth that drifts again at
the next rewrite, because the new value is exactly as perishable as the old. Describing the mechanism would instead
let a targeted review confirm the still-accurate inputs without a prose edit. Between the rewrite and the repair the
Document also asserts something false.

<a id="ctx-correction"></a>
## Correction

Describe the mechanism, name the file that holds the current value, and quote nothing the step rewrites. For example,
state which fields the [build configuration](../../package-context/design/delivery-and-verification.md#ctx-packaging) forwards from `package.json`, which of them a platform block reuses, and which
exist only in the configuration because npm has no equivalent, then tell the reader to read `package.json` for current
values. That states everything the reader needs and stays true across every release.

<a id="ctx-drift"></a>
### Confirmation nuance

`code.paths` hashes file content, so a Document citing a rewritten file may lose its exact match even if the prose remains accurate.
What changes is the outcome: the Document is still true, a review finds it accurate, and it is settled through
[ordinary confirmation-only Update](../../package-context/design/transactions-and-recovery.md#ctx-confirmations-and-git) without an edit. Drop the path from `code.paths` only if nothing else in the Document depends on
that file; otherwise the Document loses the signal that would catch a real change to the mechanism.

<a id="ctx-boundary"></a>
## Boundary test

If the claim stays true when only the value changes, do not recite the value.

<a id="ctx-exceptions"></a>
### Counter-examples

The pattern does not apply when the value is the knowledge:

- A `reference` that lists capability names, required fields, or error codes quotes them exactly, because the reader needs
  the literal. A renamed protocol field making such a Document stale is the correct signal, since the claim itself
  changed.
- A count the build enforces, and a constant that is bumped deliberately, such as the shared compatibility `format`, are knowledge.
  Changing either is a decision someone made, not a side effect of routine work.

<a id="ctx-verification"></a>
<a id="ctx-evidence"></a>
## Verification and evidence

Check reuse against a value-only release: confirm that the Document's mechanism claims stay true without editing prose
and can be confirmed via ordinary confirmation-only Update, while exact contract literals remain where required.

`package-context.packaging` quoted the package version and was updated in place as releases moved it. The 0.2.0 and 0.3.0
releases (68ace94, d0a4a14) each made the recital false again, and bb91892 replaced it with a mechanism description. The
[Writing guide](../../../packages/context/src/skills/context/references/writing.md) now owns the rule.
The [Recorder](../../../packages/context/src/internal-roles/recorder.md) receives it with the role assignment.
