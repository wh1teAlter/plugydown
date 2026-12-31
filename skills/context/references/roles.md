# Assign and review roles

## Brief

Use `../../runtime/agents/index.md` from the main Skill. Follow native or private Markdown instructions.
For inline work switch explicitly between author and reviewer. Never claim an independent Agent, model or sandbox unless provided.
Tool and model preferences cannot enforce write scope. Only listed writes are allowed.

Send only relevant evidence and route limits. Embed the plan in Questions, Evidence and Expected result.
For Init and Reinit send Investigator all nine [Planning](knowledge-planning.md) questions. For content work pass both roles [Quality](knowledge-quality.md), task replay cases and expected outcomes.
For Audit or Prune send Investigator the [inventory](audit.md) instructions. Send Recorder approved actions, [Writing](writing.md) and needed templates.
Give Reflector [Extraction](experience-extraction.md) for cases and Feedback rules.
Preserve seven fields. Combine only for a single low-risk inline task. Use ordered headings for delegated, cross-domain or high-risk work.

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

Keep role outputs inline in order. Only compact Briefs permit combining labeled fields. Explain inapplicable fields briefly.
Verify evidence and scope independently. If execution or required results are missing, report impact as unverified and stop dependent work.
Role verdicts do not grant approval. Main approves semantic changes.

Only Recorder authors candidate Markdown. Investigator may save resumable evidence only at an authorized
`.scratch/investigations/<slug>-<8hex>.md` keyed by Goal, Questions and Scope. Use lowercase ASCII slugs without timestamps.
Preserve leaves on interruption or uncertain recovery.

## Feedback

Consider recurring corrections or omissions, verified serious incidents, repeated successes, renewed Reflection matches or explicit memory requests.
Skip harmless one-offs. Main calls `feedback.match` with context, observedBehavior, outcomeOrCorrection and reuseBoundary.
Pass matches and relevant history to Reflector. Obtain missing evidence via Main without expanding tools. Default to inline only.

Only Reflector may write an authorized `.scratch/feedback/<suggestedId>.md` using the returned ID.
Use exactly five nonempty H1s below, no title or YAML. All except Evidence determine identity. Preserve prior evidence when adding more.
Exclude transcripts, secrets and maturity scores. Promote only named, authorized IDs through Update.
Keep failed or unpromoted items. Main removes only after a successful formal promotion or explicit discard.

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
