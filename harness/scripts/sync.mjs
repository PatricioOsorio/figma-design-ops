#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import url from 'node:url';
import { extractFrontmatterAndBody } from './lib/parser.mjs';
import { writeAgentFile, cleanupStaleAgents } from './lib/writer.mjs';
import { claudeAdapter } from './adapters/claude.mjs';
import { githubAdapter } from './adapters/github.mjs';
import { geminiAdapter } from './adapters/gemini.mjs';

const ADAPTERS = { claude: claudeAdapter, gemini: geminiAdapter, github: githubAdapter };

function resolveRepoRoot() {
  return path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..', '..');
}

async function loadMcpConfig(repoRoot) {
  const configPath = path.join(repoRoot, '.opencode', 'opencode.json');
  try {
    const raw = await fs.readFile(configPath, 'utf8');
    const config = JSON.parse(raw);
    return config.mcpServers ?? null;
  } catch {
    console.warn('⚠ No .opencode/opencode.json found or no mcpServers key. Skipping MCP sync.');
    return null;
  }
}

async function runSync(adapter, { repoRoot, sourceDir, mcpConfig }) {
  const targetRoot = path.join(repoRoot, adapter.targetDir);
  const targetAgentsDir = path.join(targetRoot, adapter.agentsSubdir);
  const agentSuffix = adapter.agentFileSuffix ?? '.md';

  await fs.mkdir(targetAgentsDir, { recursive: true });

  const entries = await fs.readdir(sourceDir);
  const agentFiles = entries.filter((f) => f.endsWith(".md")).sort();
  const generatedFiles = [];

  for (const file of agentFiles) {
    const name = path.basename(file, ".md");
    const srcPath = path.join(sourceDir, file);
    const targetFilename = `${name}${agentSuffix}`;
    const dstPath = path.join(targetAgentsDir, targetFilename);
    generatedFiles.push(targetFilename);

    const md = await fs.readFile(srcPath, "utf8");
    const { frontmatterText, frontmatter, body } = extractFrontmatterAndBody(md);

    const description = frontmatter.description ?? "";
    const maxTurns = frontmatter.steps ?? frontmatter.maxTurns ?? undefined;

    const generated = adapter.renderAgent({
      name,
      description,
      body,
      frontmatter,
      frontmatterText,
      maxTurns,
    });

    await writeAgentFile(dstPath, generated);
  }

  await cleanupStaleAgents(targetAgentsDir, generatedFiles);
  await adapter.writeCompanions({ targetRoot });

  // Sync MCP config if available
  if (mcpConfig && adapter.writeMcpConfig) {
    await adapter.writeMcpConfig({ targetRoot, mcpConfig });
  }
}

async function main() {
  const arg = process.argv[2] ?? 'all';
  const repoRoot = resolveRepoRoot();
  const sourceDir = path.join(repoRoot, '.opencode', 'agents');
  const mcpConfig = await loadMcpConfig(repoRoot);
  const picks = arg === 'all'
    ? Object.values(ADAPTERS)
    : ADAPTERS[arg]
      ? [ADAPTERS[arg]]
      : (() => { throw new Error(`unknown target: ${arg}. use: claude | gemini | github | all`); })();
  for (const a of picks) await runSync(a, { repoRoot, sourceDir, mcpConfig });
  console.log(`✓ Synced to: ${picks.map(a => a.id).join(', ')}`);
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
