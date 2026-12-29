# Plan before writing

Main holds a single inline plan. Keep the existing seven Brief and six handoff headings.
Never persist this plan as a second index. A planning request does not authorize staging.

## Investigation

For each question give evidence, a gap, or why it does not apply. Separate not found from not examined.

1. What product is maintained and which changes matter to users?
2. Which responsibilities belong to this repository, other packages or upstream?
3. How does a developer add, debug, test and deliver a change?
4. Which choices are team policy? Where were they adopted?
5. Which mechanisms, lifetimes and failure paths constrain edits?
6. Which business invariants, exceptions and compatibility promises are easy to miss?
7. What corrections or regressions can be substantiated?
8. Which successful patterns have evidence and where do they stop applying?
9. How can a new maintainer verify completion and diagnose failures?

## Plan

For every real question list owner, stable ID, kind, incremental value, required reading, evidence, exception,
verification and selected template. Name exclusions. Keep one authoritative answer. Route other domains to it.
Use one domain for a small library. Split by independent decisions and review responsibilities. In a monorepo
keep shared obligations separate from product behavior. Do not create empty categories or mirror folders.
Designate one global guide and describe it in its domain description. Each domain routes to its children.
Revisit the plan after read-only experience analysis. Stop before begin if missing evidence changes a critical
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

Choose actual development questions and expected evidence before drafting. After review try each question
from the domain entry. Include one negative branch for high-risk decisions. State failed and unavailable
checks explicitly. Do not claim tests ran from reading a script.
