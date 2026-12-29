---
schema: plugydown.context.document/v1
id: package-context.roles-and-enforcement
description: Decision boundary separating mechanically enforced Runtime guarantees from host-only conventions, plus the closed three-role model, Brief/Handoff contracts and command routing; omit and callers conflate model guidance with enforced permissions.
kind: decision
domain: package-context
relations:
  requires:
    - package-context
  supersedes:
    - package-context.roles-and-briefs
    - package-context.enforcement-boundary
code:
  paths:
    - packages/context/extension/internal-roles.ts
    - packages/context/src/skills/context/SKILL.md
    - packages/context/src/skills/context/references/roles.md
    - packages/context/src/skills/context/references/knowledge-planning.md
    - packages/context/src/skills/context/references/experience-extraction.md
    - packages/context/src/internal-roles/investigator.md
    - packages/context/src/internal-roles/recorder.md
    - packages/context/src/internal-roles/reflector.md
---

<a id="ctx-enforcement"></a>
# Roles and enforcement boundary

Plugydown Context separates mechanical integrity (Runtime-enforced) from semantic judgment, role separation, and write
intent (host workflow conventions). Presenting prose guidance or native Agent tool grants as Runtime-enforced sandboxes
turns a manageable boundary into a silent defect.

<a id="ctx-enforced-vs-host"></a>
## Runtime-enforced guarantees vs host-only conventions

Actors are language models across six heterogeneous hosts; Runtime verifies candidate bytes, fingerprints, scope
mutations, and recovery without authenticating actors or judging prose truth:

| Area | Mechanically enforced by Runtime | Host / workflow convention only |
|---|---|---|
| Protocol & schema | Closed wire shapes, `format: 1`, 1 MiB strict UTF-8 stdin, `document/v1` YAML, flat two-level layout, ID uniqueness, relation/cycle checks | Following the reading ladder (`startup` → `domain.md` → `outline` → `section.read`) |
| Paths & records | Lexical/physical confinement, zero symlinks, restricted globs, ceilings, strict Git evidence parsing, canonical `.meta/` & 4-field confirmations | Read-only restraint on preview/audit/Status (no staging, Git evidence, Feedback writes, or resume) |
| Writes & approval | `begin → validate → commit`, atomic `mkdir` lock, `CANDIDATE_SCOPE_VIOLATION`, `PRUNE_COVERAGE_LOST`, Deep/scope/strategy preconditions, dual-fingerprint approval, post-commit verification, recovery | Light vs Deep on `update`, truthfulness of `confirmedDocumentIds`, preserved-anchor semantic equivalence, Prune survival accountability |
| Spec 2 & upgrades | Frozen opt-in `authoring: { spec: 2, policy }`, multiset non-regression, `assertInPlace(..., preserve = true)` under `policy: "upgrade"`, manifest tamper refusal | Opting into `authoring`, `upgrade.preview` `decisions` completeness, Init 9 Planning questions, counterexample checks, hint etiquette |
| Roles & writes | Closed 3-role build set ([internal-roles.ts](../../../packages/context/extension/internal-roles.ts)); Feedback 5-section format & identity hash (`feedback.match`) | Actor identity (Runtime is role-blind), single-Recorder discipline, independent review, **candidate-only write path confinement** (native Agent tools & model tiers NEVER restrict writes to one candidate path; OpenCode `bash` can write/use network and `edit` touches other paths; Codex/Pi inline roles have zero isolation), `.scratch/investigations/`, Feedback promotion grants |

**`feedback.match` caveat:** NFKC bag-of-words overlap misses cross-language translations and returns noisy shared-word
hits; Reflector and Main must always verify the actual source and reuse boundary.

<a id="ctx-roles-and-routing"></a>
## Closed role set, Brief/Handoff contracts and command routing

`internal-roles.ts` build-enforces exactly three roles in `src/internal-roles/` (extra/non-file/empty entries throw;
missing roles fail `CONTEXT_ROLE_SET_INVALID`; canonical Agent collisions fail `CONTEXT_ROLE_AGENT_COLLISION`):

- **`investigator`** (`src/internal-roles/investigator.md`): establishes facts from code/config/history, surveys Init's
  9 Planning questions, independently reviews candidates; optional write strictly to a permitted
  `.scratch/investigations/<slug>-<8hex>.md`; never edits source/`context/`/candidate or grants approval.
- **`recorder`** (`src/internal-roles/recorder.md`): authors candidate Markdown in 4 modes (`bootstrap`, `synchronize`,
  `promote`, `converge`) inside the single named candidate only; never edits source/live `context/`/`.meta/`, never
  self-reviews, and never edits prose solely to refresh confirmations.
- **`reflector`** (`src/internal-roles/reflector.md`): evaluates lessons & counterexamples (read-only during Init and
  knowledge-depth upgrades via `experience-extraction.md`); optional write strictly to a permitted
  `.scratch/feedback/<slug>-<8hex>.md`; never edits source/candidates or self-promotes.

Fixed contracts ([roles.md](../../../packages/context/src/skills/context/references/roles.md), identical inline):

- **7-heading Brief:** `Goal`, `Questions`, `Scope`, `Evidence`, `Allowed writes` (default-deny), `Budget`,
  `Expected result`. Main holds one inline plan inside the Brief during Init/Upgrade (never persisted as a second index).
- **6-heading inline Handoff (never saved as Feedback):** Investigator (`Findings`, `Evidence`, `Conflicts`,
  `Unverified`, `Affected Documents`, `Review Verdict`); Recorder (`Changed Documents`, `Section Mapping`,
  `Preserved Decisions`, `Evidence Coverage`, `Deferred Changes`, `Validation Required`); Reflector (`Pattern`,
  `Trigger`, `Supporting Evidence`, `Counterexamples`, `Reuse Boundary`, `Recommendation`). Missing evidence stops
  dependent work; verdicts never grant approval.
- **5-section Feedback (`.scratch/feedback/<suggestedId>.md`):** five nonempty H1 sections, no title/YAML — `Context`,
  `Observed behavior`, `Outcome or correction`, `Evidence`, `Reuse boundary`.

[SKILL.md](../../../packages/context/src/skills/context/SKILL.md) resolves state in priority order before routing:
transport failure / corrupt lock / `manual_recovery` (stop) → active run (report on read-only; recover only under prior
authority) → `invalid` (diagnose, block writes) → `legacy` (preview migration, require strategy) → `absent` (offer
Init) → `ready`. Read, Audit, `Status`, and all previews are strictly read-only. `Upgrade` defaults to preview unless a
reviewed plan, selected scope, and explicit apply grant match. `Init` runs the 9 questions in `knowledge-planning.md`
plus read-only Reflector extraction before staging.

Investigator reviews Init, Deep Update, Upgrade apply, Feedback promotion, Prune, and Migrate; Main may review Light
Update directly while certain, uses mechanical `retention_review` for Compact, and owns final dual-fingerprint
approval. Inline hosts (Codex, Pi) switch explicitly between authorship and review without claiming Agent isolation.
Checks: [prompts.test.ts](../../../packages/context/tests/delivery/prompts.test.ts),
[platforms.test.ts](../../../packages/context/tests/delivery/platforms.test.ts).
