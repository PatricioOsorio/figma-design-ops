export function parseScalar(raw) {
  const v = raw.trim();
  if (v === "true") return true;
  if (v === "false") return false;
  if (v === "null") return null;
  if (/^-?\d+(?:\.\d+)?$/.test(v)) return Number(v);
  // Strip simple quotes if present.
  if ((v.startsWith("\"") && v.endsWith("\"")) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1);
  }
  return v;
}

export function parseFrontmatterYaml(yamlText) {
  // Minimal YAML subset parser: key: value, nested maps via indentation.
  // Good enough for current .opencode/agents/*.md frontmatter.
  const root = {};
  const stack = [{ indent: -1, obj: root }];

  const lines = yamlText.split(/\r?\n/);
  for (const line of lines) {
    if (!line.trim()) continue;
    const indent = line.match(/^\s*/)?.[0]?.length ?? 0;
    const trimmed = line.trim();
    if (trimmed.startsWith("#")) continue;

    const m = trimmed.match(/^([^:]+):\s*(.*)$/);
    if (!m) continue;
    const key = m[1].trim();
    const rest = m[2] ?? "";

    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) {
      stack.pop();
    }
    const parent = stack[stack.length - 1].obj;

    if (rest === "") {
      const child = {};
      parent[key] = child;
      stack.push({ indent, obj: child });
      continue;
    }

    parent[key] = parseScalar(rest);
  }

  return root;
}

export function extractFrontmatterAndBody(markdown) {
  const fmMatch = markdown.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!fmMatch) {
    return { frontmatterText: "", frontmatter: {}, body: markdown };
  }
  const frontmatterText = fmMatch[1];
  const body = fmMatch[2] ?? "";
  return { frontmatterText, frontmatter: parseFrontmatterYaml(frontmatterText), body };
}

export function extractAllowedSubagentsFromPermissionTask(frontmatterText) {
  // Keep order as written in orchestrator.md.
  const lines = frontmatterText.split(/\r?\n/);
  const allowed = [];

  let inPermission = false;
  let inTask = false;
  let permissionIndent = null;
  let taskIndent = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const indent = line.match(/^\s*/)?.[0]?.length ?? 0;

    if (!inPermission) {
      if (trimmed === "permission:") {
        inPermission = true;
        permissionIndent = indent;
      }
      continue;
    }

    if (indent <= permissionIndent) {
      inPermission = false;
      inTask = false;
      permissionIndent = null;
      taskIndent = null;
      continue;
    }

    if (!inTask) {
      if (trimmed === "task:") {
        inTask = true;
        taskIndent = indent;
      }
      continue;
    }

    if (indent <= taskIndent) {
      inTask = false;
      taskIndent = null;
      continue;
    }

    const m = trimmed.match(/^"?([^":]+)"?:\s*(allow|deny)\s*$/);
    if (!m) continue;
    const agent = m[1];
    const verdict = m[2];
    if (agent === "*") continue;
    if (verdict === "allow") allowed.push(agent);
  }

  return allowed;
}
