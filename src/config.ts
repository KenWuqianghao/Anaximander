import "dotenv/config";
import { z } from "zod";

const ConfigSchema = z.object({
  anthropicApiKey: z.string().optional(),
  openaiApiKey: z.string().optional(),
  defaultModel: z.string().default("claude-3-7-sonnet-20250219"),
  openaiModel: z.string().optional(),
  philpapersApiId: z.string().optional(),
  philpapersApiKey: z.string().optional(),
  /** Optional: full URL template with {{query}}, {{apiId}}, {{apiKey}} placeholders */
  philpapersSearchUrlTemplate: z.string().optional(),
  zoteroApiKey: z.string().optional(),
  zoteroUserId: z.string().optional(),
  searchApiKey: z.string().optional(),
  searchProvider: z.enum(["brave", "serper"]).default("brave"),
});

export type AppConfig = z.infer<typeof ConfigSchema>;

export function loadConfig(): AppConfig {
  const raw = {
    anthropicApiKey: process.env.ANTHROPIC_API_KEY,
    openaiApiKey: process.env.OPENAI_API_KEY,
    defaultModel: process.env.DEFAULT_MODEL,
    openaiModel: process.env.OPENAI_MODEL,
    philpapersApiId: process.env.PHILPAPERS_API_ID,
    philpapersApiKey: process.env.PHILPAPERS_API_KEY,
    philpapersSearchUrlTemplate: process.env.PHILPAPERS_SEARCH_URL_TEMPLATE,
    zoteroApiKey: process.env.ZOTERO_API_KEY,
    zoteroUserId: process.env.ZOTERO_USER_ID,
    searchApiKey: process.env.SEARCH_API_KEY,
    searchProvider: process.env.SEARCH_PROVIDER,
  };
  const parsed = ConfigSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Invalid configuration: ${parsed.error.message}`);
  }
  return parsed.data;
}

export function requireLlmConfig(config: AppConfig): void {
  if (!config.anthropicApiKey && !config.openaiApiKey) {
    throw new Error(
      "Missing LLM credentials: set ANTHROPIC_API_KEY (preferred) or OPENAI_API_KEY in .env",
    );
  }
}
