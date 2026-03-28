import { httpClient } from "../http.js";
import type { RetrievedSource } from "../schemas.js";

export type LinkCheck = { url: string; ok: boolean; status?: number; error?: string };

export type VerificationReport = {
  links: LinkCheck[];
  deadLinkUrls: string[];
  notes: string[];
};

async function checkUrl(url: string): Promise<LinkCheck> {
  const client = httpClient(12_000);
  try {
    const res = await client.head(url, { throwHttpErrors: false, followRedirect: true });
    const ok = res.statusCode >= 200 && res.statusCode < 400;
    if (ok) return { url, ok: true, status: res.statusCode };
    const getRes = await client.get(url, { throwHttpErrors: false, followRedirect: true });
    const getOk = getRes.statusCode >= 200 && getRes.statusCode < 400;
    return { url, ok: getOk, status: getRes.statusCode };
  } catch (e) {
    return { url, ok: false, error: (e as Error).message };
  }
}

export async function verifySources(sources: RetrievedSource[]): Promise<VerificationReport> {
  const urls = [...new Set(sources.map((s) => s.url).filter((u): u is string => Boolean(u)))];
  const checks = await Promise.all(urls.slice(0, 40).map((u) => checkUrl(u)));
  const dead = checks.filter((c) => !c.ok).map((c) => c.url);
  return {
    links: checks,
    deadLinkUrls: dead,
    notes:
      dead.length > 0
        ? [`Flagged ${dead.length} potentially dead or blocked URLs (HEAD/GET check).`]
        : ["All sampled URLs responded successfully."],
  };
}

const citationLike =
  /\([^)]*\d{4}[^)]*\)|\[[^\]]+\d{4}[^\]]*\]|\bet\s+al\.?\s*\(\d{4}\)/i;

export function scanEssayForSuspiciousCitations(markdown: string): string[] {
  const lines = markdown.split("\n");
  const flags: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.includes("http") && !line.includes("](")) {
      flags.push(`Line ${i + 1}: raw URL not formatted as markdown link`);
    }
    if (/\baccording to\b/i.test(line) && !citationLike.test(line) && line.length > 40) {
      flags.push(`Line ${i + 1}: factual claim without parenthetical/year citation pattern`);
    }
  }
  return flags;
}
