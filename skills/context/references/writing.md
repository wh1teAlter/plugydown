# Write durable repository knowledge

Use the repository language. Author only Markdown in the authorized candidate. Keep one authoritative
answer per subject. Put exceptions beside the rule and route related topics to it.

## Get the template

For each kind being created or structurally upgraded, use the negotiated Runtime once. This read also
works before Init. Replace `guide` with `domain`, `architecture`, `decision`, `reference` or `reflection` as needed.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"knowledge.inspect","input":{"mode":"template","kind":"guide"}}
```

## Fill from evidence

- For new documents use `pathPattern` relative to the repository, inside the candidate. Replace the
  leading `context/` with the candidate root. Fill `frontMatter` with the real domain, stable name
  and a specific description. Use lowercase kebab-case names. Keep the ID stable across edits.
  For in-place upgrades retain the original header and path exactly.
- For each code.paths entry identify a claim that a change there could invalidate. Keep every such
  source. Link to the owning section for background. Use requires for prerequisites and related
  for optional context. See schemas/document.schema.json.
- Replace Title and each TODO in `body`. Answer `questions` by anchor without copying the prompts.
  Keep distinct ordered H2 anchors and old aliases. Localize headings. Explain each answer before any H3.
  Lead with the answer and its limits. Use sibling headings for independent tasks. Preserve
  existing structure on ordinary Update. Propose any restructuring separately.
- Add `repositoryGuide` to exactly one Domain and identify it in the description. Under ctx-tasks
  link each child to a unique explicit answer heading. For example,
  `[When can a retry proceed?](manual/retry.md#retry-conditions)`. Never store temporary section IDs.
- Describe mechanisms and link to values rewritten at release. Quote exact contract literals.
  Cite the authority and scope for rules. Label observations and recommendations explicitly.
  Follow [Extraction](experience-extraction.md) for supported lessons. Report missing evidence.

## Before handoff

Read the first linked section alone. Verify its answer, exception and public meaning against evidence.
Run [Quality](knowledge-quality.md) checks and report unverified coverage to Main.
