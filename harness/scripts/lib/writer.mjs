import fs from 'node:fs/promises';
import path from 'node:path';

export async function writeAgentFile(dstPath, contents) {
  // If dst is a symlink (common when previously mirrored), unlink first
  // to avoid writing into the source-of-truth file.
  try {
    const st = await fs.lstat(dstPath);
    if (st.isSymbolicLink()) await fs.unlink(dstPath);
  } catch {
    // ignore
  }

  await fs.writeFile(dstPath, contents, "utf8");
}

export async function cleanupStaleAgents(dir, keepFilenames) {
  try {
    const keep = new Set(keepFilenames);
    const dstEntries = await fs.readdir(dir);
    await Promise.all(
      dstEntries
        .filter((f) => !keep.has(f))
        .map((f) => fs.rm(path.join(dir, f), { force: true })),
    );
  } catch {
    // ignore
  }
}

export async function writeJson(filePath, obj) {
  await fs.writeFile(filePath, JSON.stringify(obj, null, 2) + "\n", "utf8");
}

export async function writeText(filePath, text) {
  await fs.writeFile(filePath, text, "utf8");
}
