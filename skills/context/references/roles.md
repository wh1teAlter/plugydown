# Assign and review roles

## Brief

Read `../../runtime/agents/index.md` relative to the Context Skill directory before invoking a role.
Use its native Agent or private Markdown instructions. Send only the evidence needed for the assigned scope.
Inline execution must switch explicitly between authorship and review. Never claim an independent Agent, model
or sandbox where the installation provides none. Tool and model preferences cannot enforce path authority.

Supply the Writing guide or relevant verified excerpts to Recorder and the Feedback file rules to Reflector.
Use exactly these seven headings, in order, even for inline work. Fill each one. Only listed writes are allowed.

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

Use the role's output headings in order. Keep the report inline. Mark a required but missing result unverified,
identify its consequence and stop dependent work. Return a short reason for any inapplicable field.
A recipient must verify evidence and scope independently before accepting a handoff. Never grant approval
through a role verdict. If role execution is unavailable, report the missing review.

Investigator may write only an explicitly permitted `.scratch/investigations/<slug>-<8hex>.md` for resumable
evidence. Derive its identity from Goal, Questions and Scope. Only Recorder may author candidate Markdown.
Reflector may write only a specifically permitted Feedback leaf. Use lowercase ASCII slugs, no timestamps.
Appending evidence never changes identity. Preserve existing leaves on interruption or unresolved recovery.

## Feedback

Consider a recurring correction, consequential repeated omission, effective repeated strategy, renewed Reflection
match or explicit memory request. Skip one-off preferences and harmless attempts. Call `feedback.match` with
context, observedBehavior, outcomeOrCorrection and reuseBoundary. Evaluate matches, including existing Reflections.
Without a write grant, return the evaluation inline only.

For authorized new Feedback use the returned suggestedId under `.scratch/feedback/<suggestedId>.md`.
Use exactly these nonempty H2 sections in this order. Use Context, Observed behavior, Outcome or correction, Evidence and
Reuse boundary. The first, second, third and fifth fields determine the stable identity. Preserve the Evidence
section when updating the same authorized leaf. Never store transcripts, secrets or invented maturity scores.
Promote only explicitly authorized IDs through Update. Delete only after a successful promotion or explicit discard.
Retain unpromoted and failed items.
