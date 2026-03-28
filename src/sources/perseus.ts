import type { RetrievedSource } from "../types.js";

/** Second-pass: Perseus CTS URN resolution; returns empty in MVP. */
export async function searchPerseus(_authorWork: string, _limit = 5): Promise<RetrievedSource[]> {
  void _authorWork;
  void _limit;
  return [];
}
