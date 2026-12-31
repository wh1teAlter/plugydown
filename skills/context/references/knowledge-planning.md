# Plan before writing

Init can recover only evidenced knowledge. Flag missing rationale. For Reinit plan independently, then compare the draft with the original. Keep one inline plan. Proposals never authorize staging.

## Investigation

Group related findings. These questions guide investigation and do not prescribe document layout.
For each give evidence, a gap or why it does not apply. Distinguish missing from unexamined.

1. What product is maintained and which changes matter to users?
2. Which responsibilities belong to this repository, other packages or upstream?
3. How does a developer add, debug, test and deliver a change?
4. Which rules have an explicit authority and scope? Which are observations or recommendations?
5. Which mechanisms, lifetimes and failure paths constrain edits?
6. Which business invariants, exceptions and compatibility promises are easy to miss?
7. What corrections or regressions can be substantiated?
8. Which successful patterns have evidence and where do they stop applying?
9. How can a new maintainer verify completion and diagnose failures?

## Plan

Classify each finding under [Quality](knowledge-quality.md) before choosing Documents. A verified fact may need no prose.
For each remaining task identify the decision a reader would miss, one owner, ID, template, prerequisites, exception, check and invalidating sources.
Drop topics with no such value. Link background owners.
Split domains by independent decisions and review responsibilities. Separate shared obligations from product behavior.
Avoid empty categories and folder mirrors. Name the global guide and route each Domain to its children.

Revise after any read-only experience analysis. Stop before begin if critical evidence is missing.
Without supported cases omit Reflections.

## Calibrate the plan

| Repository evidence | Plan | Exclude or defer |
|---|---|---|
| Small parser | One Domain, compatibility decision and negative test link | Empty categories |
| Order transition guard | Owner, invariant and recovery | Generic CRUD |
| Workspace build, selective publication | Shared development entry and product release guide | Treating discovery as publication |
| Repeated version drift | Mechanism and a counterexample where the literal matters | Broad bans on numbers |
| No tests or history | Manual checks and unverified risk | Fabricated incidents or results |
| Weak CLI errors | Propose better diagnostics. Keep needed fixes until verified | Copying the rule catalog |
| Live demo | Link it and explain deltas | Renamed copy |
| Adopted design | Rules, boundaries, failure paths and observable outcomes | Large uncompiled sketches |

## Replay

Before drafting, record expected actions and counterexamples from real callers, failures, checks and adopted rules.
Use Quality's task replay even for topics proposed for omission. Reinit must also replay the original tasks, including exceptions found only in old prose. Keep unresolved safeguards and report conflicts.
