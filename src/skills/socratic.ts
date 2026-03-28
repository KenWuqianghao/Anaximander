import fs from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config.js";
import { requireLlmConfig } from "../config.js";
import { generatePlainText } from "../llm.js";
import { resolveOutputDir } from "../session.js";
import type { OutputFormat } from "../types.js";

export async function runSocratic(
  config: AppConfig,
  thesis: string,
  opts: { sessionId: string; outDir?: string; format: OutputFormat },
): Promise<string> {
  requireLlmConfig(config);
  const text = await generatePlainText(
    config,
    "You are Socrates. Ask a short sequence of probing questions; no declarations.",
    `Thesis to stress-test:\n${thesis}\n\nAsk 6 numbered questions that expose assumptions, quantifiers, edge cases, and rival explanations.`,
  );
  const outDir = resolveOutputDir(opts.outDir, opts.sessionId);
  await fs.mkdir(outDir, { recursive: true });
  const md = `# Socratic loop\n\nThesis: _${thesis}_\n\n${text}\n`;
  if (opts.format === "json") {
    await fs.writeFile(path.join(outDir, "socratic.json"), JSON.stringify({ thesis, text }, null, 2), "utf8");
  } else {
    await fs.writeFile(path.join(outDir, "socratic.md"), md, "utf8");
  }
  return md;
}
