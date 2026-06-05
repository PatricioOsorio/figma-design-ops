# Architecture — Figma Design Ops

## Overview

This project orchestrates Figma design operations through AI agents using the
Model Context Protocol (MCP). There is no application code — the repository contains
only harness configuration, agent definitions, and skills.

## MCP Server

- **Server:** `figma-console-mcp` via `npx -y figma-console-mcp@latest`
- **Requires:** Node.js 18+, Figma Desktop running, Desktop Bridge plugin installed
- **Connection:** Local mode (WebSocket on ports 9223-9232, 106+ tools, full read/write)
- **Config source of truth:** `.opencode/opencode.json` → synced to vendor configs

## Agent Topology

```
orchestrator → designer → auditor
                  ↑
              explore (fallback)
```

| Agent | Role | Tools | MCP Access |
|---|---|---|---|
| orchestrator | Leader, routes tasks | Read-only | No |
| designer | Executes Figma changes | Read + Write + MCP | Yes |
| auditor | Verifies via audits | Read + Write + MCP | Yes |
| explore | Inspects current state | Read + MCP (read-only) | Yes (read) |

## Lane Routing

All tasks use fast lane: `orchestrator → designer → auditor`

## Skills

| Skill | Category | Path | Trigger |
|---|---|---|---|
| figma-export-tokens | Tokens | `.agents/skills/figma-export-tokens/SKILL.md` | "export tokens to CSS/JSON" |
| figma-import-tokens | Tokens | `.agents/skills/figma-import-tokens/SKILL.md` | "import tokens from file" |
| figma-setup-design-tokens | Tokens | `.agents/skills/figma-setup-design-tokens/SKILL.md` | "set up design tokens" |
| figma-manage-variables | Variables | `.agents/skills/figma-manage-variables/SKILL.md` | "create/edit variables" |
| figma-library-variables | Variables | `.agents/skills/figma-library-variables/SKILL.md` | "import library variables" |
| figma-analyze-component-set | Components | `.agents/skills/figma-analyze-component-set/SKILL.md` | "analyze this component" |
| figma-deep-component | Components | `.agents/skills/figma-deep-component/SKILL.md` | "deep inspect component" |
| figma-component-properties | Components | `.agents/skills/figma-component-properties/SKILL.md` | "edit component properties" |
| figma-arrange-component-set | Components | `.agents/skills/figma-arrange-component-set/SKILL.md` | "arrange component variants" |
| figma-generate-component-doc | Components | `.agents/skills/figma-generate-component-doc/SKILL.md` | "document this component" |
| figma-audit-accessibility | Audit | `.agents/skills/figma-audit-accessibility/SKILL.md` | "accessibility scorecard" |
| figma-lint-design | Audit | `.agents/skills/figma-lint-design/SKILL.md` | "lint this page/frame" |
| figma-scan-code-accessibility | Audit | `.agents/skills/figma-scan-code-accessibility/SKILL.md` | "scan HTML for a11y" |
| figma-check-design-parity | Audit | `.agents/skills/figma-check-design-parity/SKILL.md` | "check design vs code parity" |
| figma-design-system-inventory | Inventory | `.agents/skills/figma-design-system-inventory/SKILL.md` | "inventory the design system" |
| figma-annotations | Metadata | `.agents/skills/figma-annotations/SKILL.md` | "add annotations" |
| figma-comments | Metadata | `.agents/skills/figma-comments/SKILL.md` | "manage comments" |
| figma-version-history | History | `.agents/skills/figma-version-history/SKILL.md` | "show version history" |
| figma-generate-changelog | History | `.agents/skills/figma-generate-changelog/SKILL.md` | "generate changelog" |
| figma-blame-node | History | `.agents/skills/figma-blame-node/SKILL.md` | "blame this node" |
| figma-slides | Slides | `.agents/skills/figma-slides/SKILL.md` | "create/edit slides" |
| figjam-create-content | FigJam | `.agents/skills/figjam-create-content/SKILL.md` | "create FigJam content" |

## Verification

No lint/test/build. Verification is via MCP audit skills:
1. WCAG accessibility audit (0-100 score per category)
2. Design lint (rule violations by severity)
3. Component analysis (scorecard)

See `harness/docs/verification.md` for details.

## Communication

Default: caveman full.
