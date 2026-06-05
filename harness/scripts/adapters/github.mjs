import fs from 'node:fs/promises';
import path from 'node:path';
import { writeJson, writeText } from '../lib/writer.mjs';

export const githubAdapter = {
  id: 'github',
  targetDir: '.github',
  agentsSubdir: 'agents',

  mapTools(toolsMap) {
    return [];
  },

  renderAgent({ name, description, body, frontmatter }) {
    const lines = [];
    lines.push("---");
    lines.push(`name: ${name}`);
    lines.push(`description: ${description || ""}`);
    lines.push("---");
    lines.push("");
    lines.push(body.trimStart());
    return lines.join("\n").replace(/\n{3,}$/g, "\n\n");
  },

  async writeMcpConfig({ targetRoot, mcpConfig }) {
    if (!mcpConfig) return;
    const copilotDir = path.join(targetRoot, 'copilot');
    await fs.mkdir(copilotDir, { recursive: true });
    await writeJson(
      path.join(copilotDir, 'mcp.json'),
      { mcpServers: mcpConfig },
    );
  },

  async writeCompanions({ targetRoot }) {
    await fs.mkdir(targetRoot, { recursive: true });
    await writeText(
      path.join(targetRoot, "README.md"),
      [
        "# GitHub Copilot Agents (generated)",
        "",
        "Source of truth: `.opencode/agents/` (opencode-native).",
        "",
        "Sync: `node harness/scripts/sync.mjs github` (or `all`).",
        "",
        "Files under `.github/agents/` and `.github/copilot/mcp.json` are generated.",
        "Edit the opencode agents + opencode.json, then re-sync.",
        "",
      ].join("\n"),
    );
  },
};
