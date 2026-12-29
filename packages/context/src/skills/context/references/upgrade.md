# Preview and review a knowledge upgrade

## Trigger and authority

Use the Upgrade command for existing format 1 Context. A preview is read-only. No transaction, Git evidence
leaf, persistent confirmation or external edit is authorized. Stop at the plan unless application was explicitly
requested. Follow the main Skill's state rules before reading. Legacy conversion and content upgrades require
separate decisions. After conversion inspect again and start a new plan.

## Inputs

Require negotiated `upgradePreview === 1` and `knowledgeInspect === 1` from [Runtime](runtime.md) (see
[Quality](knowledge-quality.md)). Choose repository, domains or documents. Use optional externalPaths
only for user-named repository-relative Markdown files, up to 128 exact paths. Never infer permission to rewrite
AGENTS.md, host rules, Skills, architecture notes or business code.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"upgrade.preview","input":{"scope":{"kind":"domains","ids":["view"]},"externalPaths":["AGENTS.md"]}}
```

## Procedure

1. Before begin, consume all pages of knowledge.inspect check and upgrade.preview for the same live scope.
   Match their live contextFingerprint. Keep each snapshotFingerprint under its capability name.
   Classify each document as keep, structure, extract, defer or separate grant.
   Separate evidence drift from structural gaps. Resolve critical missing facts first. For knowledge depth
   also consult [Extraction](experience-extraction.md). If an old public name conflicts with a new role, defer.
   Keep the original scope, external inventory, paths, IDs and beforeHash.
   Trace Domain routes, headings, explicit anchors, outgoing links, inbound callers, requires, related and sources.
   Outside callers include Context and the named external files only. State what was not scanned.
2. Use outlines and references to locate the relevant content. Review complete affected originals, source facts,
   conditions, reasons, exceptions and negative tests. For unclear facts obtain a read-only Investigator review.
   Treat byte-identical inventory rows and changed=0 as the baseline. Propose changes separately.
3. Route tasks to standalone answers. Keep stable addresses and aliases, important trade-offs and executable
   evidence. Preserve short answers. For a detailed rewrite consult [Writing](writing.md). Keep rules without
   verified checks and suggest an engineering follow-up. Separate current behavior, targets and proposals.
4. Trace every substantive old section including the preamble to one or more proposed destinations. Preserve
   unresolved material and list conflicts. Skip unchanged work. Keep this mapping in the review only.

## Candidate comparison

Only authorized Upgrade apply uses a Deep Update transaction. Recompute both live snapshots before begin.
For each candidate comparison, pass the same runId and frozen scope to both queries. Only upgrade.preview
accepts externalPaths, decisions and its original snapshotFingerprint. For knowledge.inspect send only
mode, spec, scope and runId inside input. Keep budget and cursor at the top level.
With runId, upgrade.preview reports the live contextFingerprint and knowledge.inspect reports the candidate
tree. Compare their candidateFingerprint values instead. Candidate bytes may change during validation as
Runtime derives records. Compare both fresh candidate fingerprints with validate only on ready_for_review.
Stop on dry_run or no_change. Neither outcome leaves a candidate to inspect.

## Decision Table

| Finding | Action |
|---|---|
| Ambiguous address, missing evidence, unresolved critical conflict or candidate errors above zero | Identify the affected question and block approval |
| Paths, IDs, front matter, public addresses, sources or relations would change | Preserve the original. Request separate authorization for that change |
| Deletion, cross-document merge or out-of-scope edits | List separately with callers and evidence. Never enlarge the current grant |
| Only readability suggestions | Review for usefulness. No mandatory migration |
| New scope, stale snapshot or changed source | Recompute the relevant plan and show material changes. Never reuse approval |

## Output

Give a per-Document summary and compact JSON containing target spec, scope, depth, externalPaths, both named snapshot fingerprints and the
affected Documents. Include documentId, path, beforeHash, old-to-new mapping, reasons, callers, evidence,
conflicts, unknowns, skipped work and estimated costs. Distinguish bytes from estimated tokens.
For external files suggest ownership and deduplication while keeping host-specific semantics in place.

## Completion criteria

A preview ends with the plan and outstanding decisions. Make no claim that changes were written.
Formal knowledge.inspect errors are planning inputs. Candidate checks must pass for the selected batch.
For authorized application select **Upgrade apply** in the main Skill and follow the Upgrade command.
If a legacy link is outside ctx-tasks, preserve it and expose it in that subtree. Include necessary Domain
owners in the proposed plan. Never silently widen a reviewed selection to edit those owners.
The [examples](examples.md) include a trace and interruption scenario.
