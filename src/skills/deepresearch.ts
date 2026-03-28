import fs from "node:fs/promises";
import path from "node:path";
import type { AppConfig } from "../config.js";
import { requireLlmConfig } from "../config.js";
import { researchTopic } from "../agents/researcher.js";
import { traceConceptLineage } from "../agents/genealogist.js";
import { verifySources } from "../agents/verifier.js";
import { generatePlainText } from "../llm.js";
import { SessionStore, resolveOutputDir } from "../session.js";
import type { OutputFormat } from "../types.js";
import { writeMermaidFile } from "../output/diagram.js";
import { essayToLatexChunk } from "../output/latex.js";
import { exportVault } from "../integrations/obsidian.js";
import { sourcesToBibTeX } from "../integrations/bibtex.js";
import { exportSessionToZotero } from "../integrations/zotero.js";

export type DeepResearchOptions = {
  sessionId?: string;
  outDir?: string;
  format: OutputFormat;
};

export async function runDeepResearch(
  config: AppConfig,
  topic: string,
  opts: DeepResearchOptions,
): Promise<{ sessionId: string; outDir: string }> {
  requireLlmConfig(config);
  const pack = await researchTopic(config, topic);
  const verification = await verifySources(pack.sources);
  const deadSet = new Set(verification.deadLinkUrls);
  const cleanedSources = pack.sources.map((s) =>
    s.url && deadSet.has(s.url) ? { ...s, url: undefined } : s,
  );

  const session = new SessionStore();
  const sessionId = await session.init(opts.sessionId);
  session.data.title = topic;
  session.data.notes.push(...pack.notes);
  await session.addSources(cleanedSources);

  const summaryMd = await generatePlainText(
    config,
    "You summarize philosophical literature responsibly. Every paragraph should cite bracket indices [n] mapped to the provided list. Prefer SEP and open-access items when highlighting entry points.",
    `Topic: ${topic}\n\nNumbered sources:\n${pack.sources
      .map(
        (s, i) =>
          `[${i + 1}] (${s.source}) ${s.title}${s.year ? ` — ${s.year}` : ""} — ${s.url ?? ""}\n${(s.abstract ?? "").slice(0, 600)}`,
      )
      .join("\n\n")}\n\nWrite 4–6 dense paragraphs: overview, live debate axes, methodological divides, suggested reading order. Flag paywalled uncertainty if unknown.`,
  );

  const genealogy = await traceConceptLineage(config, topic, cleanedSources);

  const outDir = resolveOutputDir(opts.outDir, sessionId);
  await fs.mkdir(outDir, { recursive: true });

  const mmdPath = await writeMermaidFile(outDir, "genealogy", genealogy.mermaid);
  await session.addArtifact(path.relative(process.cwd(), mmdPath), "mermaid");

  const bibPath = path.join(outDir, "sources.bib");
  await fs.writeFile(bibPath, sourcesToBibTeX(cleanedSources), "utf8");
  await session.addArtifact(path.relative(process.cwd(), bibPath), "bibtex");

  const zotero = await exportSessionToZotero(config, cleanedSources, bibPath);
  session.data.notes.push(zotero.message);
  await session.persist();

  const header = `# Deep research: ${topic}\n\n_Session \`${sessionId}\` — verification: ${verification.deadLinkUrls.length ? "some URLs failed checks" : "URLs ok (sampled)"}_\n\n`;
  const verificationBlock =
    `## Verification\n\n` +
    verification.notes.join("\n") +
    (verification.deadLinkUrls.length
      ? `\n\nPossibly dead:\n\n${verification.deadLinkUrls.map((u) => `- ${u}`).join("\n")}\n`
      : "\n");

  const fullMd =
    header +
    `## Summary\n\n${summaryMd}\n\n` +
    genealogy.timelineMd +
    "\n" +
    verificationBlock;

  if (opts.format === "json") {
    const jsonPath = path.join(outDir, "deepresearch.json");
    await fs.writeFile(
      jsonPath,
      JSON.stringify(
        {
          topic,
          sessionId,
          summaryMd,
          genealogy,
          sources: cleanedSources,
          verification,
          notes: pack.notes.concat(session.data.notes),
        },
        null,
        2,
      ),
      "utf8",
    );
  } else if (opts.format === "latex") {
    const texPath = path.join(outDir, "deepresearch.tex");
    await fs.writeFile(texPath, essayToLatexChunk(topic, fullMd, cleanedSources), "utf8");
  } else if (opts.format === "obsidian") {
    const vaultDir = path.join(outDir, "obsidian-vault");
    await exportVault(session.data, vaultDir);
    await fs.writeFile(path.join(vaultDir, "DeepResearch.md"), fullMd, "utf8");
  } else {
    const mdPath = path.join(outDir, "deepresearch.md");
    await fs.writeFile(mdPath, fullMd, "utf8");
  }

  await session.persist();
  return { sessionId, outDir };
}
