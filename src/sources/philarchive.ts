import { createHash } from "node:crypto";
import * as cheerio from "cheerio";
import { httpClient } from "../http.js";
import type { RetrievedSource } from "../types.js";

function idFor(url: string): string {
  return createHash("sha1").update(`philarchive:${url}`).digest("hex").slice(0, 16);
}

/**
 * Topic search via PhilArchive slug pages (open access).
 * Example: https://philarchive.org/s/consciousness
 */
export async function searchPhilarchive(topic: string, limit = 10): Promise<RetrievedSource[]> {
  const slug = topic.trim().replace(/\s+/g, "-").toLowerCase();
  const listingUrl = `https://philarchive.org/s/${encodeURIComponent(slug)}`;
  const client = httpClient();
  let html: string;
  try {
    html = await client.get(listingUrl, { throwHttpErrors: false }).text();
  } catch {
    return [];
  }
  if (html.includes("404") && html.length < 5000) return [];
  const $ = cheerio.load(html);
  const out: RetrievedSource[] = [];
  $('a[href*="/rec/"]').each((_i, el) => {
    if (out.length >= limit) return false;
    const href = $(el).attr("href") ?? "";
    if (!href.includes("/rec/")) return;
    const title = $(el).text().trim();
    if (!title || title.length < 6) return;
    const full = href.startsWith("http") ? href : `https://philarchive.org${href}`;
    out.push({
      id: idFor(full),
      source: "philarchive",
      title,
      authors: [],
      url: full,
      openAccess: true,
      rankScore: 88 - out.length,
    });
    return undefined;
  });
  return dedupe(out);
}

function dedupe(s: RetrievedSource[]): RetrievedSource[] {
  const seen = new Set<string>();
  return s.filter((x) => {
    if (seen.has(x.url ?? x.title)) return false;
    seen.add(x.url ?? x.title);
    return true;
  });
}
