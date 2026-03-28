import type { AppConfig } from "../config.js";
import { requireLlmConfig } from "../config.js";
import { generatePlainText } from "../llm.js";

export async function compareTranslations(
  config: AppConfig,
  passage: string,
): Promise<string> {
  requireLlmConfig(config);
  return generatePlainText(
    config,
    "You compare philosophical translations. If you lack concrete editions, say so and give hypothetical interpretive axes.",
    `Passage or lemma: ${passage}\n\nOutline up to 5 plausible translation strategies (literal, dynamic, doctrinal, etc.). Flag where Greek/Latin grammatical choices would fork meaning. Do not fabricate publisher quotes.`,
  );
}
