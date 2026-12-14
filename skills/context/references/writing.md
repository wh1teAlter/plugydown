# Write knowledge for the next task

## Goal

Keep one authoritative body per subject. Follow the repository's language, tooling, Domain boundaries and
anchor style. Store task routes in domain.md, reasoning and evidence beside the owning rule, and executable
constraints in the existing implementation and tests. Do not maintain a second index.

## Decision Table

| Observation | Action | Preserve or verify |
|---|---|---|
| A list of files without a route | Link a real question to the exact section | Valid older entries, cross-domain ownership, prerequisites and exceptions |
| Several decisions in a long body | Split by answerable question and add stable addresses at shared destinations | Applicability, rationale, counterexamples and exception paths. Never split by size alone |
| Multiple actual branches | Use a local table of condition, action, acceptance, next state and recovery | Identity, cancellation, timeout, late results, retry and cleanup where applicable |
| Prose duplicates a type or implementation | Verify authority, then link its exact location and a negative test | Keep intent, trade-offs and cross-module constraints |
| A mechanically testable rule has no reliable check | Keep the rule and report a separate engineering task | No business code changes in a knowledge transaction |
| Facts conflict or lack evidence | Preserve the contested content and record the gap | Distinguish implemented behavior, approved target, proposal and unverified fact |

## Authoring rules

Use `context/<domain>/domain.md` and populated design, manual or reflections directories. The installed
schemas/document.schema.json defines the closed front matter. Use requires only for genuine prerequisites,
related for optional context. Preserve explicit public names with standalone empty anchors, including aliases.
Do not write temporary sectionIds into links. Ordinary headings suffice for discovery. Keep short answers short.

Declare real tracked inputs in code.paths. Prefer precise files or source directories to package roots with
ignored outputs. Explain the mechanism and point to the authoritative source for release-generated values.
Quote exact fields or constants where they are the subject of a reference. Avoid task logs, raw Feedback,
unnecessary listings and bookkeeping edits. For in-place upgrades keep the existing declarations and front matter.

## Examples

A single short Domain can answer a question when a verified test exists. No empty decision table is needed.

```markdown
---
schema: plugydown.context.document/v1
id: lib
domain: lib
kind: domain
description: Input acceptance
code:
  paths: [tests/reject.py]
---
# Library
Reject absent values. See [test](../../tests/reject.py).
```

Replace vague routes like “see above” with a question such as “When may we accept the result?” linking
to `manual/accept.md#gate`. Use only branches that exist in the target repository.

```markdown
<a id="gate"></a>
## When may we accept the result?

Verify the lease first. Require the same generation to avoid reusing stale results. See [timeout](#late).

| Condition | Action | Next state |
|---|---|---|
| Valid lease and same generation | Accept | Display result |
| Cancelled | Reject | Release the handle and keep the current display |

[Negative case](../../../checks/contract/cases/guard-0.spec) covers late results. Cancellation remains unverified.

<a id="late"></a>
## Timeout

Reject arrivals after the deadline. Return to [acceptance](#gate).
```

## Completion criteria

Check affected routes, callers, prerequisites, old addresses, complete Documents and actual sources.
Report every unverified boundary. Never invent a lease, test, source or approval from an example.
