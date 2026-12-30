# Check knowledge specification 2

Use the [Runtime](runtime.md) extended probe before Init, Update, Prune, Status or Upgrade.
Migrate and Compact preserve Markdown. Report missing capabilities and never downgrade a policy.

## Coverage and Status

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"knowledge.inspect","input":{"mode":"check","scope":{"kind":"repository"}}}
```

Status defaults to the repository. On an absent tree, stop Status and skip live checks for Init.
For authorized Init, check the candidate. Other supported scopes are domains and documents.
For path-scoped maintenance resolve affected IDs for a formal check. Missing IDs intended for creation
are checked in the candidate. Keep one tree and snapshot, read all pages with unchanged input and budget.
Restart on drift. For Status use confirmation.check for the same scope under Audit. Report any unchecked
sources explicitly. Report plugin release, format, recommended spec, scopeStatus, repositoryStatus,
summary counts, gaps, confirmation coverage and unreviewed meaning separately. A local current result
can coexist with repositoryStatus unchecked. AUTHORING_ROUTE_OUTSIDE_TASKS identifies an existing link
outside the task subtree. Separate it from broken addresses. An incoming error identifies the Domain
and the affected targetDocumentId. Report the owner without expanding write access.

## Writing

Include one policy at begin, even on dry runs. Runtime freezes the negotiated spec.
Omit spec in requests unless pinning a required version.

| Workflow | authoring | Gate |
|---|---|---|
| Deep repository Init | `{"policy":"init"}` | All type templates, routes and one global guide |
| Update, promotion, Prune | `{"policy":"maintain"}` | New documents conform, no regressions. Report inherited gaps separately |
| Upgrade apply via Deep Update | `{"policy":"upgrade"}` | Selected documents conform, preserve identities and addresses |

Omit authoring for Migrate and Compact. Only an existing authorized run may inspect a candidate. Add its
runId to check using exactly the frozen scope. Use validate diagnostics directly for path scopes.
For Upgrade use [Candidate comparison](upgrade.md). For ordinary Update retain public addresses even
when there are no known callers. Review any retirement separately under Prune. Follow Transaction
for validation, approval and recovery. Correct only within the grant.

## Human and agent review

Read complete Documents with their actual sources. Test each claim against an exception and check an actual
task from its Domain to the answer, limits and verification. Distinguish present behavior, adopted choice,
conditional experience and proposal. Reject missing rationale, borrowed authority, fabricated incidents,
critical omissions and changed link meaning. Numbers of documents, lines and reflections are never quotas.
Use [Writing](writing.md) for template repairs. Structural checks cannot certify meaning.
