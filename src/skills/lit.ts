import fs from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config.js";
import { requireLlmConfig } from "../config.js";
import { researchTopic } from "../agents/researcher.js";
import { verifySources } from "../agents/verifier.js";
import { generatePlainText } from "../llm.js";
import { SessionStore, resolveOutputDir } from "../session.js";
import type { OutputFormat } from "../types.js";
import { exportVault } from "../integrations/obsidian.js";
import { essayToLatexChunk } from "../output/latex.js";

export async function runLitReview(
  config: AppConfig,
  topic: string,
  opts: { sessionId?: string; outDir?: string; format: OutputFormat },
): Promise<{ sessionId: string; outDir: string; text: string }> {
  requireLlmConfig(config);
  const pack = await researchTopic(config, topic);
  const verification = await verifySources(pack.sources);
  const text = await generatePlainText(
    config,
    "You write a philosophy literature review. Cite [n] indices. Rank clusters by influence and flag open-access availability when known from the snippet.",
    `Topic: ${topic}\n\nSources:\n${pack.sources
      .map(
        (s, i) =>
          `[${i + 1}] (${s.source}, OA=${s.openAccess ?? "?"}) ${s.title}${s.year ? ` — ${s.year}` : ""} — ${s.url ?? ""}\n${(s.abstract ?? "").slice(0, 500)}`,
      )
      .join("\n\n")}\n\nStructure: dominant paradigms, key fault lines, under-represented angles, 5 seminal entry points.`,
  );

  const session = new SessionStore();
  const sessionId = await session.init(opts.sessionId);
  session.data.title = `Lit review: ${topic}`;
  session.data.notes.push(...pack.notes, ...verification.notes);
  await session.addSources(pack.sources);
  await session.persist();

  const outDir = resolveOutputDir(opts.outDir, sessionId);
  await fs.mkdir(outDir, { recursive: true });
  const md = `# Literature review: ${topic}\n\n${text}\n\n## Verification\n\n${verification.notes.join("\n")}\n`;

  if (opts.format === "json") {
    await fs.writeFile(
      path.join(outDir, "lit.json"),
      JSON.stringify({ topic, sessionId, text, sources: pack.sources, verification }, null, 2),
      "utf8",
    );
  } else if (opts.format === "latex") {
    await fs.writeFile(path.join(outDir, "lit.tex"), essayToLatexChunk(topic, md, pack.sources), "utf8");
  } else if (opts.format === "obsidian") {
    const v = path.join(outDir, "obsidian-vault");
    await exportVault(session.data, v);
    await fs.writeFile(path.join(v, "Literature.md"), md, "utf8");
  } else {
    await fs.writeFile(path.join(outDir, "lit.md"), md, "utf8");
  }
  return { sessionId, outDir, text: md };
}
