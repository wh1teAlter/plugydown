# Context Runtime Reference

This is the only shared invocation reference for the private Plugydown Context Runtime. Use it from the business
repository where the plugin is installed; never assume access to the Plugydown source repository.

Resolve the root reported by SessionStart relative to the directory where the session started. Keep
that root as the working directory of later Runtime processes even when the shell moves into a subdirectory.
If the hint is missing, use the nearest Git checkout (including a worktree with a `.git` file) or the original
working directory outside Git. For multiple workspaces, identify the target checkout before querying it.
Re-evaluate the root when switching repositories.

## Locate and call

Resolve `../../runtime/context/main.mjs` from the directory containing the loaded Context `SKILL.md`. Confirm that the
resolved target is a regular non-symlink file inside the installed plugin. Start it with the business repository root as
`cwd`. Do not pass a repository root in JSON. Node.js 24 or later must be available as `node` on PATH.

Use the loaded Skill's source path on Claude Code, Codex, Cursor, and Pi. For Cursor local installs, the complete
Plugin is also at `~/.cursor/plugins/local/context/`. For Antigravity (CLI, App, and IDE share `~/.gemini/config/plugins/`
and project-level `.agents/plugins/`), if the Skill source path is absent, run `agy plugin list --json` or check those
plugin directories to locate the installed `context` Plugin; its Runtime is `runtime/context/main.mjs`.
On OpenCode, resolve `.opencode/runtime/context/main.mjs` from the actual business repository root. Never assume
Hook configuration variables are expanded inside Skill text or arbitrary shell commands. Keep the whole installed
delivery unit, including Skills, Runtime, role resources, and licenses.

One process accepts exactly one JSON value on stdin and emits exactly one JSON response on stdout:

```sh
node "<resolved-runtime-path>" <<'JSON'
{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","input":{}}
JSON
```

Require Node 24+, a regular non-symlink installed Runtime, and the business repository root as cwd. Do not pass a root
in JSON. Nonzero exit, invalid JSON or multiple responses are transport failures. A product response always contains
`protocol`, `format`, `capability`, `status`; optional `data`, `cursor`, `diagnostics` depend on status. Format is one
compatibility generation shared by wire, metadata and temporary state; compatible plugin upgrades do not change hashes.
Old `/v1` wire requests and unknown format fail. Do not retry them by deleting format or pretending migration occurred.

## Read capabilities

| Capability | Input / meaning |
|---|---|
| `repository.inspect` | optional `selectedDocumentIds` OR `migration: true` OR standalone `capabilities: true`; missing, legacy, invalid, ready and active run discovery |
| `frontier.query` | `depth: 1|2|3`, optional `selectors`, `requiresClosure`; current Markdown is the content authority |
| `document.outline` | headings and anchors in one Document, raw UTF-8 ranges and snapshot |
| `section.read` | selected full sections or direct content only |
| `section.references` | outbound links for the same selection |
| `upgrade.preview` | scoped inventory or comparison against an authorized Update candidate |
| `graph.validate` | `{}`; checks structure, record integrity and all declared sources; success is not semantic confirmation |
| `confirmation.check` | optional `scope` (repository default), `explain` (false default); derived match facts |
| `confirmation.retention` | `{}`; unpaged counts and retention plan fingerprint; complete sources required |
| `delta.compute` | `gitEvidencePath`, `scope`; scoped mismatches, changed paths, source impact and reading prerequisites |
| `growth.measure` | `{}`; current metrics and optional convergence baseline |
| `feedback.match` | `context`, `observedBehavior`, `outcomeOrCorrection`, `reuseBoundary` |

A scope is exactly one of `{"kind":"repository"}`, `{"kind":"domains","ids":["domain"]}`,
`{"kind":"documents","ids":["domain.guide"]}`, or `{"kind":"paths","paths":["src/file.ts"]}`.
IDs are unique and nonempty. Source patterns use the restricted grammar in `schemas/document.schema.json`.
Frontier selectors accept unique `domainIds`, `documentIds`, `kinds`, `codePaths`, or a relation selector with
`type: requires|related` and `documentId`. Depth 2/3 requires a selector.

Paged reads accept `budget` and `cursor`. Default: 100 items, 262144 bytes, 32000 estimated tokens. Hard maximum:
1000 items, 1048576 bytes, 128000 estimated tokens. Follow an unchanged query's cursor; a page is not the complete result.
Changed Context, selected sources, input or capability invalidates continuation. Never treat incomplete data as CI success.

## Confirmation facts and CI

Current data is in `context/.meta/manifest.json` and `.meta/confirmations/<document-id>/<key>.json`. Each immutable record
has exactly `documentId`, `frontMatterFingerprint`, `bodyFingerprint`, `sourceFingerprint`. Its key binds the whole tuple
and format; fields from different records cannot be combined into an approval. Current state is computed, never stored.

`confirmation.check` reports scope `{kind, requestFingerprint}`, structureState, recordStore state/coverage, sourceState,
snapshotFingerprint, summary and paged items. Summary covers all repository Documents: checked is the selected count,
matched/unmatched/unavailable partition checked; unchecked is outside scope. Counts describe the complete snapshot,
not the current page. Record integrity is currently checked repository-wide even when sources are selected locally.

Each item has documentId, path, sourceState and confirmationState:

- `matched`: currentKey equals a validated matchedKey. Inputs are unchanged from one recorded confirmation.
- `unmatched`: sources are readable, but the complete current tuple is absent. `documentContentKnown` says whether
  any record has the same front matter and body; source-only drift remains distinguishable from a new combination.
- `unavailable`: no currentKey can be computed from complete sources; diagnostics explain missing/unreadable/unsafe input.
- `unchecked`: reserved for inputs not sampled. Scope coverage must never be inferred from structure validation alone.

`explain: true` returns `NO_CONFIRMATION`, `SOURCE_BASIS_CHANGED`, `DOCUMENT_CONTENT_UNKNOWN` or `SOURCE_UNAVAILABLE`.
A missing source is not a sentinel hash. A successful check with unmatched/unavailable items is not a passing CI gate.
CI must parse format, status, full repository scope, counts and all pages. Its policy must be explicitly chosen:
`exact_basis` requires all matched; `content_guard` additionally allows source-only drift when documentContentKnown is
true and all sources/structures are valid. The latter must report drift. Runtime exposes facts and does not select or
weaken repository policy. Do not change an existing CI gate as part of ordinary Context maintenance.

## Git evidence

Runtime never invokes Git. The host collects fixed evidence into its unique `.scratch/evidence/<id>/` leaf:

```text
head.txt
mid-operation.json
status.bin
diff.bin?          # appears together with comparison.json
comparison.json?   # {"kind":"two-tree","base":"<full object ID>","head":"<full object ID>"}
```

Collect HEAD and `git status --porcelain=v2 --branch -z --untracked-files=all` as raw bytes. mid-operation is exactly
`{"active":false}` or `{"active":true,"kind":"rebase"}`; allowed kinds also include merge, cherry-pick, revert and bisect.
When historical comparison is useful, first fix base/head object IDs and collect `git diff --name-status -z <base> <head>`.
Resolve merge-base explicitly if desired. comparison.head must equal head.txt. Check HEAD/Git operation state again
before using collected evidence; discard and recollect your own leaf if it moved. Do not line-split or rewrite NUL data.
No comparison means `historyCoverage: not_provided`, not “no historical changes”. Confirmation checks do not require Git
history, branch names or a repository baseline; squash, shallow clones and inaccessible old revisions do not alter keys.

## Transactions

Semantic writes require explicit Init/Update/Prune/Migrate authorization. All use the existing candidate, lock, validation,
semantic review, two-fingerprint approval, whole-directory switch and recovery contract.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"transaction","action":"begin","input":{
  "command":"update","mode":"deep","dryRun":false,"scope":{"kind":"documents","ids":["domain.guide"]},
  "gitEvidencePath":".scratch/evidence/context-update","evidencePaths":[],"confirmedDocumentIds":["domain.guide"]
}}
```

Commands: init/update/prune/migrate/compact. Init/Migrate/Compact require repository scope; Init/Prune/Migrate/Compact require Deep. evidencePaths
is required and may be empty: normal transactions still bind every candidate Document's actual declared sources.
Update may begin with missing sources or unmatched confirmations; the candidate must fix invalid declarations before
validation can succeed. Unsafe declarations, damaged records, conflicts and concurrent writers remain rejected.

confirmedDocumentIds is optional, Update-only, fixed at begin and within scope. List only Documents actually reviewed
against current sources and found accurate. Runtime also derives records for authorized new or content-changed surviving
Documents; path-only moves do not require new records. Deleted Documents leave historical confirmations intact. Scope
is permission, not evidence that every scoped Document was reviewed. The final candidate and every new record require
semantic review before Main Assistant approval. Recorder cannot modify `.meta`.

`validate` and `resume` take `{runId}`; resume optionally accepts `disposition: abandon` for fresh staged/validated runs.
`commit` takes `{runId, approval:{approved:true,candidateFingerprint,sourceEvidenceFingerprint,summary}}`.
Use the two exact returned fingerprints and a nonempty short review summary. Changes invalidate old approval.
Revalidation removes only obsolete records generated by this run. It never overwrites or deletes historical records.
Update preserves both baselines; Init/Prune create/update convergence only. Legacy repository baseline remains inert.

## Central retention (0.9+, format remains 1)

`confirmation.retention` takes `{}` and returns a complete unpaged summary with beforeCount, afterCount, removedCount,
activeIdentityCount, retiredIdentityCount, triggered and planFingerprint, plus contextFingerprint/snapshotFingerprint.
It accepts neither budget nor cursor. Invalid records or unavailable sources fail; no partial plan is returned.

Only the repository's authorized single maintenance coordinator may begin `compact`, Deep, repository scope, without
confirmedDocumentIds. It requires a clean checkout, readable sources and no Git operation. The begin freezes the plan,
source evidence and permissions. Any change requires abandoning and beginning again. Ordinary commands remain append-only.

Compact validation returns `ready_for_review` with `nextAction: retention_review` and a retention summary. This is
mechanical review, not semantic document approval; repository-authorized CI can approve its exact fingerprint pair.
No Recorder edits are permitted. The same validate/commit/resume and recovery actions apply. A dry run still ends at validate.

Active IDs retain up to ten records, protecting current matches and content evidence; retired IDs retain one actual
record to prevent directory-rename inference. An identity above twenty records triggers automatic batching, not a
schema error. Never perform this deletion independently in topic/release branches. The host must enforce one mainline
producer, ordinary PR append-only checks and actual merge-queue fact preservation; see the delivered integrations guide.

Stored files, keys and format remain readable/writable by 0.8. The older client cannot execute compact or recover a
compact run. Installation alone does not enable automatic maintenance, and an unmerged topic may retain extra records.

## Migration

Old root `context/meta.json` is read only for discovery/explicit migration; both old and new entries together are invalid.
Use inspect `migration: true` for a complete paged `import-trusted` preview. Migrate begin requires
`migrationStrategy: import-trusted|reconfirm` with no default. Import copies exact old tuples except reviewRequired=true;
reconfirm imports none. Neither rehashes current content into a historical confirmation. Existing Markdown paths, bytes,
permissions and baselines survive unchanged. The old entry is removed only in the candidate directory switch.

Migration binds the original Context tree and derived candidate; it does not claim current sources were reviewed, and
missing sources do not prevent historical conversion. Explicit evidencePaths, if supplied, still bind current files.
Follow the Migrate command for Investigator conversion review and final approval. A dry run terminates at validate.
Upgrade paired clients and CI before merging new layout. Resolve old active transactions with the compatible old Runtime;
never change lock/run version labels or create fake source files to bypass a migration check.

## Outcomes and ownership

| Outcome | Required next action |
|---|---|
| staged | Edit authorized candidate Markdown, then validate |
| migration_staged | Validate; no role edits |
| ready_for_review | Review candidate and sources, then approve the bound fingerprints |
| candidate_edit_required | Correct candidate/inputs and validate, or abandon safely |
| candidate_stale | Validate and obtain fresh approval |
| approval_mismatch | Review and approve the current pair |
| active_run | Resume that run; do not delete its lock |
| snapshot_stale | Old run is cleaned; recollect evidence and begin again |
| no_change | Formal bytes unchanged; run cleaned |
| validated with dry_run | Validated only; cleaned run cannot be committed |
| committed / candidate_completed | Verified candidate is live; cleanup completed |
| backup_restored | Original tree restored; operation failed, migration remains legacy |
| manual_recovery / no_trusted_copy | Keep all copies and lock for human recovery |

success/no_change/dry_run, safe pre-write failure and trusted-backup restoration clean only workflow-owned evidence/run/
lock leaves. Preserve continuable and manual-recovery scenes. Host cleans its own Investigation at a safe terminal point.
Transport failure preserves any established transaction; report failure instead of treating it as absent Context.

Temporary paths are exactly `.scratch/evidence/<id>/`, `.scratch/runs/<runtime-uuid>/`, `.scratch/locks/context-write/`,
`.scratch/investigations/<slug>-<8-hex-identity>.md`, `.scratch/feedback/<slug>-<8-hex-identity>.md`. Use lowercase names,
no timestamps, and never delete collections or unknown siblings. No lock expiry by PID/time. Promoted Feedback is removed
only after successful commit; otherwise retain it. Formal confirmation files are collaboration evidence, not cache.

## 章节与升级协议扩展

格式仍为 1。先用上文普通 inspect，处理 activeRun、状态与诊断。ready 后单独协商一次，勿向旧查询添加新字段。

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","input":{"capabilities":true}}
```

成功时读取 `data.capabilities`。仅在 `sections: 1` 时调用章节能力，仅在 `upgradePreview: 1` 时调用升级检查。
严格旧版会对这个独立请求返回如下失败。仅对该探测的单一 REQUEST_FIELD_UNKNOWN 识别为旧协议。
格式、传输、结构、锁、未知错误及已协商能力自身的失败照常处理。未支持升级检查时提示更新完整插件，
不可假称检查通过。未支持章节时保留 L1 → 域入口 → L2 和强前置 → 选定全文的旧流程。

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","status":"failed","diagnostics":[{"code":"REQUEST_FIELD_UNKNOWN","severity":"error","message":"repository.inspect input contains an unknown field."}]}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"frontier.query","input":{"depth":3,"selectors":{"documentIds":["lib"]}}}
```

### 发现和读取

以下请求与完整响应来自随附英文样例。实际请求使用本次返回的 ID 和指纹，逐条送入标准输入。插件版本改变后刷新章节和升级快照。
需跨文档比较时核对 contextFingerprint。不同文档各用自己的 snapshotFingerprint。

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"document.outline","input":{"documentId":"lib"}}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"document.outline","status":"success","data":{"bodyBytes":67,"contextFingerprint":"aa55ef123ce071a0ac81769f55709bd128782519a8f07503df48e30514cb2079","documentId":"lib","items":[{"anchors":[],"directEndByte":67,"endByte":67,"estimatedTokens":23,"headingByte":0,"level":1,"sectionId":"h1-1","startByte":0,"title":"Library"}],"offset":0,"related":[],"requires":[],"snapshotFingerprint":"4eb0201077e6c867c3049be9efbb3b71ab46a5724a501dc59721122f922dff27","total":1}}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"section.read","input":{"documentId":"lib","snapshotFingerprint":"4eb0201077e6c867c3049be9efbb3b71ab46a5724a501dc59721122f922dff27","sectionIds":["h1-1"]}}
```

```json
{"capability":"section.read","data":{"bodyBytes":67,"contextFingerprint":"aa55ef123ce071a0ac81769f55709bd128782519a8f07503df48e30514cb2079","documentId":"lib","items":[{"endByte":67,"fragmentLinks":[],"includesChildren":false,"matchedBy":"sectionId","omittedChildren":[],"sectionId":"h1-1","startByte":0,"text":"# Library\nReject absent values. See [test](../../tests/reject.py).\n","titlePath":["Library"]}],"offset":0,"related":[],"requires":[],"snapshotFingerprint":"4eb0201077e6c867c3049be9efbb3b71ab46a5724a501dc59721122f922dff27","total":1},"format":1,"protocol":"plugydown.context.runtime","status":"success"}
```

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"section.references","input":{"documentId":"lib","snapshotFingerprint":"4eb0201077e6c867c3049be9efbb3b71ab46a5724a501dc59721122f922dff27","sectionIds":["h1-1"]}}
```

```json
{"capability":"section.references","data":{"bodyBytes":67,"contextFingerprint":"aa55ef123ce071a0ac81769f55709bd128782519a8f07503df48e30514cb2079","documentId":"lib","items":[{"href":"../../tests/reject.py","kind":"file","path":"tests/reject.py","sectionId":"h1-1","startByte":36}],"offset":0,"related":[],"requires":[],"snapshotFingerprint":"4eb0201077e6c867c3049be9efbb3b71ab46a5724a501dc59721122f922dff27","total":1},"format":1,"protocol":"plugydown.context.runtime","status":"success"}
```

已知稳定名称时一次直接读取，名称按原字符传入，不加 #，路径中的片段先按 URI 解码一次。
可选 snapshotFingerprint，依赖先前结果时必须传入。以下使用中文多域样例，预算是示例输入。

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"section.read","input":{"documentId":"view.accept","anchors":["gate"]},"budget":{"items":1,"estimatedTokens":1500}}
```

- 目录按 CommonMark 顶层 ATX、Setext 标题排序，前言为 level 0。所有范围从 YAML 结束行之后
  的原始正文起算，UTF-8 左闭右开，保留正文 BOM、CRLF、行尾空格和末尾换行。startByte 包括绑定
  的独占行锚点，headingByte 指向标题所在行，directEndByte 截止下一标题，endByte 截止下一同级或
  更高标题。首个标题前仅有空白时一并保留。旧 body.startByte 在规范化正文上计数，只有两份字节相同
  时才能直接互换。旧指纹和确认保持不变。
- 独占行 `<a id="gate"></a>` 或 `<a name='gate'></a>` 可连续出现，允许间隔一空行。
  anchors 首项为主名称，其余为别名。多标题共享业务区时显式地址只指向实际目标。blockAnchors 给出
  段落或列表入口和位置，通过所属节读取。ambiguousAnchors 标记同名歧义，按该名称读取会失败。
  sectionId 是快照内临时地址，不要写进 Markdown。使用 sectionIds 必须带 snapshotFingerprint。
- read 和 references 至少提供 anchors、sectionIds 之一，可混选。mode 缺省 subtree，direct 只取直属。
  按文档顺序合并重叠，titlePath 定位，includesChildren 表示实际覆盖，omittedChildren 列出未选择的
  直接子节，fragmentLinks 提示后续追读。它们不会推断哪一条是语义例外。结合目录、路由和引用核实。
  success 仅表示当前选择读完。requires 是文档前置，related 是可选关系，引用不会改变它们。
- 引用按出现位置返回。fragment、document、document-fragment、file、external、unresolved 分别表示
  本篇片段、跨篇文档、跨篇片段、普通文件、外部目标及无法解析。只解析 Markdown 链接和引用式链接。
  明确区分显式锚点、块和常见标题片段提示。不执行内容，不联网，不跟随循环或符号链接，不自动取正文。
  文件仅核对存在性，普通文件内的片段、宿主特定 slug、脚本生成入口、HTML 超链接和语义均需另验。
- 返回 total、offset，incomplete 带 nextAction=continue 和顶层 cursor。续页保持能力、输入、预算不变。
  快照或游标过期时刷新，切勿拼接不同快照。目录估算为子树原始字节数除以三向上取整。响应字节按缩进
  JSON 含末尾 LF，估算 token 按紧凑 JSON 的 UTF-8 字节数除以三向上取整，包含元数据和游标。
  单项过大会报告所需预算，不返回无进展游标。BUDGET_TOO_SMALL 可提高预算并从头请求，或改选直属
  内容、子节。RESULT_ITEM_TOO_LARGE 超过硬限制，必要时用原全文分块。失败诊断使用原有协议错误封套，
  极小预算可能连错误封套都容不下。空引用集正常返回空数组。

### 升级检查

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"upgrade.preview","input":{"scope":{"kind":"domains","ids":["view"]},"externalPaths":["AGENTS.md"]}}
```

scope 必填，仅 repository、domains、documents。externalPaths 可省略，最多 128 个明确的仓库相对
Markdown 路径。首次预览不需要事务或 Git 证据。逐页收集 document、mapping、link、caller、external。已改候选另有 destination 行，包含新标题、临时 ID 和直属范围。
summary 统计完整范围的 documents、changed、errors 和 suggestions。只读盘点的 changed 为零，
拟重写内容由角色审阅后补充。errors 或未决关键冲突阻止批准。建议无需强制修复。
`modified` 和前后摘要比较原始正文，字节与估算值不代表模型实际消耗。

复查原计划时在 input 加 snapshotFingerprint。候选比对还要加当前 Update 的 runId 和可选 decisions，
每个元素为 `{"documentId":"lib","from":"h1-1","to":["h1-1"],"action":"keep","reason":"Link verified test"}`。
action 可选 keep、move、merge、reference、defer。旧节去向须唯一声明，to 可以有多个目标。
候选范围须与 begin 相同，外部文件必须列入 evidencePaths，省略 confirmedDocumentIds。
比对发生在 validate 前和正式 validate 后。后者需要核对 candidateFingerprint，审批双指纹仍取自 validate。
具体角色协议、成功与失败演练只在维护时加载同目录的 `upgrade.md`。
