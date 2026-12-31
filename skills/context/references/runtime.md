# Context Runtime reference

## Locate the installation

Resolve the hinted root against startup cwd, else use the nearest Git root (including worktrees) or startup cwd outside Git.
Resolve ambiguity first. Keep the business cwd. Rediscover on repository change.

Use Node.js 24+ on PATH and the regular, non-symlink `../../runtime/context/main.mjs` inside the complete installation, relative to the main Context Skill.
Cursor local root can be `~/.cursor/plugins/local/context/`. For Antigravity check the Skill path, `agy plugin list --json`, `~/.gemini/config/plugins/` or `.agents/plugins/`.
OpenCode uses `.opencode/runtime/context/main.mjs` in the repository. Never assume hook variables expand in prose.

## Invoke

One UTF-8 JSON value per process on stdin (≤1 MiB). No root in JSON.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","input":{}}
```

Require zero exit and one JSON reply matching protocol, format and capability with a known status.
On transport failure or malformed output preserve any run. See [Recovery](recovery.md).
Never strip rejected fields or use legacy /v1.

| Status | Action |
|---|---|
| success | Inspect facts, coverage and diagnostics. For transactions check outcome and nextAction against authority |
| incomplete | Continue paged reads by cursor. Transaction nextAction never grants authority |
| failed | Stop and report diagnostics and preserved state, except negotiated fallback below |
| no_change | Validation ended without a formal change |
| dry_run | Validation ended without switching. The cleaned run cannot commit |

## Negotiate extensions

On every inspect or probe read diagnostics first. Even without activeRun, WRITE_LOCK_INVALID or ACTIVE_RUN_INVALID means stop and preserve all copies for [Recovery](recovery.md).
A ready tree may have unchecked sources. Probe on ready, absent for Init or legacy for Reinit.
Recheck state, activeRun and tree fingerprint. Reinspect on change.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","input":{"capabilityVersion":2}}
```

Require sections and upgradePreview at 1. Spec 2 also needs knowledgeInspect and templates at 1, recommendedSpec 2 and authoring containing 2.
Only a sole REQUEST_FIELD_UNKNOWN here permits a separate `{"capabilities":true}` probe for sections and upgradePreview.
Only the same sole rejection there permits [frontier reads](reading.md). Report all other errors. Missing capability stops that step. Never drop policy.

## Find the selected workflow

Resolve from the main Skill directory. Substitute the lowercase command for NAME.
Reuse a host-supplied body. Never invoke recursively or infer authority.

| Host | Command body relative to skills/context/ |
|---|---|
| Claude Code, Cursor | `../../commands/NAME.md` |
| Codex, Antigravity | `../context-NAME/SKILL.md` |
| OpenCode | `../../commands/NAME.md`, except init uses `../../commands/context-init.md` |
| Pi | `../../prompts/NAME.md`, except compact uses `../../prompts/context-compact.md` |

Use schemas/runtime.schema.json for closed request and response shapes.
