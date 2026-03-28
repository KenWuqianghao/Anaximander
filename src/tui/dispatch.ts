import { parse } from "shell-quote";
import { loadConfig } from "../config.js";
import { SessionStore } from "../session.js";
import { pickOutputFormat } from "../output-format.js";
import { runDeepResearch } from "../skills/deepresearch.js";
import { runLitReview } from "../skills/lit.js";
import { runArgMap } from "../skills/argmap.js";
import { runGenealogySkill } from "../skills/genealogy.js";
import { runDebate } from "../skills/debate.js";
import { runSocratic } from "../skills/socratic.js";
import { runCanon } from "../skills/canon.js";
import { runTranslate } from "../skills/translate.js";
import { runDraft } from "../skills/draft.js";
import { runReconstruct } from "../skills/reconstruct.js";
import { runAudit } from "../skills/audit.js";

export type LogKind = "info" | "error" | "out";

export type TuiDispatchContext = {
  sessionId: string;
  setSessionId: (id: string) => void;
  append: (kind: LogKind, text: string) => void;
};

const KNOWN = new Set([
  "deepresearch",
  "lit",
  "argmap",
  "genealogy",
  "debate",
  "socratic",
  "canon",
  "translate",
  "draft",
  "reconstruct",
  "audit",
  "recall",
  "rec",
  "session",
  "help",
  "?",
  "exit",
  "quit",
]);

export const TUI_HELP = `
Slash commands (leading / optional):
  /deepresearch <topic>   full sweep + genealogy + verify
  /lit <topic>            literature review
  /argmap <claim>         Mermaid argument map
  /genealogy <concept>    concept timeline + diagram
  /debate <question>      thesis / antithesis / synthesis
  /socratic <thesis>      stress-test questions
  /canon <topic>          primary + secondary reading list
  /translate <passage>    translation comparison notes
  /draft <topic>          cited essay draft
  /reconstruct <claim> <source>
  /audit <file.md>        link + citation heuristics
  /recall <query>         search sources in active session
  /session [id]           show or set active session id
  /help                   this text
  /exit                   leave

Output is written under ./output/<sessionId>/ (and ~/.anaximander/sessions/).
`.trim();

function tokenize(line: string): string[] {
  const trimmed = line.trim();
  if (!trimmed) return [];
  let s = trimmed;
  if (s.startsWith("/")) s = s.slice(1);
  const parts = parse(s) as string[];
  return parts.map((p) => String(p));
}

export async function dispatchTuiLine(line: string, ctx: TuiDispatchContext): Promise<void> {
  const parts = tokenize(line);
  if (parts.length === 0) return;

  const cmd = parts[0]!.toLowerCase();
  const rest = parts.slice(1);

  if (!KNOWN.has(cmd)) {
    ctx.append("error", `Unknown command "${cmd}". Type /help for slash workflows.`);
    return;
  }

  const config = loadConfig();

  switch (cmd) {
    case "help":
    case "?":
      ctx.append("out", TUI_HELP);
      return;
    case "exit":
    case "quit":
      ctx.append("info", "Goodbye.");
      process.exit(0);
      return;
    case "session":
      if (rest.length === 0) {
        ctx.append("info", `Active session: ${ctx.sessionId}`);
        return;
      }
      ctx.setSessionId(rest[0]!);
      ctx.append("info", `Session set to ${rest[0]}`);
      return;
    case "recall":
    case "rec": {
      const q = rest.join(" ").trim();
      if (!q) {
        ctx.append("error", "Usage: /recall <query>");
        return;
      }
      const store = new SessionStore();
      try {
        await store.load(ctx.sessionId);
      } catch {
        ctx.append("error", `No session on disk for ${ctx.sessionId}. Run a workflow first.`);
        return;
      }
      const hits = store.recall(q, 20);
      if (!hits.length) {
        ctx.append("out", "(no hits)");
        return;
      }
      ctx.append(
        "out",
        hits.map((h) => `• ${h.title} (${h.source}) ${h.url ?? ""}`).join("\n"),
      );
      return;
    }
    case "deepresearch": {
      const topic = rest.join(" ").trim();
      if (!topic) {
        ctx.append("error", "Usage: /deepresearch <topic>");
        return;
      }
      ctx.append("info", "Running deepresearch (this may take a while)…");
      const res = await runDeepResearch(config, topic, {
        sessionId: ctx.sessionId,
        format: pickOutputFormat(false, false, false),
      });
      ctx.setSessionId(res.sessionId);
      ctx.append("out", `Done.\nSession: ${res.sessionId}\nOutput: ${res.outDir}`);
      return;
    }
    case "lit": {
      const topic = rest.join(" ").trim();
      if (!topic) {
        ctx.append("error", "Usage: /lit <topic>");
        return;
      }
      const res = await runLitReview(config, topic, {
        sessionId: ctx.sessionId,
        format: pickOutputFormat(false, false, false),
      });
      ctx.setSessionId(res.sessionId);
      ctx.append("out", `${res.text}\n\n— Session: ${res.sessionId} → ${res.outDir}`);
      return;
    }
    case "argmap": {
      const claim = rest.join(" ").trim();
      if (!claim) {
        ctx.append("error", "Usage: /argmap <claim>");
        return;
      }
      const sid = ctx.sessionId;
      const res = await runArgMap(config, claim, { sessionId: sid, format: pickOutputFormat(false, false, false) });
      ctx.append("out", `${res.md}\n— ${res.outDir}`);
      return;
    }
    case "genealogy": {
      const concept = rest.join(" ").trim();
      if (!concept) {
        ctx.append("error", "Usage: /genealogy <concept>");
        return;
      }
      const res = await runGenealogySkill(config, concept, {
        sessionId: ctx.sessionId,
        format: pickOutputFormat(false, false, false),
      });
      ctx.setSessionId(res.sessionId);
      ctx.append("out", `Genealogy written.\nSession: ${res.sessionId}\nOutput: ${res.outDir}`);
      return;
    }
    case "debate": {
      const q = rest.join(" ").trim();
      if (!q) {
        ctx.append("error", "Usage: /debate <question>");
        return;
      }
      const md = await runDebate(config, q, {
        sessionId: ctx.sessionId,
        format: pickOutputFormat(false, false, false),
      });
      ctx.append("out", md);
      return;
    }
    case "socratic": {
      const thesis = rest.join(" ").trim();
      if (!thesis) {
        ctx.append("error", "Usage: /socratic <thesis>");
        return;
      }
      const md = await runSocratic(config, thesis, {
        sessionId: ctx.sessionId,
        format: pickOutputFormat(false, false, false),
      });
      ctx.append("out", md);
      return;
    }
    case "canon": {
      const topic = rest.join(" ").trim();
      if (!topic) {
        ctx.append("error", "Usage: /canon <topic>");
        return;
      }
      const res = await runCanon(config, topic, {
        sessionId: ctx.sessionId,
        format: pickOutputFormat(false, false, false),
      });
      ctx.setSessionId(res.sessionId);
      ctx.append("out", `Canon list written.\nSession: ${res.sessionId}\nOutput: ${res.outDir}`);
      return;
    }
    case "translate": {
      const passage = rest.join(" ").trim();
      if (!passage) {
        ctx.append("error", "Usage: /translate <passage>");
        return;
      }
      const md = await runTranslate(config, passage, {
        sessionId: ctx.sessionId,
        format: pickOutputFormat(false, false, false),
      });
      ctx.append("out", md);
      return;
    }
    case "draft": {
      const topic = rest.join(" ").trim();
      if (!topic) {
        ctx.append("error", "Usage: /draft <topic>");
        return;
      }
      const res = await runDraft(config, topic, {
        sessionId: ctx.sessionId,
        format: pickOutputFormat(false, false, false),
      });
      ctx.setSessionId(res.sessionId);
      ctx.append("out", `Draft written.\nSession: ${res.sessionId}\nOutput: ${res.outDir}`);
      return;
    }
    case "reconstruct": {
      if (rest.length < 2) {
        ctx.append("error", 'Usage: /reconstruct <claim> <source> (quote multi-word claim)');
        return;
      }
      const source = rest[rest.length - 1]!;
      const claim = rest.slice(0, -1).join(" ").trim();
      const res = await runReconstruct(config, claim, source, {
        sessionId: ctx.sessionId,
        format: pickOutputFormat(false, false, false),
      });
      ctx.setSessionId(res.sessionId);
      ctx.append("out", `Reconstruction saved.\nSession: ${res.sessionId}\nOutput: ${res.outDir}`);
      return;
    }
    case "audit": {
      if (rest.length < 1) {
        ctx.append("error", "Usage: /audit <path-to-essay.md>");
        return;
      }
      const file = rest[0]!;
      const res = await runAudit(file, {
        sessionId: ctx.sessionId,
        format: pickOutputFormat(false, false, false),
      });
      ctx.append("out", `${res.report}\n— ${res.outDir}`);
      return;
    }
    default:
      ctx.append("error", `Unhandled command: ${cmd}`);
  }
}
