import fs from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config.js";
import { requireLlmConfig } from "../config.js";
import { generatePlainText } from "../llm.js";
import { writeMermaidFile } from "../output/diagram.js";
import { resolveOutputDir } from "../session.js";
import type { OutputFormat } from "../types.js";

export async function runArgMap(
  config: AppConfig,
  claim: string,
  opts: { outDir?: string; sessionId: string; format: OutputFormat },
): Promise<{ outDir: string; mmd: string; md: string }> {
  requireLlmConfig(config);
  let mmd = await generatePlainText(
    config,
    "Output ONLY a Mermaid graph TD argument map: premises → interim → conclusion; objections as dotted challenges; replies where natural. No prose, no fences.",
    `Claim: ${claim}`,
  );
  mmd = mmd
    .replace(/^```mermaid\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  const outDir = resolveOutputDir(opts.outDir, opts.sessionId);
  await fs.mkdir(outDir, { recursive: true });
  const mpath = await writeMermaidFile(outDir, "argmap", mmd);

  const md = `# Argument map\n\nClaim: _${claim}_\n\n\`\`\`mermaid\n${mmd}\n\`\`\`\n\n_Saved ${mpath}_\n`;
  if (opts.format === "json") {
    await fs.writeFile(path.join(outDir, "argmap.json"), JSON.stringify({ claim, mermaid: mmd }, null, 2), "utf8");
  } else if (opts.format !== "latex" && opts.format !== "obsidian") {
    await fs.writeFile(path.join(outDir, "argmap.md"), md, "utf8");
  } else {
    await fs.writeFile(path.join(outDir, "argmap.md"), md, "utf8");
  }
  return { outDir, mmd, md };
}
