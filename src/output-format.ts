import type { OutputFormat } from "./types.js";

export function pickOutputFormat(json: boolean, latex: boolean, obsidian: boolean): OutputFormat {
  if (json) return "json";
  if (latex) return "latex";
  if (obsidian) return "obsidian";
  return "md";
}
