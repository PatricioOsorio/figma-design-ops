# Multi-vendor Agent Sync

Synchronizes agent definitions and MCP configuration from `.opencode/` (source of truth)
to vendor-specific directories.

## Usage

```bash
node harness/scripts/sync.mjs all      # Sync all vendors
node harness/scripts/sync.mjs claude   # Sync Claude only
node harness/scripts/sync.mjs gemini   # Sync Gemini only
node harness/scripts/sync.mjs github   # Sync GitHub only
```

Or via npm scripts:
```bash
npm run sync          # all
npm run sync:claude   # Claude only
```

## What gets synced

| Source | Target(s) | What |
|---|---|---|
| `.opencode/agents/*.md` | `.claude/agents/`, `.gemini/agents/`, `.github/agents/` | Agent definitions |
| `.opencode/opencode.json` → `mcpServers` | `.claude/mcp.json`, `.gemini/settings.json`, `.github/copilot/mcp.json` | MCP server config |

## How it works

1. Reads each `.md` agent file from `.opencode/agents/`.
2. Parses YAML frontmatter (tools, permissions, mode).
3. Renders vendor-specific format via adapter.
4. Writes to vendor directory.
5. Cleans up stale agent files.
6. Writes companion files (settings.json, README.md).
7. Syncs MCP config from `opencode.json`.
