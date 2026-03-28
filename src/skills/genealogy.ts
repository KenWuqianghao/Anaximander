import fs from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config.js";
import { requireLlmConfig } from "../config.js";
import { researchTopic } from "../agents/researcher.js";
import { traceConceptLineage } from "../agents/genealogist.js";
import { SessionStore, resolveOutputDir } from "../session.js";
import type { OutputFormat } from "../types.js";
import { writeMermaidFile } from "../output/diagram.js";

export async function runGenealogySkill(
  config: AppConfig,
  concept: string,
  opts: { sessionId?: string; outDir?: string; format: OutputFormat },
): Promise<{ sessionId: string; outDir: string }> {
  requireLlmConfig(config);
  const pack = await researchTopic(config, concept);
  const gen = await traceConceptLineage(config, concept, pack.sources);
  const session = new SessionStore();
  const sessionId = await session.init(opts.sessionId);
  session.data.title = `Genealogy: ${concept}`;
  await session.addSources(pack.sources);
  await session.persist();

  const outDir = resolveOutputDir(opts.outDir, sessionId);
  await fs.mkdir(outDir, { recursive: true });
  await writeMermaidFile(outDir, "genealogy", gen.mermaid);
  const md = `# Genealogy: ${concept}\n\n${gen.timelineMd}\n`;
  if (opts.format === "json") {
    await fs.writeFile(
      path.join(outDir, "genealogy.json"),
      JSON.stringify({ concept, ...gen, sources: pack.sources }, null, 2),
      "utf8",
    );
  } else {
    await fs.writeFile(path.join(outDir, "genealogy.md"), md, "utf8");
  }
  return { sessionId, outDir };
}
