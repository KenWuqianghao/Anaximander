import type { AppConfig } from "../config.js";
import { requireLlmConfig } from "../config.js";
import { generatePlainText } from "../llm.js";
import type { RetrievedSource } from "../schemas.js";

export async function draftEssay(
  config: AppConfig,
  topic: string,
  sources: RetrievedSource[],
): Promise<string> {
  requireLlmConfig(config);
  const ctx = sources
    .slice(0, 30)
    .map(
      (s, i) =>
        `[${i + 1}] ${s.title}${s.year ? ` (${s.year})` : ""} — ${s.url ?? "n/a"} — ${(s.abstract ?? "").slice(0, 320)}`,
    )
    .join("\n");

  return generatePlainText(
    config,
    "You write philosophy essays in Chicago-note style cues: use footnote markers ^[...] with short author-title-year and URL when available. Every non-trivial claim should lean on a bracketed source index.",
    `Topic: ${topic}\n\nSources:\n${ctx}\n\nWrite: abstract, introduction with thesis, 2–3 body sections, objections, conclusion. Use only the numbered sources for citations.`,
  );
}
