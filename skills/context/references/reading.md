# Read only the relevant knowledge

## Procedure

After [negotiation](runtime.md), verify simple code facts in source. For repository knowledge stop once verified.

1. Use a complete startup index or `frontier.query` depth 1 without requiresClosure. For design, cross-domain or delivery work locate ctx-repo-guide by ID or Domain description.
   Read the Domain's ctx-tasks or short domain.md.
2. Unless known on this snapshot, request depth 2 metadata with selectors and `requiresClosure: true`.
   Check strong prerequisites first. Related reading is optional.
3. For known anchors use `section.read` with `mode: "direct"` and check omittedChildren for exceptions. Use subtree for procedures and task indexes.
   Otherwise locate via `document.outline`. Short documents may need just one depth 3 read.
4. Check focused source or tests. Cite document, section and evidence. Report conflicts and gaps. Track visited targets.
   Never fetch remote content merely because it is linked.

## Selection

| Need | Input and boundary |
|---|---|
| frontier.query | Depth 2/3 requires selectors. Only selectors.documentIds yield depth 3 bodies |
| Selectors | Unique domainIds, documentIds, kinds, codePaths or relation with type requires or related and documentId |
| Read or references | documentId plus anchors or sectionIds or both. Decode URL fragments once and omit #. Never persist temporary IDs |
| Snapshot | Reuse snapshotFingerprint for the same document’s section queries. Required for sectionIds. Compare contextFingerprint across documents. Rediscover on drift |
| Coverage | Default subtree includes descendants. direct stops at the next heading. Overlap is deduplicated in document order |
| Ambiguity | Resolve ambiguousAnchors first. Locate a block's section via blockAnchors |
| Links | section.references resolves outgoing links only. Check file contents and exceptions. Report external and unresolved links. Use Upgrade preview to inspect incoming links from Context and named external Markdown |

Standalone HTML anchors precede top-level ATX or Setext headings with at most one blank line. The first is primary, the rest aliases.
Title fragments depend on the renderer. Siblings end a subtree.

Half-open UTF-8 offsets use raw post-YAML bytes, retaining BOM, CRLF and trailing spaces. startByte includes attached anchors,
headingByte locates the heading, directEndByte and endByte bound direct content and subtree. Never mix normalized frontier offsets with these.

## Budget and completion

Paged reads take top-level budget and cursor. Defaults are 100 items, 262144 bytes and 32000 estimatedTokens.
Maxima are 1000, 1048576 and 128000. Bytes count indented JSON including metadata, cursor and final LF.
Tokens estimate compact JSON bytes divided by three rounded up. Outline estimates use raw subtree bytes.

| Result | Next step |
|---|---|
| incomplete with cursor | Keep capability, inputs and budget fixed. Continue required pages. Report any unexamined remainder |
| Stale cursor or snapshot | Refresh the selection. Never splice different versions |
| BUDGET_TOO_SMALL | Use the reported costs if available. Restart with a sufficient budget or request direct content or children |
| RESULT_ITEM_TOO_LARGE | Narrow the selection. For oversized leaves use normalized frontier body pages |
| Empty success | No results in this selection. Report limits before drawing broader conclusions |

For full review finish required pages. Verify contiguous frontier offsets and the `complete` flag, or read the whole authorized file.
Check offset and total. For section.read check titlePath, matchedBy, includesChildren, omittedChildren and fragmentLinks. Partial reads cannot confirm a Document.
