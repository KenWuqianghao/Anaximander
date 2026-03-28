import fs from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config.js";
import { requireLlmConfig } from "../config.js";
import { compareTranslations } from "../agents/textual-critic.js";
import { resolveOutputDir } from "../session.js";
import type { OutputFormat } from "../types.js";

export async function runTranslate(
  config: AppConfig,
  passage: string,
  opts: { sessionId: string; outDir?: string; format: OutputFormat },
): Promise<string> {
  requireLlmConfig(config);
  const text = await compareTranslations(config, passage);
  const outDir = resolveOutputDir(opts.outDir, opts.sessionId);
  await fs.mkdir(outDir, { recursive: true });
  const md = `# Translation compare\n\n> ${passage}\n\n${text}\n`;
  if (opts.format === "json") {
    await fs.writeFile(path.join(outDir, "translate.json"), JSON.stringify({ passage, text }, null, 2), "utf8");
  } else {
    await fs.writeFile(path.join(outDir, "translate.md"), md, "utf8");
  }
  return md;
}
