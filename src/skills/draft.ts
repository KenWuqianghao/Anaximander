import fs from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config.js";
import { requireLlmConfig } from "../config.js";
import { researchTopic } from "../agents/researcher.js";
import { draftEssay } from "../agents/writer.js";
import { SessionStore, resolveOutputDir } from "../session.js";
import type { OutputFormat } from "../types.js";
import { essayToLatexChunk } from "../output/latex.js";
import { exportVault } from "../integrations/obsidian.js";
import { sourcesToBibTeX } from "../integrations/bibtex.js";

export async function runDraft(
  config: AppConfig,
  topic: string,
  opts: { sessionId?: string; outDir?: string; format: OutputFormat },
): Promise<{ sessionId: string; outDir: string }> {
  requireLlmConfig(config);
  const pack = await researchTopic(config, topic);
  const essay = await draftEssay(config, topic, pack.sources);
  const session = new SessionStore();
  const sessionId = await session.init(opts.sessionId);
  session.data.title = `Draft: ${topic}`;
  await session.addSources(pack.sources);
  await session.persist();

  const outDir = resolveOutputDir(opts.outDir, sessionId);
  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(path.join(outDir, "draft.bib"), sourcesToBibTeX(pack.sources), "utf8");

  if (opts.format === "latex") {
    await fs.writeFile(path.join(outDir, "draft.tex"), essayToLatexChunk(topic, essay, pack.sources), "utf8");
  } else if (opts.format === "json") {
    await fs.writeFile(
      path.join(outDir, "draft.json"),
      JSON.stringify({ topic, essay, sources: pack.sources }, null, 2),
      "utf8",
    );
  } else if (opts.format === "obsidian") {
    const v = path.join(outDir, "obsidian-vault");
    await exportVault(session.data, v);
    await fs.writeFile(path.join(v, "Draft.md"), `# Draft: ${topic}\n\n${essay}\n`, "utf8");
  } else {
    await fs.writeFile(path.join(outDir, "draft.md"), `# Draft: ${topic}\n\n${essay}\n`, "utf8");
  }
  return { sessionId, outDir };
}
