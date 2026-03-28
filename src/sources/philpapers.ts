import { createHash } from "node:crypto";
import { httpClient } from "../http.js";
import type { AppConfig } from "../config.js";
import type { RetrievedSource } from "../types.js";
import { searchSemanticScholar } from "./semantic-scholar.js";

function stableId(parts: string): string {
  return createHash("sha1").update(parts).digest("hex").slice(0, 16);
}

/** Validates PhilPapers API credentials using the published categories JSON feed. */
export async function verifyPhilpapersCredentials(config: AppConfig): Promise<boolean> {
  if (!config.philpapersApiId || !config.philpapersApiKey) return false;
  const u = new URL("https://api.philpapers.org/philpapers/raw/categories.json");
  u.searchParams.set("apiId", config.philpapersApiId);
  u.searchParams.set("apiKey", config.philpapersApiKey);
  try {
    const client = httpClient(15_000);
    const res = await client.get(u.toString(), { throwHttpErrors: false });
    return res.statusCode === 200;
  } catch {
    return false;
  }
}

function normalizePhilpapersItem(raw: Record<string, unknown>, idx: number): RetrievedSource | null {
  const title =
    (raw.title as string) ??
    (raw.name as string) ??
    (raw["Title"] as string) ??
    "";
  if (!title) return null;
  const url =
    (raw.url as string) ??
    (raw.link as string) ??
    (raw["URL"] as string) ??
    undefined;
  const abstract =
    (raw.abstract as string) ??
    (raw.summary as string) ??
    (raw["Abstract"] as string) ??
    undefined;
  let authors: string[] = [];
  const a = raw.authors ?? raw.author;
  if (Array.isArray(a)) {
    authors = a.map((x) =>
      typeof x === "string" ? x : ((x as { name?: string }).name ?? "Unknown"),
    );
  } else if (typeof a === "string") {
    authors = a.split(",").map((s) => s.trim());
  }
  const year = raw.year ?? raw.date ?? raw["Year"];
  const id = stableId(`philpapers-api:${url ?? title}:${idx}`);
  return {
    id,
    source: "philpapers-api",
    title,
    authors,
    year: year != null ? String(year) : undefined,
    abstract,
    url: url?.startsWith("http") ? url : undefined,
    openAccess: Boolean(raw.openAccess ?? raw.oa),
    rankScore: 100 - idx,
  };
}

/**
 * Attempts PhilPapers API search when `PHILPAPERS_SEARCH_URL_TEMPLATE` is set
 * (placeholders: {{query}}, {{apiId}}, {{apiKey}}). Otherwise falls back to
 * Semantic Scholar, which covers much of the same literature with OA preference
 * in ranking downstream.
 */
export async function searchPhilpapers(
  config: AppConfig,
  query: string,
  limit = 12,
): Promise<{ sources: RetrievedSource[]; notes: string[] }> {
  const notes: string[] = [];
  const tpl = config.philpapersSearchUrlTemplate?.trim();
  if (tpl && config.philpapersApiId && config.philpapersApiKey) {
    const url = tpl
      .replaceAll("{{query}}", encodeURIComponent(query))
      .replaceAll("{{apiId}}", encodeURIComponent(config.philpapersApiId))
      .replaceAll("{{apiKey}}", encodeURIComponent(config.philpapersApiKey));
    try {
      const client = httpClient();
      const res = await client
        .get(url, { responseType: "json", throwHttpErrors: false })
        .json<unknown>();
      const arr = Array.isArray(res)
        ? res
        : (res as { items?: unknown[]; results?: unknown[]; data?: unknown[] }).items ??
          (res as { results?: unknown[] }).results ??
          (res as { data?: unknown[] }).data;
      if (Array.isArray(arr)) {
        const out = arr
          .map((row, i) => normalizePhilpapersItem(row as Record<string, unknown>, i))
          .filter((x): x is RetrievedSource => Boolean(x))
          .slice(0, limit);
        if (out.length) {
          notes.push("PhilPapers API template search returned results.");
          return { sources: out, notes };
        }
      }
      notes.push("PhilPapers API template returned no parseable items; falling back.");
    } catch (e) {
      notes.push(`PhilPapers API template error: ${(e as Error).message}`);
    }
  } else {
    notes.push(
      "PhilPapers: set PHILPAPERS_API_ID, PHILPAPERS_API_KEY, and PHILPAPERS_SEARCH_URL_TEMPLATE for API search; using Semantic Scholar fallback.",
    );
  }
  const ss = await searchSemanticScholar(query, limit);
  return { sources: ss, notes };
}
