import { createHash } from "node:crypto";
import { httpClient } from "../http.js";
import type { RetrievedSource } from "../types.js";

type SsAuthor = { name?: string };
type SsPaper = {
  paperId: string;
  title: string;
  abstract?: string;
  year?: string;
  authors?: SsAuthor[];
  openAccessPdf?: { url?: string };
  url?: string;
};

type SsSearchResponse = { data?: SsPaper[] };

/** Open access and philosophy-heavy literature via Semantic Scholar (no API key for light use). */
export async function searchSemanticScholar(
  query: string,
  limit = 12,
): Promise<RetrievedSource[]> {
  const client = httpClient();
  const url = new URL("https://api.semanticscholar.org/graph/v1/paper/search");
  url.searchParams.set("query", query);
  url.searchParams.set("limit", String(limit));
  url.searchParams.set(
    "fields",
    "title,authors,year,abstract,url,openAccessPdf,isOpenAccess",
  );
  let res: SsSearchResponse;
  try {
    res = await client
      .get(url.toString(), { responseType: "json", throwHttpErrors: false })
      .json<SsSearchResponse & { message?: string }>();
  } catch {
    return [];
  }
  if (!res.data && (res as { message?: string }).message) {
    return [];
  }
  const rows = res.data ?? [];
  return rows.map((p, i) => {
    const open = Boolean(p.openAccessPdf?.url);
    const urlOut = (open ? p.openAccessPdf?.url : undefined) ?? p.url ?? `https://www.semanticscholar.org/paper/${p.paperId}`;
    const id = createHash("sha1")
      .update(`semantic-scholar:${p.paperId}`)
      .digest("hex")
      .slice(0, 16);
    return {
      id,
      source: "semantic-scholar" as const,
      title: p.title,
      authors: (p.authors ?? []).map((a) => a.name ?? "Unknown"),
      year: p.year ? String(p.year) : undefined,
      abstract: p.abstract,
      url: urlOut,
      openAccess: open,
      rankScore: 90 - i,
    } satisfies RetrievedSource;
  });
}
