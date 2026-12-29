# Check knowledge specification 2

## Probe

After ordinary `repository.inspect` and state handling, use the unified capability probe in [Runtime](runtime.md)
before Init (even absent), Update, Prune, Status or Upgrade. Migrate and Compact preserve Markdown and do not
require spec 2.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","input":{"capabilities":true}}
```

Read `data.capabilities.pluginVersion` for Status. Require `knowledgeInspect === 1`, `recommendedSpec === 2` and
`authoring` containing `2`. If an older peer rejects the probe with a single `REQUEST_FIELD_UNKNOWN` or omits
`knowledgeInspect`, continue compatible reading and require a matched distribution before using spec 2 checks.
Propagate all other failures. Never silently remove a policy to retry.

## Coverage and Status

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"knowledge.inspect","input":{"mode":"check","spec":2,"scope":{"kind":"repository"}}}
```

Use repository, domains or documents. Check the entire repository for Status unless explicitly scoped.
For path-scoped maintenance resolve affected IDs for a formal check. Missing IDs intended for creation
are checked in the candidate. Keep one tree and snapshot, read all pages with unchanged input and budget.
Restart on drift. For Status use confirmation.check for the same scope under Audit. Report any unchecked
sources explicitly. Report plugin release, format, recommended spec, scopeStatus, repositoryStatus,
summary counts, gaps, confirmation coverage and unreviewed meaning separately. A local current result
can coexist with repositoryStatus unchecked. AUTHORING_ROUTE_OUTSIDE_TASKS identifies an existing link
outside the spec 2 task subtree.
Report it separately from broken addresses. Read-only work never writes a candidate or preference.
Never claim semantic approval from success, a matched confirmation or a complete structure.

## Writing

Include exactly one policy in begin input for these workflows, including dry runs.

| Workflow | authoring | Gate |
|---|---|---|
| Deep repository Init | `{"spec":2,"policy":"init"}` | Complete structure, task links and one global guide |
| Update, promotion, Prune | `{"spec":2,"policy":"maintain"}` | No new errors, old gaps reported separately |
| Upgrade apply via Deep Update | `{"spec":2,"policy":"upgrade"}` | Selected documents conform, preserve identities and addresses |

Omit authoring for Migrate and Compact. Only an existing authorized run may inspect a candidate. Add its
runId to check using exactly the frozen scope. Use validate diagnostics directly for path scopes.
For Upgrade follow [Candidate comparison](upgrade.md) before validate and again only on ready_for_review.
Both checks must have zero blocking issues for the batch. Stop on dry_run or no_change.
Bind approval to the validated candidateFingerprint and sourceEvidenceFingerprint.
Never approve with stale evidence, missing mappings or unresolved
exceptions. candidate_edit_required leaves work editable. Correct only within the grant.

## Human and agent review

Read complete Documents with their actual sources. Test each claim against an exception and check an actual
task from its Domain to the answer, limits and verification. Distinguish present behavior, adopted choice,
conditional experience and proposal. Reject missing rationale, borrowed authority, fabricated incidents,
critical omissions and changed link meaning. Numbers of documents, lines and reflections are never quotas.
Only mention an upgrade once during relevant maintenance, after checking actual gaps. Respect dismissal,
never interrupt unrelated work and never infer consent from an installed plugin. Without a verified host
preference mechanism, promise silence only for this session. Never write personal notification state yourself.
An explicit preview or Status request always remains available.
