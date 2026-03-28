import fs from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config.js";
import { requireLlmConfig } from "../config.js";
import { dialecticalSteelman } from "../agents/dialectician.js";
import { resolveOutputDir } from "../session.js";
import type { OutputFormat } from "../types.js";

export async function runDebate(
  config: AppConfig,
  question: string,
  opts: { sessionId: string; outDir?: string; format: OutputFormat },
): Promise<string> {
  requireLlmConfig(config);
  const text = await dialecticalSteelman(config, question);
  const outDir = resolveOutputDir(opts.outDir, opts.sessionId);
  await fs.mkdir(outDir, { recursive: true });
  const md = `# Debate (dialectic)\n\n## Question\n\n${question}\n\n${text}\n`;
  if (opts.format === "json") {
    await fs.writeFile(path.join(outDir, "debate.json"), JSON.stringify({ question, text }, null, 2), "utf8");
  } else {
    await fs.writeFile(path.join(outDir, "debate.md"), md, "utf8");
  }
  return md;
}
