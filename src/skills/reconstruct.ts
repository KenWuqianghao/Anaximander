import fs from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config.js";
import { requireLlmConfig } from "../config.js";
import { researchTopic } from "../agents/researcher.js";
import { generatePlainText } from "../llm.js";
import { SessionStore, resolveOutputDir } from "../session.js";
import type { OutputFormat } from "../types.js";

export async function runReconstruct(
  config: AppConfig,
  claim: string,
  source: string,
  opts: { sessionId?: string; outDir?: string; format: OutputFormat },
): Promise<{ sessionId: string; outDir: string }> {
  requireLlmConfig(config);
  const pack = await researchTopic(config, `${claim} ${source}`);
  const text = await generatePlainText(
    config,
    "Reconstruct arguments charitably; separate premises/conclusions; test against recent secondary [n] citations only.",
    `Target claim: ${claim}\nAlleged primary source: ${source}\n\nSecondary & commentary:\n${pack.sources
      .map(
        (s, i) =>
          `[${i + 1}] ${s.title} — ${s.url ?? ""}\n${(s.abstract ?? "").slice(0, 400)}`,
      )
      .join("\n")}`,
  );

  const session = new SessionStore();
  const sessionId = await session.init(opts.sessionId);
  session.data.title = `Reconstruct: ${claim.slice(0, 48)}`;
  await session.addSources(pack.sources);
  await session.persist();

  const outDir = resolveOutputDir(opts.outDir, sessionId);
  await fs.mkdir(outDir, { recursive: true });
  const md = `# Reconstruction\n\n## Claim\n${claim}\n\n## Source\n${source}\n\n${text}\n`;
  if (opts.format === "json") {
    await fs.writeFile(
      path.join(outDir, "reconstruct.json"),
      JSON.stringify({ claim, source, text, sources: pack.sources }, null, 2),
      "utf8",
    );
  } else {
    await fs.writeFile(path.join(outDir, "reconstruct.md"), md, "utf8");
  }
  return { sessionId, outDir };
}
