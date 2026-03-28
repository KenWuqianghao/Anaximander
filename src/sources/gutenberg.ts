import { createHash } from "node:crypto";
import { httpClient } from "../http.js";
import type { RetrievedSource } from "../types.js";

type GutenbergBook = {
  id: number;
  title: string;
  authors: { name: string }[];
  formats?: Record<string, string>;
};

function idFor(pgId: number): string {
  return createHash("sha1").update(`gutenberg:${pgId}`).digest("hex").slice(0, 16);
}

/** Gutendex JSON API (wrappers around Project Gutenberg metadata). */
export async function searchGutenberg(query: string, limit = 5): Promise<RetrievedSource[]> {
  const client = httpClient();
  const url = new URL("https://gutendex.com/books/");
  url.searchParams.set("search", query);
  url.searchParams.set("page", "1");
  try {
    const res = await client
      .get(url.toString(), { responseType: "json", throwHttpErrors: false })
      .json<{ results?: GutenbergBook[] }>();
    const rows = (res.results ?? []).slice(0, limit);
    return rows.map((b, i) => {
      const authors = (b.authors ?? []).map((a) => a.name);
      const txt = b.formats?.["text/plain; charset=utf-8"] ?? b.formats?.["text/plain"];
      return {
        id: idFor(b.id),
        source: "gutenberg" as const,
        title: b.title,
        authors,
        year: undefined,
        abstract: "Project Gutenberg public domain text.",
        url: txt ?? `https://www.gutenberg.org/ebooks/${b.id}`,
        openAccess: true,
        rankScore: 40 - i,
      } satisfies RetrievedSource;
    });
  } catch {
    return [];
  }
}
