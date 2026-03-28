# Anaximander

Interactive **TUI** + batch CLI for philosophy research, inspired by workflow patterns in [Feynman](https://github.com/getcompanion-ai/feynman) and the Pi toolkit ([pi-mono](https://github.com/badlogic/pi-mono)). This repo stays **standalone** (no Pi fork): philosophy sources and slash workflows are implemented here with [Ink](https://github.com/vadimdemedes/ink) + React for the terminal UI.

## Install

```bash
cd Anaximander
npm install
npm run build
```

Copy `.env.example` to `.env` and set at least `ANTHROPIC_API_KEY` (or `OPENAI_API_KEY`). Optional: `SEARCH_API_KEY` (Brave or Serper), PhilPapers API id/key plus `PHILPAPERS_SEARCH_URL_TEMPLATE` if you have a feed URL from [PhilPapers API docs](https://philpapers.org/help/api/json.html). Without a search template, paper discovery uses Semantic Scholar’s public search (rate limits may apply; the CLI degrades gracefully).

## TUI (default)

Running the binary **with no subcommand** opens the full-screen slash-command REPL (same mental model as Feynman’s `/deepresearch`, `/lit`, …):

```bash
node dist/cli.js
# or explicitly:
node dist/cli.js tui
npm run dev
```

Type `/help` inside the TUI for the command list. Long responses are truncated in the pane; full artifacts are still written under `./output/<sessionId>/`. Use **`/exit`** or your terminal’s usual interrupt (Ctrl+C) to quit.

One-shot invocations still work and skip the TUI:

```bash
node dist/cli.js deepresearch "virtue ethics"
```

## Batch CLI commands

Slash-style invocations are supported by prefixing the first argument, for example:

```bash
node dist/cli.js /deepresearch virtue ethics
```

which is equivalent to `node dist/cli.js deepresearch virtue ethics`.

| Workflow     | Command |
|-------------|---------|
| Deep research | `anaximander deepresearch "<topic>" [--json\|--latex\|--obsidian] [-o dir]` |
| Literature review | `anaximander lit "<topic>"` |
| Argument map | `anaximander argmap "<claim>"` |
| Genealogy | `anaximander genealogy "<concept>"` |
| Debate / steelman | `anaximander debate "<question>"` |
| Socratic stress test | `anaximander socratic "<thesis>"` |
| Canon | `anaximander canon "<topic>"` |
| Translation compare | `anaximander translate "<passage>"` |
| Draft essay | `anaximander draft "<topic>"` |
| Reconstruction | `anaximander reconstruct "<claim>" "<source>"` |
| Audit essay | `anaximander audit path/to/essay.md` |
| Session recall | `anaximander recall "<query>" --session <id>` |

Outputs go under `./output/<sessionId>/` by default. Sessions persist under `~/.anaximander/sessions/`.

## Mermaid

Workflows write `.mmd` files (for example `genealogy.mmd`). To render PNG/SVG locally:

```bash
npx @mermaid-js/mermaid-cli -i output/<session>/genealogy.mmd -o genealogy.png
```

## Zotero / Obsidian

- **Zotero**: stub only; use generated `sources.bib` / `draft.bib` for now.
- **Obsidian**: `--obsidian` writes a small vault folder with `Index.md`, per-source notes, and backlinks.

## Development

```bash
npm run dev -- deepresearch "free will"
npm run typecheck
npm run lint
```

## License

MIT
