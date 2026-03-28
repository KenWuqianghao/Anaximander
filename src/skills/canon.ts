import fs from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config.js";
import { requireLlmConfig } from "../config.js";
import { searchSep } from "../sources/sep.js";
import { searchGutenberg } from "../sources/gutenberg.js";
import { generatePlainText } from "../llm.js";
import { SessionStore, resolveOutputDir } from "../session.js";
import type { OutputFormat } from "../types.js";

export async function runCanon(
  config: AppConfig,
  topic: string,
  opts: { sessionId?: string; outDir?: string; format: OutputFormat },
): Promise<{ sessionId: string; outDir: string }> {
  requireLlmConfig(config);
  const [sep, gut] = await Promise.all([searchSep(topic, 10), searchGutenberg(topic, 6)]);
  const pack = [...sep, ...gut];
  const text = await generatePlainText(
    config,
    "You recommend canonical primary texts and landmark secondary literature. Prefer public-domain primary where possible; cite [n] to the list.",
    `Topic: ${topic}\n\nSources:\n${pack
      .map(
        (s, i) => `[${i + 1}] (${s.source}) ${s.title} — ${s.url ?? ""}\n${(s.abstract ?? "").slice(0, 280)}`,
      )
      .join("\n")}\n\nOutput: Primary canon / Secondary commentaries / How to read order.`,
  );

  const session = new SessionStore();
  const sessionId = await session.init(opts.sessionId);
  session.data.title = `Canon: ${topic}`;
  await session.addSources(pack);
  await session.persist();

  const outDir = resolveOutputDir(opts.outDir, sessionId);
  await fs.mkdir(outDir, { recursive: true });
  const md = `# Canonical texts: ${topic}\n\n${text}\n`;
  if (opts.format === "json") {
    await fs.writeFile(
      path.join(outDir, "canon.json"),
      JSON.stringify({ topic, text, sources: pack }, null, 2),
      "utf8",
    );
  } else {
    await fs.writeFile(path.join(outDir, "canon.md"), md, "utf8");
  }
  return { sessionId, outDir };
}
