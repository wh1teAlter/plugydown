# Check knowledge specification 2

Use the [Runtime](runtime.md) extended probe for Status and Spec 2 work. Missing capabilities stop the affected step. Never downgrade policy.

## Coverage and Status

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"knowledge.inspect","input":{"mode":"check","scope":{"kind":"repository"}}}
```

Status defaults to repository. If absent, report absence and stop. For Init and legacy Reinit skip live checks and check the authorized candidate.
Other check scopes are domains and documents. Resolve paths to existing IDs for live checks. Check new IDs only in the candidate.
Page each query on one snapshot with fixed input and budget. Restart on drift.

For Status use confirmation.check on the same scope per Audit. Separate pluginVersion, format, recommendedSpec,
summary counts, scopeStatus, repositoryStatus, gaps, source coverage, unchecked inputs and unreviewed meaning.
Local current leaves repositoryStatus unchecked.
AUTHORING_ROUTE_OUTSIDE_TASKS means an existing link outside ctx-tasks. Check the direct answer before routing.
For incoming errors report the Domain and targetDocumentId where given. Scope stays fixed.
Review `summary.advice` and `AUTHORING_REVIEW_*` warnings for broad scope or overlap. Warnings do not count as errors or block commits.

## Writing

At begin include the applicable policy even on dry runs. Runtime freezes spec. Omit spec unless pinning it.

| Workflow | authoring | Gate |
|---|---|---|
| Deep repository Init or Reinit | `{"policy":"init"}` | All type templates, routes and one global guide |
| Update, promotion, Prune | `{"policy":"maintain"}` | New documents conform, no regressions. Report inherited gaps separately |
| Upgrade apply via Deep Update | `{"policy":"upgrade"}` | Selected documents and required routes conform. Preserve identities and addresses |

Compact omits authoring. Reinit requires it. For authorized candidate checks add runId and use the exact frozen scope.
For paths use validate diagnostics. See [Upgrade](upgrade.md) for paired checks. Ordinary Update preserves public addresses even without known callers. Review retirement separately under Prune.

## Classify each claim

Separate facts, rules, reasons and exceptions even within a single sentence, table row or example.
Check actual callers, configuration and tests before choosing an action.

| Class | Evidence | Action |
|---|---|---|
| Restatement | Source, type, manifest, script or active check fully answers the question | Omit or retire only if the task still works |
| Enforceable | An adopted rule still needs a type, guard, diagnostic, test or script | Keep the constraint once. Propose the change and a violating case |
| Judgment | Rationale, trade-off, exception, handoff or uncovered risk | Preserve the decision and its limits at one owner. Link other mentions |

Before retiring a rule, inspect the active check and verify it accepts valid input and catches a violation. Inspect the repair hint if it replaces guidance.
Protect runtime, security, data, concurrency and recovery constraints until real safeguards and targeted checks cover their failure cases.
Keep uncovered exceptions even if the common case passes. Missing or conflicting evidence blocks deletion. File fingerprints cannot prove execution.

## Task replay

Test the intended task and a case where the next action changes, including proposed omissions.
Start at the Domain. `section.read` reads only the live tree. For a candidate, follow its own links and read its Markdown up to the next heading.
After validation use the latest `candidateFingerprint`. Keep the smallest correction that resolves each failure.

| Check | Question |
|---|---|
| Decision | Can the reader choose the correct actor, prerequisites, next action and stop condition? Keep critical exceptions beside the decision |
| Destination | Does the first linked section in `direct` mode answer the link label? Check required inputs on a real example. Reject circular referrals and misleading targets |
| Source | Which change would make the answer false? Check both ways against `code.paths`, including definitions of named commands. Keep necessary bindings even when prose shrinks |

Report failed or unverified steps inline. Block approval for lost safeguards, unusable routes or missing dependencies.

## Human and agent review

Review whole Documents against current sources.
Distinguish behavior, adopted decisions, bounded experience and proposals. Reject borrowed authority, invented incidents,
missing rationale, critical omissions and changed link meaning.

Keep accurate terms and shorthand. Clarify wording that obscures who acts, under what conditions, what changes or when to stop.
Never reject on style or size alone.

Follow [Writing](writing.md) for repairs. Structure cannot certify meaning.
