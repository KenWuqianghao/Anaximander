#!/usr/bin/env node
import { Command, Option } from "commander";
import { randomUUID } from "node:crypto";
import { loadConfig } from "./config.js";
import { SessionStore } from "./session.js";
import { pickOutputFormat } from "./output-format.js";
import { runDeepResearch } from "./skills/deepresearch.js";
import { runLitReview } from "./skills/lit.js";
import { runArgMap } from "./skills/argmap.js";
import { runGenealogySkill } from "./skills/genealogy.js";
import { runDebate } from "./skills/debate.js";
import { runSocratic } from "./skills/socratic.js";
import { runCanon } from "./skills/canon.js";
import { runTranslate } from "./skills/translate.js";
import { runDraft } from "./skills/draft.js";
import { runReconstruct } from "./skills/reconstruct.js";
import { runAudit } from "./skills/audit.js";

function normalizeArgv(argv: string[]): string[] {
  const copy = [...argv];
  const first = copy[2];
  if (first?.startsWith("/")) {
    const cmd = first.slice(1);
    return [copy[0]!, copy[1]!, cmd, ...copy.slice(3)];
  }
  return copy;
}

const program = new Command();
program
  .name("anaximander")
  .description("Philosophy research agent (run with no args for Ink TUI; subcommands = batch CLI)")
  .version("0.1.0");

const sessionOpt = new Option("--session <id>", "reuse or name a session id");
const outOpt = new Option("-o, --out <dir>", "output directory base");
const fmtJson = new Option("--json", "emit structured JSON artifacts");
const fmtLatex = new Option("--latex", "emit LaTeX artifact");
const fmtObs = new Option("--obsidian", "emit Obsidian vault folder");

program
  .command("deepresearch")
  .argument("<topic...>")
  .addOption(sessionOpt)
  .addOption(outOpt)
  .addOption(fmtJson)
  .addOption(fmtLatex)
  .addOption(fmtObs)
  .action(async (topicParts: string[], opts) => {
    const topic = topicParts.join(" ").trim();
    const config = loadConfig();
    const res = await runDeepResearch(config, topic, {
      sessionId: opts.session,
      outDir: opts.out,
      format: pickOutputFormat(opts.json, opts.latex, opts.obsidian),
    });
    console.log(`Session: ${res.sessionId}\nOutput: ${res.outDir}`);
  });

program
  .command("lit")
  .argument("<topic...>")
  .addOption(sessionOpt)
  .addOption(outOpt)
  .addOption(fmtJson)
  .addOption(fmtLatex)
  .addOption(fmtObs)
  .action(async (topicParts: string[], opts) => {
    const topic = topicParts.join(" ").trim();
    const config = loadConfig();
    const res = await runLitReview(config, topic, {
      sessionId: opts.session,
      outDir: opts.out,
      format: pickOutputFormat(opts.json, opts.latex, opts.obsidian),
    });
    console.log(res.text);
    console.error(`\nSession: ${res.sessionId}\nOutput: ${res.outDir}`);
  });

program
  .command("argmap")
  .argument("<claim...>")
  .addOption(sessionOpt)
  .addOption(outOpt)
  .addOption(fmtJson)
  .action(async (claimParts: string[], opts) => {
    const config = loadConfig();
    const claim = claimParts.join(" ").trim();
    const sessionId = opts.session ?? randomUUID();
    const res = await runArgMap(config, claim, {
      sessionId,
      outDir: opts.out,
      format: pickOutputFormat(opts.json, false, false),
    });
    console.log(res.md);
    console.error(`\nOutput: ${res.outDir}`);
  });

program
  .command("genealogy")
  .argument("<concept...>")
  .addOption(sessionOpt)
  .addOption(outOpt)
  .addOption(fmtJson)
  .addOption(fmtObs)
  .addOption(fmtLatex)
  .action(async (parts: string[], opts) => {
    const concept = parts.join(" ").trim();
    const config = loadConfig();
    const res = await runGenealogySkill(config, concept, {
      sessionId: opts.session,
      outDir: opts.out,
      format: pickOutputFormat(Boolean(opts.json), Boolean(opts.latex), Boolean(opts.obsidian)),
    });
    console.error(`Session: ${res.sessionId}\nOutput: ${res.outDir}`);
  });

program
  .command("debate")
  .argument("<question...>")
  .addOption(sessionOpt)
  .addOption(outOpt)
  .addOption(fmtJson)
  .action(async (parts: string[], opts) => {
    const config = loadConfig();
    const sessionId = opts.session ?? randomUUID();
    const md = await runDebate(config, parts.join(" ").trim(), {
      sessionId,
      outDir: opts.out,
      format: pickOutputFormat(opts.json, false, false),
    });
    console.log(md);
  });

program
  .command("socratic")
  .argument("<thesis...>")
  .addOption(sessionOpt)
  .addOption(outOpt)
  .addOption(fmtJson)
  .action(async (parts: string[], opts) => {
    const config = loadConfig();
    const sessionId = opts.session ?? randomUUID();
    const md = await runSocratic(config, parts.join(" ").trim(), {
      sessionId,
      outDir: opts.out,
      format: pickOutputFormat(opts.json, false, false),
    });
    console.log(md);
  });

program
  .command("canon")
  .argument("<topic...>")
  .addOption(sessionOpt)
  .addOption(outOpt)
  .addOption(fmtJson)
  .action(async (parts: string[], opts) => {
    const config = loadConfig();
    const res = await runCanon(config, parts.join(" ").trim(), {
      sessionId: opts.session,
      outDir: opts.out,
      format: pickOutputFormat(opts.json, false, false),
    });
    console.error(`Session: ${res.sessionId}\nOutput: ${res.outDir}`);
  });

program
  .command("translate")
  .argument("<passage...>")
  .addOption(sessionOpt)
  .addOption(outOpt)
  .addOption(fmtJson)
  .action(async (parts: string[], opts) => {
    const config = loadConfig();
    const sessionId = opts.session ?? randomUUID();
    const md = await runTranslate(config, parts.join(" ").trim(), {
      sessionId,
      outDir: opts.out,
      format: pickOutputFormat(opts.json, false, false),
    });
    console.log(md);
  });

program
  .command("draft")
  .argument("<topic...>")
  .addOption(sessionOpt)
  .addOption(outOpt)
  .addOption(fmtJson)
  .addOption(fmtLatex)
  .addOption(fmtObs)
  .action(async (parts: string[], opts) => {
    const config = loadConfig();
    const res = await runDraft(config, parts.join(" ").trim(), {
      sessionId: opts.session,
      outDir: opts.out,
      format: pickOutputFormat(opts.json, opts.latex, opts.obsidian),
    });
    console.error(`Session: ${res.sessionId}\nOutput: ${res.outDir}`);
  });

program
  .command("reconstruct")
  .description("reconstruct argument from claim + source hint (quote multi-word args)")
  .argument("<claim>", "target claim")
  .argument("<source>", "primary source label or URL")
  .addOption(sessionOpt)
  .addOption(outOpt)
  .addOption(fmtJson)
  .action(async (claim: string, source: string, opts) => {
    const config = loadConfig();
    const res = await runReconstruct(config, claim, source, {
      sessionId: opts.session,
      outDir: opts.out,
      format: pickOutputFormat(opts.json, false, false),
    });
    console.error(`Session: ${res.sessionId}\nOutput: ${res.outDir}`);
  });

program
  .command("audit")
  .argument("<essayFile>")
  .addOption(sessionOpt)
  .addOption(outOpt)
  .addOption(fmtJson)
  .action(async (essayFile: string, opts) => {
    const sessionId = opts.session ?? randomUUID();
    const res = await runAudit(essayFile, {
      sessionId,
      outDir: opts.out,
      format: pickOutputFormat(opts.json, false, false),
    });
    console.log(res.report);
    console.error(`\nOutput: ${res.outDir}`);
  });

program
  .command("recall")
  .argument("<query...>")
  .requiredOption("--session <id>")
  .action(async (queryParts: string[], opts) => {
    const store = new SessionStore();
    await store.load(opts.session);
    const q = queryParts.join(" ").trim();
    const hits = store.recall(q, 20);
    for (const h of hits) {
      console.log(`- ${h.title} (${h.source}) ${h.url ?? ""}`);
    }
    if (!hits.length) console.log("(no hits)");
  });

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const openTui =
    argv.length === 0 || (argv.length === 1 && (argv[0] === "tui" || argv[0] === "repl"));
  if (openTui) {
    const { launchTui } = await import("./tui/launch.js");
    await launchTui();
    return;
  }
  process.argv = normalizeArgv(process.argv);
  await program.parseAsync(process.argv);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
