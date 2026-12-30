# Assign and review roles

## Brief

Read `../../runtime/agents/index.md` relative to the Context Skill directory before invoking a role.
Use its native Agent or private Markdown instructions. Send only the evidence needed for the assigned scope.
Inline execution must switch explicitly between authorship and review. Never claim an independent Agent, model
or sandbox where the installation provides none. Tool and model preferences cannot enforce path authority.

Keep the inline knowledge plan in Questions, Evidence and Expected result. Give Investigator the nine
[Planning](knowledge-planning.md) questions for Init. Supply the Writing guide to Recorder and
[Extraction](experience-extraction.md) to Reflector when analyzing supported cases.
Supply the Feedback file rules to Reflector.
Use all seven fields. For a single low-risk inline assignment, combine them into a short labeled paragraph.
For delegated, cross-domain or high-risk work use these headings in order. Only listed writes are allowed.

```markdown
## Goal
One outcome and the phase or Recorder mode.
## Questions
Specific decisions, exceptions and counterexamples to verify.
## Scope
Repository-relative paths, authorized Document IDs and exclusions.
## Evidence
Current source locations, snapshots and known uncertainty.
## Allowed writes
None, or the exact permitted candidate Markdown or temporary leaf.
## Budget
Reading, tool or output limits and what to do if exhausted.
## Expected result
The role's named output sections and required coverage.
```

## Handoff

For a compact inline Brief return the same role fields in a short labeled summary. Otherwise use the
role's output headings in order. Keep the report inline. Mark a required but missing result unverified,
identify its consequence and stop dependent work. Return a short reason for any inapplicable field.
A recipient must verify evidence and scope independently before accepting a handoff. Never grant approval
through a role verdict. If role execution is unavailable, report the missing review.

Investigator may write only an explicitly permitted `.scratch/investigations/<slug>-<8hex>.md` for resumable
evidence. Derive its identity from Goal, Questions and Scope. Only Recorder may author candidate Markdown.
Reflector may write only a specifically permitted Feedback leaf. Use lowercase ASCII slugs, no timestamps.
Appending evidence never changes identity. Preserve existing leaves on interruption or unresolved recovery.

## Feedback

Consider a recurring correction, consequential repeated omission, effective repeated strategy, renewed Reflection
match or explicit memory request. Skip one-off preferences and harmless attempts. Main calls `feedback.match`
with context, observedBehavior, outcomeOrCorrection and reuseBoundary for each supported candidate.
Pass the matches and relevant history in Evidence. Reflector evaluates the matches, including existing
Reflections. Request missing evidence from Main without expanding the role's tool permissions.
Without a write grant, return the evaluation inline only.

For authorized new Feedback use the returned suggestedId under `.scratch/feedback/<suggestedId>.md`.
Use exactly five nonempty H1 sections in this order. Begin with the first heading, without a title or YAML.
The first, second, third and fifth fields determine the stable identity. Preserve the Evidence
section when updating the same authorized leaf. Never store transcripts, secrets or invented maturity scores.
Promote only explicitly authorized IDs through Update. Delete only after a successful promotion or explicit discard.
Retain unpromoted and failed items.

```text
# Context
release
# Observed behavior
version drift
# Outcome or correction
cite source
# Evidence
src/service.ts
# Reuse boundary
release changes only
```
