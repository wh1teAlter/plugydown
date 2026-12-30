# Read only the relevant knowledge

## Procedure

After inspection and [negotiation](runtime.md), stop when the question is answered and verified.
For a simple code fact, go straight to the relevant source. Use this workflow for repository knowledge.

1. Reuse a complete startup index. Otherwise use `frontier.query` depth 1 without requiresClosure.
   For design, cross-domain changes and delivery, use the named repository guide or locate ctx-repo-guide
   via Domain descriptions. Read the selected Domain's ctx-tasks or short domain.md.
2. Use depth 2 metadata with selectors and `requiresClosure: true` unless already known on this snapshot.
   Check strong prerequisites before the target. Related documents are optional.
3. For a focused answer at a known anchor use `section.read` with `mode: "direct"`. Check omittedChildren
   and follow relevant exceptions. Use subtree for task indexes or a whole procedure. Otherwise locate
   via `document.outline`. For short documents prefer one depth 3 read. Use `section.references` for
   caller or target questions. Track visited targets.
4. Verify against focused repository source or tests. Cite the document, section and evidence.
   Never fetch remote content merely because it is linked. Report conflicts and gaps.

## Selection

| Need | Input and boundary |
|---|---|
| Metadata or compatible full read | frontier.query accepts depth and selectors. Depth 2 or 3 requires a selector. Only explicit documentIds yield depth 3 bodies |
| Selectors | Unique domainIds, documentIds, kinds, codePaths or relation with type requires or related and documentId |
| Addresses | Supply documentId and anchors or sectionIds, or both. Decode names once without the leading hash. sectionIds require snapshotFingerprint |
| Follow-up | Always pass the originating snapshotFingerprint. A version, tree or target change requires fresh discovery |
| Coverage | Default subtree includes descendants. mode direct stops before child headings. Overlap is deduplicated in document order |
| Ambiguity | Resolve ambiguousAnchors explicitly. blockAnchors identify paragraph or list entries within a containing section. Never persist temporary IDs |
| References | fragment and document-fragment can locate exceptions. document points to a whole Document. Check file content independently. Report external and unresolved targets |

Explicit standalone HTML names precede the heading, optionally separated by a blank line. The first name is primary.
Additional names are aliases. Ordinary title fragments depend on the renderer. Only top-level ATX or Setext headings
define boundaries. Shared business names do not extend a section through a sibling.

Intervals are half-open UTF-8 byte ranges. Outline startByte includes attached anchors, headingByte locates the heading,
directEndByte ends direct content and endByte ends the subtree. Section text uses raw body bytes after YAML, including
a body BOM, CRLF and trailing spaces. Frontier body offsets use normalized text. Never mix their coordinates.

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

For complete review consume every needed page. Check frontier body complete and contiguous offsets, or read the
entire authorized file. For sections check offset and total, titlePath, matchedBy, includesChildren, omittedChildren
and fragmentLinks. Partial reads never establish whole-Document review or confirmation.
