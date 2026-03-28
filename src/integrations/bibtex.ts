import type { RetrievedSource } from "../schemas.js";

function bibtexKey(s: RetrievedSource, i: number): string {
  const auth = (s.authors[0] ?? "anon").replace(/[^a-z]/gi, "").slice(0, 8).toLowerCase();
  const yr = s.year ?? "nd";
  return `${auth}${yr}${i}`;
}

export function sourcesToBibTeX(sources: RetrievedSource[]): string {
  const lines: string[] = [];
  let i = 0;
  for (const s of sources) {
    if (!s.title) continue;
    const key = bibtexKey(s, i++);
    lines.push(`@misc{${key},`);
    lines.push(`  title = {${s.title}},`);
    if (s.authors.length) lines.push(`  author = {${s.authors.join(" and ")}},`);
    if (s.year) lines.push(`  year = {${s.year}},`);
    if (s.url) lines.push(`  howpublished = {\\url{${s.url}}},`);
    lines.push(`  note = {Source: ${s.source}},`);
    lines.push(`}`);
    lines.push("");
  }
  return lines.join("\n");
}
