# Context Runtime reference

## Locate the installation

Resolve the reported root relative to startup cwd. Without a hint, use the nearest Git checkout (a worktree can
have a .git file) or the starting directory outside Git. Resolve ambiguous workspaces first. Keep that business
root as cwd even when the shell moves. Repeat discovery when changing repositories.

Resolve `../../runtime/context/main.mjs` from the loaded Context Skill directory. Require a regular non-symlink
file inside the complete installation and Node.js 24+ on PATH. Cursor local installs can use
`~/.cursor/plugins/local/context/`. For Antigravity use the Skill path, `agy plugin list --json` or the shared
plugin directories under `~/.gemini/config/plugins/` or `.agents/plugins/`. OpenCode keeps the executable at
`.opencode/runtime/context/main.mjs` in the business repository. Never assume hook variables expand in prose.

## Invoke

One process per request. Send one JSON value on stdin. Never pass a repository root in JSON.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","input":{}}
```

Require zero exit and exactly one JSON response with matching protocol, format, capability and a known status.
Nonzero exit or malformed output is a transport failure. Preserve any active run and follow
[Recovery](recovery.md). Unknown protocol, missing format and legacy /v1 requests fail. Do not remove fields to retry.

| Status | Meaning |
|---|---|
| success | Operation finished. Inspect returned facts, coverage and diagnostics before claiming a pass |
| incomplete | Follow only the supplied cursor, nextAction, review or recovery requirement |
| failed | Stop that workflow. Report diagnostics and any preserved state |
| no_change | Terminal validation with unchanged formal bytes |
| dry_run | Terminal validation only. The cleaned run cannot be committed |

## Negotiate extensions

On every inspect, including probes, check diagnostics first. WRITE_LOCK_INVALID or ACTIVE_RUN_INVALID
can occur without activeRun even on success. Stop and preserve the run for [Recovery](recovery.md).
For ready Context or before absent Init probe separately. Recheck activeRun and the tree fingerprint.
Restart inspection on change.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","input":{"capabilityVersion":2}}
```

Require version 1 for sections and upgradePreview. For Spec 2 also require knowledgeInspect and templates
at version 1, recommendedSpec 2 and authoring containing 2.
Only a single REQUEST_FIELD_UNKNOWN on this probe permits the legacy probe `{"capabilities":true}`
for sections and upgradePreview. If that probe has the same single rejection, use [frontier reads](reading.md).
Propagate all other errors. Never drop a policy. Missing features require a matching installation.

## Find the selected workflow

Resolve paths from the main Skill directory, even in a command Skill. Replace NAME with the lower-case
command. Skip lookup if the host supplied the body. Never invoke recursively or infer authorization.

| Host | Command body relative to skills/context/ |
|---|---|
| Claude Code, Cursor | `../../commands/NAME.md` |
| Codex, Antigravity | `../context-NAME/SKILL.md` |
| OpenCode | `../../commands/NAME.md`, except init uses `../../commands/context-init.md` |
| Pi | `../../prompts/NAME.md`, except compact uses `../../prompts/context-compact.md` |

Use schemas/runtime.schema.json for closed request and response shapes.
