import type { AppConfig } from "../config.js";
import type { RetrievedSource } from "../schemas.js";
import { searchPhilpapers } from "../sources/philpapers.js";
import { searchSep } from "../sources/sep.js";
import { searchWeb } from "../sources/search.js";
import { searchPhilarchive } from "../sources/philarchive.js";
import { searchGutenberg } from "../sources/gutenberg.js";
import { searchPerseus } from "../sources/perseus.js";

function sortSources(sources: RetrievedSource[]): RetrievedSource[] {
  return [...sources].sort((a, b) => {
    const oa = a.openAccess === true ? 1 : 0;
    const ob = b.openAccess === true ? 1 : 0;
    if (ob !== oa) return ob - oa;
    const ra = a.rankScore ?? 0;
    const rb = b.rankScore ?? 0;
    return rb - ra;
  });
}

export type ResearchPack = {
  sources: RetrievedSource[];
  notes: string[];
};

export async function researchTopic(config: AppConfig, topic: string): Promise<ResearchPack> {
  const notes: string[] = [];
  const [pp, sep, web, arch, gut, per] = await Promise.all([
    searchPhilpapers(config, topic, 12),
    searchSep(topic, 8),
    searchWeb(config, `${topic} philosophy`, 6),
    searchPhilarchive(topic, 8),
    searchGutenberg(topic, 4),
    searchPerseus(topic, 3),
  ]);
  notes.push(...pp.notes);
  if (web.note) notes.push(web.note);

  const merged = sortSources([
    ...pp.sources,
    ...sep,
    ...web.sources,
    ...arch,
    ...gut,
    ...per,
  ]);

  const seen = new Set<string>();
  const deduped: RetrievedSource[] = [];
  for (const s of merged) {
    const key = (s.url ?? s.title).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(s);
  }

  return { sources: deduped, notes };
}
