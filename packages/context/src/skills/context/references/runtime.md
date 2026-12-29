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

On ready Context (or before absent Init/Status) send this separate probe after ordinary inspection. Recheck activeRun and the tree fingerprint.
Restart inspection on change. Do not add extension fields to old requests.

```json
{"protocol":"plugydown.context.runtime","format":1,"capability":"repository.inspect","input":{"capabilities":true}}
```

Use native sections only for `data.capabilities.sections === 1`, structural preview only for
`data.capabilities.upgradePreview === 1`, and spec 2 checks only when `data.capabilities.knowledgeInspect === 1`,
`recommendedSpec === 2` and `authoring` contains `2` (see [Quality](knowledge-quality.md)). Only a single
`REQUEST_FIELD_UNKNOWN` diagnostic on this exact probe identifies a strict older peer. Keep
[frontier reads](reading.md) on unsupported installations. Require an updated delivery for structural or spec 2
checks. Propagate all other errors, including failures after successful negotiation. An upgrade command first
returns a plan unless an explicit reviewed selection is ready.

## Find the selected workflow

All routes in the main Skill use paths relative to its own directory, even from a command Skill. For a named
command read the installed Markdown below, replacing NAME with the lower-case command. Skip this lookup when the
host already supplied that body. Never invoke a slash command recursively or infer authorization from loading it.

| Host | Command body relative to skills/context/ |
|---|---|
| Claude Code, Cursor | `../../commands/NAME.md` |
| Codex, Antigravity | `../context-NAME/SKILL.md` |
| OpenCode | `../../commands/NAME.md`, except init uses `../../commands/context-init.md` |
| Pi | `../../prompts/NAME.md`, except compact uses `../../prompts/context-compact.md` |

Use the selected guide for operation-specific inputs. [Reading](reading.md) covers discovery, sections, budgets
and cursors. [Audit](audit.md) covers confirmations and CI. [Upgrade](upgrade.md) covers plan and candidate
comparisons. [Transaction](transaction.md) covers Git evidence, actions and approval.
[Examples](examples.md) includes complete wire exchanges. The installed `schemas/runtime.schema.json` defines
the closed shapes. Read only the material relevant to the selected task.
