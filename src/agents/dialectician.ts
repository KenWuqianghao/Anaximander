import type { AppConfig } from "../config.js";
import { requireLlmConfig } from "../config.js";
import { generatePlainText } from "../llm.js";

export async function dialecticalSteelman(config: AppConfig, question: string): Promise<string> {
  requireLlmConfig(config);
  return generatePlainText(
    config,
    "You are a dialectician. Steelman both sides citing representative positions.",
    `Question: ${question}\n\nProduce: (1) Thesis, (2) Antithesis with strongest objections, (3) Synthesis that preserves insights of both, (4) Remaining tensions. Use author–year labels where you name figures (no fake quotes).`,
  );
}
