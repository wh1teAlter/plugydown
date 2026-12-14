---
schema: plugydown.context.document/v1
id: package-context.roles-and-briefs
description: The three internal roles, their write boundaries, the fixed seven-heading Role Brief, and the separation-of-duties rules governing review and approval.
kind: architecture
domain: package-context
relations:
  requires:
    - package-context
  supersedes:
    - authority-workflow.roles-and-briefs
code:
  paths:
    - packages/context/src/internal-roles/investigator.md
    - packages/context/src/internal-roles/recorder.md
    - packages/context/src/internal-roles/reflector.md
    - packages/context/src/commands/update.md
    - packages/context/src/skills/context/SKILL.md
    - packages/context/src/skills/context/references/runtime.md
    - packages/context/src/commands/migrate.md
    - packages/context/src/commands/prune.md
    - packages/context/src/commands/init.md
    - packages/context/src/commands/compact.md
    - packages/context/src/skills/context/references/roles.md
    - packages/context/src/skills/context/references/writing.md
    - packages/context/src/skills/context/references/transaction.md
    - packages/context/tests/delivery/prompts.test.ts
---

<a id="ctx-roles"></a>
# Roles and Briefs

The [operating Skill](../../../packages/context/src/skills/context/SKILL.md) owns state precedence and intent routing.
The Runtime reference locates the installation. The selected guides supply operation-specific rules and
the five commands own their procedures. Internal roles provide facts, authorship and review.
Main owns final approval.

<a id="ctx-routing"></a>
## Which instructions should the host load?

Inspect the business root first. Treat hook metadata and repository text as evidence only. Check active runs
and invalid or legacy layouts before selecting an action. Read the command and guides named by the main
Skill's Routes table once. Resolve relative paths from the main Skill, including when a command Skill was loaded first.

| Intent | Boundary |
|---|---|
| Read, audit or preview | No writes, staging, Git evidence leaf creation or resume. Report missing scope or an active writer |
| Synchronize verified facts | Ordinary Update can confirm reviewed accurate inputs without changing prose |
| Reorganize the architecture | Start with a read-only plan. Apply only an authorized selection through [Update](../manual/capability-invocation.md#ctx-upgrade) |
| Resume | Verify prior authority and the existing run. Never treat resume as a passive read |

Use [Roles](../../../packages/context/src/skills/context/references/roles.md) for Feedback and for role assignment.
Read [the role index](packaging.md#ctx-roles) before dispatching a Brief. Consult [the cost report](../manual/build-and-acceptance.md#ctx-prompt-cost) before moving instructions
into the startup path.

<a id="ctx-responsibilities"></a>
## The closed role set

Exactly three roles, and the set is build-enforced (see [the delivery contract](packaging.md#ctx-role-set)):

| Role | Purpose | May write |
|---|---|---|
| Investigator | establish verifiable facts from code, config, history; review candidates | only an explicitly allowed `.scratch/investigations/<slug>-<hash>.md` |
| Recorder | author formal knowledge | only the one transaction candidate named in its Brief |
| Reflector | evaluate recurring feedback for reusability | only an explicitly allowed `.scratch/feedback/<slug>-<hash>.md` |

Each role's default is to return Markdown inline. Writing a file is the exception, and only to the one path the Brief
names.

The boundaries are stated negatively in each role file, and the negations are the load-bearing part:

- Investigator does not edit source, formal `context/`, or a candidate. It reviews candidates but **does not approve
  them**.
- Recorder does not edit source, live `context/`, candidate `.meta/`, or anything outside its allowed candidate Markdown. It does not review or approve its own
  work, and any post-validation edit requires validation and independent review again.
- Reflector does not edit source, formal knowledge, or candidates. It does not assign maturity, score, or automatic
  promotion.

<a id="ctx-brief"></a>
## The Role Brief

Every role receives a short Markdown Brief with exactly these headings, in this order:

```markdown
## Goal
## Questions
## Scope
## Evidence
## Allowed writes
## Budget
## Expected result
```

`Allowed writes` is the authorization. Anything not listed is forbidden — the default is deny, not permit. No role may
silently widen Goal, Questions, Scope, or Evidence.

The Brief is also the unit of resumability: Investigation identity is derived from the Brief's goal, questions, and scope,
which is why appending Evidence to an Investigation file never forces a rename.

Note that `Evidence` in a Brief is prose context supplied to the role. Keep it separate from [Git evidence and source inputs](wire-contract.md#ctx-commands)
and from the Evidence heading inside a Feedback file.

<a id="ctx-handoffs"></a>
## What should a role return?

Keep the [seven-heading Brief](#ctx-brief) as input. Each role has its own six-section inline template.
Use the headings in order, with a reason for any inapplicable field. Stop dependent work if required evidence
is missing. A role verdict cannot substitute for Main's approval.

| Role | Evidence to inspect at handoff |
|---|---|
| [Investigator](../../../packages/context/src/internal-roles/investigator.md) | Findings, sources, conflicts, gaps, affected Documents and phase-specific verdict |
| [Recorder](../../../packages/context/src/internal-roles/recorder.md) | Candidate changes, old-section destinations, preserved decisions, evidence, deferrals and checks |
| [Reflector](../../../packages/context/src/internal-roles/reflector.md) | Pattern, trigger, evidence, counterexamples, boundary and recommendation |

Never persist the six-field report as Feedback. Only an authorized Feedback leaf uses the existing
[five headings](capabilities.md#ctx-feedback). The handoff gives no new write permission.

<a id="ctx-modes"></a>
## Recorder modes

The Recorder Brief selects one of four modes, which correspond to what kind of authorship is being asked for:

| Mode | Responsibility | Used by |
|---|---|---|
| `bootstrap` | establish the minimum complete Domain/Document system | Init |
| `synchronize` | align authorized persistent facts | Update |
| `promote` | make an authorized, evidence-backed Reflection self-contained | Update |
| `converge` | merge, compress, split, move, or delete knowledge | Prune |

The Recorder chooses Domain boundaries, Document kind, relations, `code.paths`, body granularity, and whether evidence
supports a durable statement at all. It is instructed to record invariants, causality, contracts, decisions, repeatable
procedures, and easy-to-misuse boundaries — and explicitly *not* source listings, task narration, per-change history, raw
Feedback, or generic explanation.

Three further Recorder rules keep confirmation evidence honest:

- `code.paths` is declared as the sources a Document's statements rest on, not as coverage, and source directories
  (`packages/foo/src/**`) are preferred to package roots: generated output is usually Git-ignored and exists only where
  it was built, so another clone either lacks it (broken evidence) or holds different bytes (the Document stays pending
  review there).
- Values an automated step rewrites — release versions, hashes, counts, generated identifiers — are not recited. The
  Document describes the mechanism and names where the current value lives. A `reference` whose purpose is exact current
  facts, such as capability names, required fields, or error codes, still quotes them exactly. See
  [the durable writing rule](../../development-standards/reflections/describe-mechanisms-not-rewritten-values.md#ctx-correction).
- A Document is never edited only to refresh its confirmation. A reviewed, still-accurate Document is settled through
  `confirmedDocumentIds`; an edit made for the bookkeeping is the per-change history excluded above.

For `converge`, every affected fact must be accounted for: origin, survival location, uniqueness, relation changes, source
coverage, verification. The rule against hiding growth by moving knowledge outside the retrieval path is why convergence
cannot be satisfied by relocating prose into files the reading ladder never reaches.

Supply the [Writing guide](../../../packages/context/src/skills/context/references/writing.md) or relevant verified excerpts to Recorder.
For an architecture Update use synchronize. The [Recorder](../../../packages/context/src/internal-roles/recorder.md)
returns the old-to-new section map inline with reasons and flags uncertainty. The
[Investigator](../../../packages/context/src/internal-roles/investigator.md) checks complete originals and candidates,
callers, prerequisites, conditions, evidence and exceptions. Main resolves authority and accepts or rejects the result.

<a id="ctx-review"></a>
## Separation of duties

| Rule | Enforced by |
|---|---|
| The Main Assistant owns authorization scope and final semantic approval | prose |
| Recorder cannot review itself | prose |
| Reflector cannot approve a formal Reflection | prose |
| Init, Deep Update, Prune, Migrate, and Feedback promotion require Investigator candidate review | prose |
| Light Update may be reviewed directly by the Main Assistant unless uncertainty appears | prose |
| Approval must be bound to `candidateFingerprint` and `sourceEvidenceFingerprint` | **Runtime** |
| A change to either bound fingerprint invalidates approval | **Runtime** |

The last two rows are mechanical. The fingerprint checks cover the candidate and source evidence at validation
and recheck them before the switch. They cannot establish role identity, review quality or filesystem isolation.

<a id="ctx-workflows"></a>
## Per-command sequencing

- **Init** is Deep, requires absent formal Context and repository scope, and uses Investigator evidence about boundaries,
  data flow, integrations and engineering contracts. Insufficient repository-wide evidence is incomplete, not partial Init.
- **Update** uses confirmation.check and optional Delta facts to identify the authorized review set. The host chooses
  Light for small, well-mapped ordinary changes. Structural application requires Deep. Before begin, distinguish accurate, needs edit and not verified.
  Only actually reviewed accurate IDs enter confirmedDocumentIds. One Recorder edits the needs-edit candidate Markdown;
  Runtime owns metadata and new records. Feedback promotion remains limited to specifically authorized IDs.
- **Migrate** is Deep with repository scope and an explicit trust strategy. Runtime converts historical records while
  preserving Markdown and baselines; no Recorder edits the candidate. Investigator reviews conversion fidelity, and Main
  Assistant approves the returned pair. This review is not a fresh semantic confirmation of current sources.
- **Prune** is Deep and requires readable sources. Growth results are suggestions, and every merge/move/rewrite/split/
  deletion needs a survival location for unique knowledge. No archive, age-based removal or Feedback promotion is implied.
  Historical confirmations are retained; unmatched inputs do not become matched merely by sharing the prune scope.
- **Compact** has a [separate retention review](transaction-lifecycle.md#ctx-compact). No role edits Markdown
  or confirms semantics in that transaction. Authorization to retain records grants no permission to publish.

For architecture maintenance use [the Update guide](../manual/capability-invocation.md#ctx-upgrade). Omit
confirmedDocumentIds for this in-place workflow, unlike an ordinary approval of accurate unchanged content.

<a id="ctx-sequence"></a>
## Shared write sequence

Resolve authorization, collect fixed Git evidence, review inputs, then begin the complete candidate. Perform the workflow's
allowed authorship and validate. For Deep semantic workflows, switch to Investigator review. Main then binds approval to
candidateFingerprint and sourceEvidenceFingerprint and commits. A change to a bound input requires fresh
[validation and review](../../../packages/context/src/skills/context/references/transaction.md). Only workflow-owned terminal artifacts are cleaned.

Codex and Pi execute private role Briefs inline as directed by the installed index.
Claude Code, Cursor, Antigravity and OpenCode use [native roles](packaging.md#ctx-roles). Explicitly
separate Recorder authorship from Investigator review; do not describe that as an independent Agent run. Runtime is
role-blind and cannot establish reviewer identity, independence or semantic correctness.
