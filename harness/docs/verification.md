# Verification — Figma Design Ops

## Overview

This project has no code to lint, test, or build. Verification is performed via
MCP audit skills that inspect Figma content directly.

## Verification Levels

### Level 1 — Accessibility Audit
- **Skill:** `figma-audit-accessibility`
- **Scope:** Each changed component or component set
- **Pass criteria:** Score ≥ 80 on all categories
- **Categories:** State coverage, focus indicators, contrast, target size, color-blind simulation
- **Output:** Per-category 0-100 scores + prioritized recommendations

### Level 2 — Design Lint
- **Skill:** `figma-lint-design`
- **Scope:** Changed frames/pages
- **Pass criteria:** Zero critical violations
- **Checks:** Naming consistency, variable usage, style compliance, spacing rules
- **Output:** Violation list with severity (critical/warning/info)

### Level 3 — Component Quality
- **Skill:** `figma-analyze-component-set`
- **Scope:** Changed component sets
- **Pass criteria:** All mandatory states present (default, hover, focus, disabled minimum)
- **Output:** Component scorecard with variant coverage

### Level 4 — Evidence
- **Scope:** Session documentation
- **Pass criteria:** Audit results written to `harness/progress/current.md`
- **Output:** Structured evidence block in current.md

## Evidence Format

Audit results in `current.md` should follow this structure:

```
## Audit Evidence

### WCAG Accessibility
- Component: <name>
- Overall score: <n>/100
- Categories: state-coverage: <n>, focus: <n>, contrast: <n>, target-size: <n>
- Issues: <list or "none">

### Design Lint
- Scope: <frame/page name>
- Critical: <n>, Warning: <n>, Info: <n>
- Issues: <list or "none">

### Component Analysis
- Component set: <name>
- Variants: <n>
- Missing states: <list or "none">
- Score: <n>/100
```

## Applicability

Not all levels apply to every task:
- Token operations → skip Level 1 and 3, run Level 2 only
- Component changes → run all levels
- Variable management → skip Level 1 and 3, run Level 2 only
- Annotations/comments → skip all audit levels, Level 4 only

## Anti-patterns

- Do not skip audits because "changes are minor"
- Do not approve with zero evidence
- Do not run audits on the wrong Figma file/page
- Do not report cached/stale results as current evidence
