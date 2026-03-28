import fs from "node:fs/promises";
import path from "node:path";
import type { SessionData } from "../schemas.js";

function wikilinkNote(id: string, title: string): string {
  const safe = title.replace(/\|/g, "·");
  return `[[${id}|${safe}]]`;
}

export async function exportVault(session: SessionData, vaultDir: string): Promise<string> {
  await fs.mkdir(vaultDir, { recursive: true });
  const sourcesDir = path.join(vaultDir, "sources");
  await fs.mkdir(sourcesDir, { recursive: true });

  const indexLines = [`# Session ${session.id}`, "", "## Sources", ""];
  for (const s of session.sources) {
    const fname = `${s.id}.md`;
    const fp = path.join(sourcesDir, fname);
    const md = [
      `---`,
      `id: ${s.id}`,
      `title: "${s.title.replace(/"/g, '\\"')}"`,
      `source: ${s.source}`,
      `---`,
      ``,
      s.abstract ?? "_No abstract._",
      ``,
      s.url ? `[Open](${s.url})` : "",
      ``,
      `Back to [[Index]]`,
    ];
    await fs.writeFile(fp, md.join("\n"), "utf8");
    indexLines.push(`- ${wikilinkNote(s.id, s.title)} → \`sources/${fname}\``);
  }
  indexLines.push("", "## Artifacts", "");
  for (const a of session.artifacts) {
    indexLines.push(`- \`${a.path}\` (${a.kind})`);
  }
  const indexPath = path.join(vaultDir, "Index.md");
  await fs.writeFile(indexPath, indexLines.join("\n"), "utf8");
  return vaultDir;
}
