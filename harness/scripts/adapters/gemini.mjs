import fs from 'node:fs/promises';
import path from 'node:path';
import { extractAllowedSubagentsFromPermissionTask } from '../lib/parser.mjs';
import { writeJson, writeText } from '../lib/writer.mjs';

export const geminiAdapter = {
  id: 'gemini',
  targetDir: '.gemini',
  agentsSubdir: 'agents',

  mapTools(toolsMap) {
    if (!toolsMap || typeof toolsMap !== "object") return [];
    const out = [];
    if (toolsMap.read) out.push("read_file");
    if (toolsMap.glob) out.push("glob");
    if (toolsMap.grep) out.push("grep");
    if (toolsMap.bash) out.push("run_shell_command");
    if (toolsMap.write) out.push("write_file");
    if (toolsMap.edit) out.push("edit");
    return out;
  },

  renderAgent({ name, description, body, frontmatter, frontmatterText }) {
    const baseTools = this.mapTools(frontmatter.tools);
    let tools = baseTools;
    let subagents;

    if (name === "orchestrator") {
      const allowed = extractAllowedSubagentsFromPermissionTask(frontmatterText);
      subagents = allowed;
      tools = ["read_file", "glob", "grep"];
    }

    const lines = [];
    lines.push("---");
    lines.push(`name: ${name}`);
    lines.push(`description: ${description || ""}`);
    lines.push("model: inherit");
    if (subagents && subagents.length) {
      lines.push(`subagents: [${subagents.join(", ")}]`);
    }
    if (tools && tools.length) {
      lines.push(`tools: [${tools.join(", ")}]`);
    }
    lines.push("---");
    lines.push("");
    lines.push(body.trimStart());
    return lines.join("\n").replace(/\n{3,}$/g, "\n\n");
  },

  async writeMcpConfig({ targetRoot, mcpConfig }) {
    // Gemini CLI reads MCP from settings.json mcpServers key
    // We merge it into the existing settings.json
    const settingsPath = path.join(targetRoot, 'settings.json');
    let existing = {};
    try {
      const raw = await fs.readFile(settingsPath, 'utf8');
      existing = JSON.parse(raw);
    } catch {
      // file doesn't exist yet
    }
    existing.mcpServers = mcpConfig;
    await writeJson(settingsPath, existing);
  },

  async writeCompanions({ targetRoot }) {
    await fs.mkdir(targetRoot, { recursive: true });
    await writeJson(
      path.join(targetRoot, "settings.json"),
      { contextFileName: "AGENTS.md", defaultAgent: "orchestrator" },
    );
    await writeText(
      path.join(targetRoot, "README.md"),
      [
        "# Antigravity / Gemini CLI Agents (generated)",
        "",
        "Source of truth: `.opencode/agents/` (opencode-native).",
        "",
        "Sync: `node harness/scripts/sync.mjs gemini` (or `all`).",
        "",
        "Files under `.gemini/agents/` are generated.",
        "Edit the opencode agents + opencode.json, then re-sync.",
        "",
        "Context file: this project reuses the root `AGENTS.md` (configured via `settings.json` -> `contextFileName`).",
        "Do not create a separate `GEMINI.md`.",
        "",
      ].join("\n"),
    );
  },
};
