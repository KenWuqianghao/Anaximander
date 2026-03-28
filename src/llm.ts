import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";
import type { AppConfig } from "./config.js";

export type ChatModel = ReturnType<ReturnType<typeof createAnthropic>>;
export type OpenAiModel = ReturnType<ReturnType<typeof createOpenAI>>;

export function getLanguageModel(config: AppConfig): ChatModel | OpenAiModel {
  if (config.anthropicApiKey) {
    const anthropic = createAnthropic({ apiKey: config.anthropicApiKey });
    return anthropic(config.defaultModel) as ChatModel;
  }
  if (config.openaiApiKey) {
    const openai = createOpenAI({ apiKey: config.openaiApiKey });
    const modelId =
      config.openaiModel ??
      (config.defaultModel.startsWith("claude") ? "gpt-4o-mini" : config.defaultModel);
    return openai(modelId) as OpenAiModel;
  }
  throw new Error("No LLM API key configured.");
}

export async function generatePlainText(
  config: AppConfig,
  system: string,
  prompt: string,
): Promise<string> {
  const model = getLanguageModel(config);
  const { text } = await generateText({
    model,
    system,
    prompt,
    temperature: 0.2,
  });
  return text;
}
