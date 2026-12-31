# Examples for Context users

Examples grant no authority. Follow the selected route with verified inputs from the target repository.

## User requests

| Task | Example request |
|---|---|
| Read | Find the rules, exceptions and evidence for this task. Flag gaps. |
| Init | Build a minimal, complete Context from verified code and conventions. Preserve existing rules and files. |
| Update | Update affected documents. Preserve decisions and verify sources. |
| Audit | Report stale, conflicting, duplicated or unsupported claims and suggest fixes without editing. |
| Prune preview | List claims to retire, automate, link or preserve with evidence and blockers. Do not apply. |
| Status | Report plugin version, writing spec, confirmation coverage and unreviewed scope separately. |

## Upgrade preview and application

> Preview a structural upgrade. Flag working links outside the task routes.

> Preview a knowledge upgrade. Check the evidence and counterexamples. List any new documents or declaration changes that need separate approval.

Preview requests stop at the plan in any language.

> 只预览结构升级，先不写入。

A dry run needs permission for a temporary transaction. Application needs a reviewed plan and explicit scope.

> Apply the reviewed plan only to the view domain. Preserve identities, links, decisions and exceptions. Report checks, changes and remaining gaps.

## Full rebuild

> Preview Reinit. Check affected callers and knowledge at risk. Leave the original tree untouched.

> Apply the reviewed Reinit plan to the entire repository. Recheck the old tree and review omissions before switching.

The inventory is read-only. Keep the same input and budget on every page.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","input":{"reinit":true}}
```

For an explicitly authorized rehearsal only, substitute the reviewed plan fingerprint and real evidence.
A dry run cannot commit.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"transaction","action":"begin","input":{
  "command":"reinit","mode":"deep","scope":{"kind":"repository"},"dryRun":true,"authoring":{"policy":"init"},
  "reinitFingerprint":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","gitEvidencePath":".scratch/evidence/context-rebuild","evidencePaths":["AGENTS.md"]
}}
```

## Prune with code destinations

Only after authorization and review, use the exact files checked. A test path cannot prove execution.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","input":{"capabilityVersion":3}}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"transaction","action":"begin","input":{
  "command":"prune","mode":"deep","scope":{"kind":"domains","ids":["service"]},"dryRun":true,
  "authoring":{"policy":"maintain"},"gitEvidencePath":".scratch/evidence/prune-service","evidencePaths":[],
  "codeRetirements":[
    {"documentId":"service.options","basis":"restatement","releasedPaths":["src/options.ts"],"replacementPaths":["src/options.ts"]},
    {"documentId":"service.diagnostics","basis":"enforced","releasedPaths":["check/retry.ts"],"replacementPaths":["check/retry.ts"],"verificationPaths":["tests/retry.ts"]}
  ]
}}
```

## Wire examples

If the version 2 probe returns this single rejection, try the [legacy probe](runtime.md).
Only the same single rejection there permits the frontier fallback.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","status":"failed","diagnostics":[{"code":"REQUEST_FIELD_UNKNOWN","severity":"error","message":"repository.inspect input contains an unknown field."}]}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"frontier.query","input":{"depth":3,"selectors":{"documentIds":["lib"]}}}
```

### Find and read a section

In the English fixture, each request precedes its response. Use fresh IDs and fingerprints on each run.
Compare `contextFingerprint` across documents. Reuse `snapshotFingerprint` only within one document and version.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"document.outline","input":{"documentId":"lib"}}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"document.outline","status":"success","data":{"bodyBytes":67,"contextFingerprint":"aa55ef123ce071a0ac81769f55709bd128782519a8f07503df48e30514cb2079","documentId":"lib","items":[{"anchors":[],"directEndByte":67,"endByte":67,"estimatedTokens":23,"headingByte":0,"level":1,"sectionId":"h1-1","startByte":0,"title":"Library"}],"offset":0,"related":[],"requires":[],"snapshotFingerprint":"f6cf88b0c4cbf0cca395d95e4882c28381647824ef7f6310d98ef17a8be03236","total":1}}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"section.read","input":{"documentId":"lib","snapshotFingerprint":"f6cf88b0c4cbf0cca395d95e4882c28381647824ef7f6310d98ef17a8be03236","sectionIds":["h1-1"]}}
```

```json
{"capability":"section.read","data":{"bodyBytes":67,"contextFingerprint":"aa55ef123ce071a0ac81769f55709bd128782519a8f07503df48e30514cb2079","documentId":"lib","items":[{"endByte":67,"fragmentLinks":[],"includesChildren":false,"matchedBy":"sectionId","omittedChildren":[],"sectionId":"h1-1","startByte":0,"text":"# Library\nReject absent values. See [test](../../tests/reject.py).\n","titlePath":["Library"]}],"offset":0,"related":[],"requires":[],"snapshotFingerprint":"f6cf88b0c4cbf0cca395d95e4882c28381647824ef7f6310d98ef17a8be03236","total":1},"format":1,"protocol":"plugydown.context.runtime","status":"success"}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"section.references","input":{"documentId":"lib","snapshotFingerprint":"f6cf88b0c4cbf0cca395d95e4882c28381647824ef7f6310d98ef17a8be03236","sectionIds":["h1-1"]}}
```

```json
{"capability":"section.references","data":{"bodyBytes":67,"contextFingerprint":"aa55ef123ce071a0ac81769f55709bd128782519a8f07503df48e30514cb2079","documentId":"lib","items":[{"href":"../../tests/reject.py","kind":"file","path":"tests/reject.py","sectionId":"h1-1","startByte":36}],"offset":0,"related":[],"requires":[],"snapshotFingerprint":"f6cf88b0c4cbf0cca395d95e4882c28381647824ef7f6310d98ef17a8be03236","total":1},"format":1,"protocol":"plugydown.context.runtime","status":"success"}
```

Decode a URL fragment once and omit the leading `#`. Include `snapshotFingerprint` when relying on a prior result.
In the Chinese fixture, this budget fits `gate` after restructuring. Before the upgrade it returns `BUDGET_TOO_SMALL`.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"section.read","input":{"documentId":"view.accept","anchors":["gate"]},"budget":{"items":1,"estimatedTokens":1500}}
```

### Compare an authorized candidate

Use the authorized runId and frozen scope for both queries. Read every page.
Only `upgrade.preview` takes the live preview’s `snapshotFingerprint` and `externalPaths`.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"upgrade.preview","input":{"scope":{"kind":"domains","ids":["view"]},"runId":"00000000-0000-4000-8000-000000000001","snapshotFingerprint":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","externalPaths":["AGENTS.md"]}}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"knowledge.inspect","input":{"mode":"check","scope":{"kind":"domains","ids":["view"]},"runId":"00000000-0000-4000-8000-000000000001"}}
```

## Section mapping and recovery

`node integrations/sections-demo.mjs` uses two temporary repositories, fixed Git evidence and simulated roles.
It omits `authoring` to exercise legacy compatibility. See [Quality](knowledge-quality.md) for Spec 2 checks.

The Chinese fixture keeps the old link, adds a route to `gate` and moves theme settings to `panel-0`.
The timeout exception stays at `late`. The array below is the candidate preview’s `decisions` field.

```json
[
  {"documentId":"view","from":"h1-1","action":"keep","to":["h1-1"],"reason":"保留原入口，增加问题路由"},
  {"documentId":"view.accept","from":"h2-2","action":"move","to":["#gate","#panel-0"],"reason":"保留接纳条件，移动主题参数"},
  {"documentId":"view.accept","from":"h2-4","action":"merge","to":["#panel-0"],"reason":"合并同一显示参数的说明"}
]
```

The English fixture adds a negative test link without a new public anchor. The control domain stays byte-identical.
For a read-only link check, run `node "$UNIT/integrations/sections.mjs"` at the business repository root.
Append only user-selected external Markdown paths. Keep the existing CI confirmation checks.

On a read-only request, report `staged` and stop. Before resuming or abandoning, verify authority, runId and [recovery conditions](recovery.md).
`backup_restored` means the write failed and the original was restored.
Preserve all copies on `manual_recovery` or `no_trusted_copy`.
