import { createHash } from "node:crypto";
import type { AppConfig } from "../config.js";
import { httpClient } from "../http.js";
import type { RetrievedSource } from "../types.js";

type BraveWebResult = { url: string; title: string; description?: string };

function idFor(url: string): string {
  return createHash("sha1").update(`web:${url}`).digest("hex").slice(0, 16);
}

/** Brave Web Search API (https://brave.com/search/api/). */
async function searchBrave(config: AppConfig, query: string, count: number): Promise<RetrievedSource[]> {
  if (!config.searchApiKey) return [];
  const client = httpClient();
  const url = new URL("https://api.search.brave.com/res/v1/web/search");
  url.searchParams.set("q", query);
  url.searchParams.set("count", String(count));
  const res = await client
    .get(url.toString(), {
      headers: { "X-Subscription-Token": config.searchApiKey },
      responseType: "json",
    })
    .json<{ web?: { results?: BraveWebResult[] } }>();
  const rows = res.web?.results ?? [];
  return rows.map((r, i) => ({
    id: idFor(r.url),
    source: "web" as const,
    title: r.title,
    authors: [],
    abstract: r.description,
    url: r.url,
    openAccess: true,
    rankScore: 60 - i,
  }));
}

/** Serper Google search API (https://serper.dev). */
async function searchSerper(config: AppConfig, query: string, count: number): Promise<RetrievedSource[]> {
  if (!config.searchApiKey) return [];
  const client = httpClient();
  const res = await client
    .post("https://google.serper.dev/search", {
      json: { q: query, num: count },
      headers: { "X-API-KEY": config.searchApiKey },
      responseType: "json",
    })
    .json<{ organic?: { link: string; title: string; snippet?: string }[] }>();
  const rows = res.organic ?? [];
  return rows.map((r, i) => ({
    id: idFor(r.link),
    source: "web" as const,
    title: r.title,
    authors: [],
    abstract: r.snippet,
    url: r.link,
    openAccess: true,
    rankScore: 60 - i,
  }));
}

export async function searchWeb(
  config: AppConfig,
  query: string,
  count = 6,
): Promise<{ sources: RetrievedSource[]; note?: string }> {
  if (!config.searchApiKey) {
    return { sources: [], note: "No SEARCH_API_KEY; skipping web search." };
  }
  if (config.searchProvider === "serper") {
    return { sources: await searchSerper(config, query, count) };
  }
  return { sources: await searchBrave(config, query, count) };
}
