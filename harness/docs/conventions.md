# Conventions — Figma Design Ops

## Figma Naming

- **Pages:** PascalCase (e.g., `DesignTokens`, `Components`, `Screens`)
- **Frames:** PascalCase with context (e.g., `LoginScreen`, `ButtonPrimary`)
- **Components:** PascalCase, slash-separated hierarchy (e.g., `Button/Primary/Default`)
- **Variables:** camelCase, dot-separated collections (e.g., `color.primary.500`)
- **Styles:** kebab-case (e.g., `heading-1`, `body-regular`)

## Task Naming

- Tasks use `T<n>` IDs (T1, T2, T3...)
- Each task has: description, status (pending/done/blocked), target_nodes
- Tasks map to specific MCP skill operations

## Feature Naming

- Features in `feature_list.json` use kebab-case IDs
- Context files: `context_<feature-id>.json`

## Skills

- Skills live in `.agents/skills/<skill-name>/SKILL.md`
- Skill names use kebab-case
- Each skill is self-contained (SKILL.md + optional scripts/ and references/)

## Agent Communication

- Default: caveman full mode
- Safety override: plain language for destructive Figma operations
- Always confirm Figma file/page before modifications
