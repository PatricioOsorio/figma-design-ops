# AGENTS.md — Figma Design Ops Harness

> Entry point for every agent in this repository.
> Goal: orchestrate Figma design operations via MCP with structured quality gates.

---

## 1) Objectives and SLOs

- Primary objective: reliable, audited Figma design changes via AI agents.
- Quality objective: every design change verified by MCP audit skills before close.
- Cost objective: minimize repeated Figma exploration and MCP calls across subagents.

### Execution SLO targets

- `fast lane` p50 <= 5 minutes, p95 <= 8 minutes.
- `first-pass success` >= 80%.

## 2) Canonical startup (mandatory)

1. Read `harness/progress/current.md`.
2. Read `harness/feature_list.json`.
3. Build/update a single context artifact: `harness/progress/context_<feature>.json`.
4. If missing, clone from `harness/progress/context_template.json` and fill all required keys before delegation.

## 3) Agent topology

| Agent | Role | MCP Access | Writes Code |
|---|---|---|---|
| `orchestrator` | Leader — routes, coordinates, enforces policy | No | No |
| `designer` | Executes Figma changes via MCP skills | Yes (read+write) | No |
| `auditor` | Verifies changes via MCP audit skills | Yes (read+write) | No |
| `explore` | Read-only Figma state inspector | Yes (read-only) | No |

No agent writes application code. All changes happen in Figma via MCP tool calls.

## 4) Lane routing policy

### Fast lane (only lane)

All tasks use the fast lane:

`orchestrator → designer → auditor`

Flow (strictly sequential, no parallel subagents):
- Orchestrator builds context, routes to designer.
- Designer reads skills, executes MCP operations.
- Auditor verifies via audit skills, emits verdict.
- If REJECTED: one fix pass through designer, then auditor again.

Concurrency rule:
- Never launch multiple subagents in parallel for the same feature.
- Never launch more than one `designer` instance at once.
- Never launch more than one `auditor` instance at once.
- Rework loop is serial only: `designer (fix pass) → auditor (recheck)`.

## 5) Context contract (anti re-discovery)

`harness/progress/context_<feature>.json` is source of truth for every subagent call.

Minimum required keys:
- `feature`, `figma_file`, `figma_page`, `complexity`, `lane`
- `tasks` (T1...Tn + status + description)
- `target_nodes` (create/modify/audit arrays)
- `skills_required` (array of `{name, path, reason}` — `path` must point to an existing `SKILL.md`)
- `constraints` (design system, naming conventions, variable collections)

Rule: subagents must consume this file first and avoid re-reading global docs unless a field is missing.

Mandatory designer order:
`skills → reference state → execute → verify`

The orchestrator must always pass:
- `skills_required` with explicit paths to `SKILL.md` files (names without paths forbidden)
- `target_nodes` with specific Figma node paths/names
- `forbidden_actions` (`no broad Figma exploration`, `no feature status updates by designer`)
- `pre_flight_ok: true` only after verifying context completeness

### 5.1 Designer zero-inference rule

- Designer MUST read every `SKILL.md` listed in `skills_required[].path` before the first MCP call.
- Designer MUST include `skills_consumed` array in its output.
- Orchestrator MUST reject designer result if `skills_consumed` is empty when `skills_required` was non-empty.
- Designer MUST NOT infer skill content from memory. If a `SKILL.md` path does not exist on disk, designer stops with `status: blocked, missing_field: skills_required[<index>].path`.

## 6) Hard guardrails

- One feature at a time.
- Never mark `done` without documented audit evidence.
- Always confirm correct Figma file and page before any modification.
- No debug artifacts (temp files) at close.
- Never install packages without explicit human approval.
- Never run destructive git operations without explicit human approval.
- **Confirm before destructive Figma operations**: Before deleting nodes, restructuring component sets, or modifying shared styles/variables, log the current state and confirm the operation scope.

## 7) Time/token control policy

- Subagent budget defaults:
  - `maxTurns`: 6
  - `maxReadFiles`: 12
  - `maxRetries`: 1
- Stop-loss:
  - if task exceeds 2 iterations or 5 minutes, stop and return human handoff plan.
- **Human Handoff Policy:** If any agent loop fails a step more than 2 consecutive times, the agent must immediately stop attempts. Compile a handoff report:
  1. What was attempted.
  2. The exact error/blockage.
  3. Hypotheses of what is wrong.
  4. Questions for the human operator.

## 8) Verification policy

- Preferred order in `auditor`:
  1. WCAG accessibility audit on changed components,
  2. Design lint on changed frames/pages,
  3. Component analysis on changed component sets,
  4. Evidence compilation in `harness/progress/current.md`.
- Always append evidence to `harness/progress/current.md`.

## 9) Session close

Before ending:

1. Feature status updated in `harness/feature_list.json`.
2. Summary moved from `harness/progress/current.md` to `harness/progress/history.md`.
3. `harness/progress/current.md` reset to template.
4. No temporary artifacts left.

## 10) Repository map

| File / folder | Purpose |
|---|---|
| `harness/feature_list.json` | Feature state machine |
| `harness/progress/current.md` | Live session log + audit evidence |
| `harness/progress/history.md` | Historical log |
| `harness/progress/context_template.json` | Canonical template for feature execution context |
| `harness/progress/context_<feature>.json` | Shared execution context |
| `harness/docs/architecture.md` | Architecture + skills table |
| `harness/docs/conventions.md` | Naming and structure conventions |
| `harness/docs/verification.md` | Verification via MCP audits |
| `harness/CHECKPOINTS.md` | Session close criteria |
| `harness/scripts/` | Multi-vendor agent sync tooling |
| `.opencode/agents/` | Agent definitions (source of truth) |
| `.opencode/opencode.json` | MCP + agent config (source of truth) |
| `.agents/skills/` | Figma operation skills |

## 11) Communication style

Default: caveman full.
Safety override: plain language for destructive or irreversible Figma operations.

## 12) MCP execution context

- **MCP Server:** `figma-console-mcp` via `npx -y figma-console-mcp@latest`
- **Prerequisites:** Node.js 18+, Figma Desktop running, Desktop Bridge plugin installed
- **Connection:** Local mode (WebSocket on ports 9223-9232)
- **Environment:** `FIGMA_ACCESS_TOKEN` (from `.env`), `ENABLE_MCP_APPS=true`
- **Figma file key:** Specified per-feature in `harness/feature_list.json` or context JSON
- **Important:** Always verify the correct Figma file is open in Desktop before executing operations
- **Plugin API rules:** Scripts use plain JS with top-level `await` + `return`, no IIFE, no `figma.closePlugin()`
