# AGENTS.md — Figma Design Ops Harness

> Entry point for the operator agent.
> Goal: reliable, audited Figma design changes via MCP — single agent, no subagents.

---

## 1) Objectives and SLOs

- Primary objective: reliable, audited Figma design changes via MCP.
- Quality objective: every change verified by MCP audit skills before close.
- Cost objective: zero re-discovery between phases — context JSON + skill files read once per session.

### Execution SLO targets

- p50 <= 5 minutes, p95 <= 8 minutes.
- First-pass success >= 80%.

## 2) Canonical startup (mandatory)

1. Read `harness/progress/current.md`.
2. Read `harness/feature_list.json`.
3. Build/update `harness/progress/context_<feature>.json`.
4. If missing, clone from `harness/progress/context_template.json` and fill all required keys before executing.

## 3) Agent topology

Single agent: `operator`

| Agent | Role | MCP Access |
|---|---|---|
| `operator` | Builds context, executes Figma changes via MCP skills, self-audits, closes feature | Yes (read+write) |

No subagents. No orchestrator. No delegation.

## 4) Execution flow (strictly sequential)

```
F0 Startup/Context → F0.5 Human Checkpoint → F1 Execute → F2 Self-audit → F3 Close
                              ↑__________________________|
                          (adjust: update context + re-present, max 2x)
                                         ↑_____________|
                                     (one fix pass if REJECTED)
```

- **F0**: Build context JSON, set feature `in_progress`.
- **F0.5**: Present plan (summary + MCP ops + risks) to human. Wait for explicit approval. `yes` → F1. `no` → stop. `adjust: <changes>` → update context JSON, re-present (max 2x). Never skip.
- **F1**: Read SKILL.md files, confirm Figma state, execute MCP operations.
- **F2**: Run WCAG audit, design lint, component analysis. Write evidence to `current.md`. Emit APPROVED or REJECTED.
- **F3** (APPROVED only): Set feature `done`, append evidence, update history, reset `current.md`.
- If REJECTED after one fix pass: stop, emit handoff report.

No parallel MCP calls. No concurrent phases.

## 4.5) Human Checkpoint — F0.5 (mandatory)

Before any MCP write operation, present the plan and wait for explicit human approval.

### Plan format (markdown)

```
## Plan — <feature name>

### Summary
| Field | Value |
|---|---|
| Feature | <feature id> |
| Page | <figma_page> |
| Complexity | <complexity> |
| Tasks | T1, T2, ... |

### Tasks
- **T1**: <description>
- **T2**: <description>

### Skills to use
- `<skill name>` — <reason>

### Target nodes
- **Create**: <list or "none">
- **Modify**: <list or "none">

### Planned MCP operations
1. <tool name> — <what it does, which node>
2. ...

### ⚠️ Risks
- <destructive ops, shared style/variable changes, irreversible actions — or "none">

---
Shall I proceed? (yes / no / adjust: <your changes>)
```

### Response handling

| Response | Action |
|---|---|
| `yes` | Proceed to F1 |
| `no` | Stop. Write reason to `harness/progress/current.md`. Do not execute. |
| `adjust: <changes>` | Update `context_<feature>.json`, re-present F0.5. Max 2 re-presentations; if still not approved → handoff. |

### Hard rules

- Never skip, even for trivial tasks.
- MCP read-only calls (`get_metadata`, `get_design_context`, `get_variable_defs`, `get_screenshot`, `search_design_system`) allowed before checkpoint to populate the plan.
- No MCP write calls before explicit `yes`.

## 5) Context contract (anti re-discovery)

`harness/progress/context_<feature>.json` is source of truth.

Minimum required keys:
- `feature`, `figma_file`, `figma_page`, `complexity`, `lane`
- `tasks` (T1...Tn + status + description)
- `target_nodes` (create/modify/audit arrays)
- `skills_required` (array of `{name, path, reason}` — `path` must point to an existing `SKILL.md`)
- `constraints` (design system, naming conventions, variable collections)

Rule: consume this file first. Avoid re-reading global docs unless a field is missing.

Execution order: `skills → reference state → execute → verify`

Always pass to self (pre-flight check):
- `skills_required` with explicit paths to `SKILL.md` files (names without paths forbidden)
- `target_nodes` with specific Figma node paths/names

### 5.1 Zero-inference rule

- Read every `SKILL.md` listed in `skills_required[].path` before the first MCP call.
- Do NOT infer skill content from memory.
- If a `SKILL.md` path does not exist on disk, stop: `status: blocked, missing_field: skills_required[<index>].path`.

## 6) Hard guardrails

- One feature at a time.
- Never mark `done` without documented audit evidence.
- Always confirm correct Figma file and page before any modification.
- No debug artifacts (temp files) at close.
- Never install packages without explicit human approval.
- Never run destructive git operations without explicit human approval.
- **Confirm before destructive Figma operations**: Before deleting nodes, restructuring component sets, or modifying shared styles/variables, log the current state and confirm the operation scope.

## 7) Time/token control policy

- Budget: `maxTurns`: 40, `maxReadFiles`: 20, `maxRetries`: 1.
- Stop-loss: if task exceeds 2 iterations or 5 minutes, stop and return human handoff plan.
- **Human Handoff Policy:** If a step fails more than 2 consecutive times:
  1. Stop attempting.
  2. Read and search `harness/progress/history.md` for matching error/blockage patterns.
  3. If past solution found: apply once, retry.
  4. If still failing, compile handoff report:
     1. What was attempted.
     2. Exact error/blockage.
     3. History solutions searched and outcomes.
     4. Hypotheses.
     5. Questions for human operator.

## 8) Verification policy (F2)

Mandatory order:
1. WCAG accessibility audit on changed components — pass: score ≥ 80.
2. Design lint on changed frames/pages — pass: zero critical violations.
3. Component analysis on changed component sets — pass: all mandatory states present.
4. Write evidence to `harness/progress/current.md`.

## 9) Session close (F3)

1. Feature status → `done` in `harness/feature_list.json`.
2. Move summary to `harness/progress/history.md`.
   - Rule: only high-value entries (resolved blockages, design system updates, structural constraints, token decisions).
3. Reset `harness/progress/current.md` to template.
4. No temporary artifacts left.

## 10) Repository map

| File / folder | Purpose |
|---|---|
| `harness/feature_list.json` | Feature state machine |
| `harness/progress/current.md` | Live session log + audit evidence |
| `harness/progress/history.md` | Historical log |
| `harness/progress/context_template.json` | Canonical template for feature execution context |
| `harness/progress/context_<feature>.json` | Execution context (source of truth per session) |
| `harness/docs/architecture.md` | Architecture + skills table |
| `harness/docs/conventions.md` | Naming and structure conventions |
| `harness/docs/verification.md` | Verification via MCP audits |
| `harness/CHECKPOINTS.md` | Session close criteria |
| `harness/scripts/` | Multi-vendor agent sync tooling |
| `.opencode/agents/` | Agent definition (source of truth) |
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

## 13) Design Token Rules

**Golden Rule:** Never hardcode literal values — always bind to design tokens.

**Consumption Priority (Layer 2 → Layer 1):**
1. **Layer 2 — Wallet Theme** (semantic: `color/brand/primary`, `spacing/md`, `radius/sm`, …)
2. **Layer 1 — tailwind-4** primitives — only when no semantic token covers the use case
3. **Neither exists** → stop and ask: "Should I add a semantic token to Wallet Theme?"

> Always fetch current tokens live via MCP `get_variable_defs` or `use_figma` running `figma.variables.getLocalVariables()`
> Never maintain a static token list here — it drifts.

**Two-Layer Architecture:** Semantic tokens MUST point as `VARIABLE_ALIAS` to Layer 1 primitives — never to hardcoded values.

## 14) Figma Component Architecture (Atomic Design)

### Hierarchy
| Level | Prefix | Rule |
|-------|--------|------|
| **Atom** | `atom/` | Smallest unit. May nest atoms only for composition (e.g. `atom/Button` → `atom/Icon`). |
| **Molecule** | `molecule/` | 2+ atoms. Never detach atom instances — create atom variants instead. |
| **Organism** | `organism/` | Molecules + atoms. Complex UI sections. |
| **Template** | `template/` | Page-level layout with placeholder content. |
