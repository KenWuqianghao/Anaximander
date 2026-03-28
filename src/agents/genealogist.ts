import type { AppConfig } from "../config.js";
import { requireLlmConfig } from "../config.js";
import { generatePlainText } from "../llm.js";
import type { RetrievedSource } from "../schemas.js";

export type GenealogyResult = {
  timelineMd: string;
  mermaid: string;
  prose: string;
};

export async function traceConceptLineage(
  config: AppConfig,
  concept: string,
  contextSources: RetrievedSource[],
): Promise<GenealogyResult> {
  requireLlmConfig(config);
  const biblio = contextSources
    .slice(0, 24)
    .map(
      (s, i) =>
        `[${i + 1}] ${s.authors.length ? s.authors.join(", ") + ". " : ""}"${s.title}"${s.year ? ` (${s.year})` : ""}. ${s.url ?? ""}`,
    )
    .join("\n");

  const prose = await generatePlainText(
    config,
    "You are a careful historian of philosophy. Ground claims in the session sources when possible; do not invent primary-text quotations. Use inline citations like [1], [2] referring to the provided list.",
    `Concept / topic: "${concept}"\n\nSources (numbered):\n${biblio}\n\nWrite a concise historical genealogy: ancient → medieval → early modern → Kantian/19th → contemporary angles. Use ### headings per era and bullet key figures with 1-sentence stakes. End with 3 open questions.\n`,
  );

  let mermaid = await generatePlainText(
    config,
    "Output ONLY valid Mermaid flowchart LR syntax, no markdown fences. Nodes must be short labels.",
    `Concept: "${concept}". From this outline, output a compact flowchart of conceptual evolution (use node IDs without spaces):\n${prose.slice(0, 4000)}\n`,
  );
  mermaid = mermaid
    .trim()
    .replace(/^```mermaid\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  const timelineMd =
    `## Concept genealogy: ${concept}\n\n` +
    prose.trim() +
    `\n\n### Diagram\n\n\`\`\`mermaid\n${mermaid}\n\`\`\`\n`;

  return { timelineMd, mermaid: mermaid.trim(), prose: prose.trim() };
}
