# Plan before writing

Main holds a single inline plan. Use the role contracts for assignments.
Never persist this plan as a second index. A planning request does not authorize staging.

## Investigation

Group related answers in small projects. Cover each question with evidence, a gap or why it does not apply. Separate not found from not examined.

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

For each task name its owner, stable ID, template, added value, prerequisites, exception and verification.
Map claims to sources that could invalidate them. Link to the owning answer for background.
Keep independent questions at sibling headings. Put necessary caveats with the answer.
Use one domain for a small library. Split by independent decisions and review responsibilities. In a monorepo
keep shared obligations separate from product behavior. Do not create empty categories or mirror folders.
Designate one global guide and describe it in its domain description. Each domain routes to its children.
Revisit the plan after any read-only experience analysis. Stop before begin if missing evidence changes a critical
answer. A repository without history can be complete without reflections.

## Calibrate the plan

| Repository evidence | Plan | Exclude or defer |
|---|---|---|
| Small parser with rejection tests | Single Domain, compatibility decision in the answer, negative test link | Empty directories |
| Application with an order transition guard | Domain for order ownership, invariant and recovery guide | Generic CRUD listings |
| Workspace scripts cover all packages but publication selects one | Shared development entry and product-specific release guide | Assuming discovery implies publication |
| History shows documentation invalidated by repeated version bumps | Trace release inputs, correction and a contract literal as a counterexample | Generalizing to every number |
| New library without tests or history | State what can be inspected manually and unresolved verification risk | Claims of past incidents, test runs or required reflections |

## Replay

Pick real questions before drafting. Check each first destination in direct mode
(or read the candidate heading up to its first subsection). Can the reader decide
what to do and when to stop? Check a failure case and report any missing evidence or unexecuted checks.
