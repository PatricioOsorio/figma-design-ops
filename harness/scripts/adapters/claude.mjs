import fs from 'node:fs/promises';
import path from 'node:path';
import { extractAllowedSubagentsFromPermissionTask } from '../lib/parser.mjs';
import { writeJson, writeText } from '../lib/writer.mjs';

export const claudeAdapter = {
  id: 'claude',
  targetDir: '.claude',
  agentsSubdir: 'agents',

  mapTools(toolsMap) {
    if (!toolsMap || typeof toolsMap !== "object") return [];
    const out = [];
    if (toolsMap.read) out.push("Read");
    if (toolsMap.glob) out.push("Glob");
    if (toolsMap.grep) out.push("Grep");
    if (toolsMap.bash) out.push("Bash");
    if (toolsMap.write) out.push("Write");
    if (toolsMap.edit) out.push("Edit");
    if (toolsMap.mcp) out.push("mcp");
    return out;
  },

  renderAgent({ name, description, body, frontmatter, frontmatterText, maxTurns }) {
    const baseTools = this.mapTools(frontmatter.tools);
    let tools = baseTools;

    if (name === "orchestrator") {
      const allowed = extractAllowedSubagentsFromPermissionTask(frontmatterText);
      const agentTool = allowed.length ? [`Agent(${allowed.join(", ")})`] : ["Agent"];
      tools = [...agentTool, "Read", "Glob", "Grep"];
    }

    const lines = [];
    lines.push("---");
    lines.push(`name: ${name}`);
    lines.push(`description: ${description || ""}`);
    if (maxTurns != null) lines.push(`maxTurns: ${maxTurns}`);
    if (tools.length) lines.push(`tools: ${tools.join(", ")}`);
    lines.push("model: inherit");
    lines.push("---");
    lines.push("");
    lines.push(body.trimStart());
    return lines.join("\n").replace(/\n{3,}$/g, "\n\n");
  },

  async writeMcpConfig({ targetRoot, mcpConfig }) {
    if (!mcpConfig) return;
    await writeJson(
      path.join(targetRoot, 'mcp.json'),
      { mcpServers: mcpConfig },
    );
  },

  async writeCompanions({ targetRoot }) {
    await fs.mkdir(targetRoot, { recursive: true });
    await writeJson(
      path.join(targetRoot, "settings.json"),
      { agent: "orchestrator" },
    );
    await writeText(
      path.join(targetRoot, "README.md"),
      [
        "# Claude Code Agents (generated)",
        "",
        "Source of truth: `.opencode/agents/` (opencode-native).",
        "",
        "Sync: `node harness/scripts/sync.mjs claude` (or `all`).",
        "",
        "Files under `.claude/agents/` and `.claude/mcp.json` are generated.",
        "Edit the opencode agents + opencode.json, then re-sync.",
        "",
      ].join("\n"),
    );
  },
};
