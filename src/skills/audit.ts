import fs from "node:fs/promises";
import path from "node:path";
import { scanEssayForSuspiciousCitations, verifySources } from "../agents/verifier.js";
import type { RetrievedSource } from "../schemas.js";
import type { OutputFormat } from "../types.js";
import { resolveOutputDir } from "../session.js";
import { createHash } from "node:crypto";

function extractUrls(md: string): string[] {
  const out = new Set<string>();
  const re = /\((https?:\/\/[^)\s]+)\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(md)) !== null) out.add(m[1]!);
  const re2 = /\]\((https?:\/\/[^)\s]+)\)/g;
  while ((m = re2.exec(md)) !== null) out.add(m[1]!);
  return [...out];
}

function urlToPseudoSource(url: string, i: number): RetrievedSource {
  const id = createHash("sha1").update(`audit:${url}`).digest("hex").slice(0, 12);
  return {
    id: `${id}-${i}`,
    source: "web",
    title: url,
    authors: [],
    url,
    openAccess: true,
  };
}

export async function runAudit(
  essayFile: string,
  opts: { sessionId: string; outDir?: string; format: OutputFormat },
): Promise<{ report: string; outDir: string }> {
  const resolved = path.resolve(essayFile);
  const abs = await fs.readFile(resolved, "utf8");
  const flags = scanEssayForSuspiciousCitations(abs);
  const urls = extractUrls(abs);
  const verification = await verifySources(urls.map((u, i) => urlToPseudoSource(u, i)));

  const lines = [
    `# Citation / link audit`,
    ``,
    `File: \`${resolved}\``,
    ``,
    `## Heuristic flags`,
    flags.length ? flags.map((f) => `- ${f}`).join("\n") : "_None._",
    ``,
    `## URL checks (${urls.length})`,
    ...verification.links.map((l) => `- ${l.ok ? "OK" : "FAIL"} ${l.url}${l.status ? ` (${l.status})` : ""}${l.error ? ` — ${l.error}` : ""}`),
    ``,
  ];
  const report = lines.join("\n");
  const outDir = resolveOutputDir(opts.outDir, opts.sessionId);
  await fs.mkdir(outDir, { recursive: true });
  if (opts.format === "json") {
    await fs.writeFile(
      path.join(outDir, "audit.json"),
      JSON.stringify({ essayFile: resolved, flags, urls, verification }, null, 2),
      "utf8",
    );
  } else {
    await fs.writeFile(path.join(outDir, "audit.md"), report, "utf8");
  }
  return { report, outDir };
}
