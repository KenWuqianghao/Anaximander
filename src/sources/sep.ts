import { createHash } from "node:crypto";
import * as cheerio from "cheerio";
import { httpClient } from "../http.js";
import type { RetrievedSource } from "../types.js";

const SEP_ORIGIN = "https://plato.stanford.edu";

function idFor(url: string, title: string): string {
  return createHash("sha1").update(`sep:${url}:${title}`).digest("hex").slice(0, 16);
}

/** Search SEP via the site search endpoint and parse result links. */
export async function searchSep(query: string, limit = 8): Promise<RetrievedSource[]> {
  const client = httpClient();
  const url = `${SEP_ORIGIN}/search/searcher.py?q=${encodeURIComponent(query)}`;
  const html = await client.get(url).text();
  const $ = cheerio.load(html);
  const out: RetrievedSource[] = [];
  $('a[href^="/entries/"]').each((_i, el) => {
    if (out.length >= limit) return false;
    const href = $(el).attr("href") ?? "";
    if (!href.startsWith("/entries/")) return;
    const title = $(el).text().trim();
    if (!title) return;
    const full = new URL(href, SEP_ORIGIN).toString();
    out.push({
      id: idFor(full, title),
      source: "sep",
      title,
      authors: [],
      url: full,
      openAccess: true,
      abstract: undefined,
      rankScore: 95 - out.length,
    });
    return undefined;
  });
  return dedupeByUrl(out);
}

export async function fetchSepEntryBibliography(
  entryUrl: string,
  maxItems = 40,
): Promise<string[]> {
  const client = httpClient();
  const html = await client.get(entryUrl).text();
  const $ = cheerio.load(html);
  const bib: string[] = [];
  $("#bibliography li, #bibliography p, .bibliography li").each((_i, el) => {
    if (bib.length >= maxItems) return false;
    const t = $(el).text().trim();
    if (t.length > 8) bib.push(t);
    return undefined;
  });
  return bib;
}

function dedupeByUrl(s: RetrievedSource[]): RetrievedSource[] {
  const seen = new Set<string>();
  return s.filter((x) => {
    if (!x.url || seen.has(x.url)) return false;
    seen.add(x.url);
    return true;
  });
}
