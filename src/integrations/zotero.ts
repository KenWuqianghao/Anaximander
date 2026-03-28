import type { AppConfig } from "../config.js";
import type { RetrievedSource } from "../schemas.js";

/**
 * Non-blocking Zotero bridge. Requires Zotero web API credentials and a sync'd library.
 * MVP: returns a stub path; implement POST /users/{userID}/items in a follow-up.
 */
export async function exportSessionToZotero(
  _config: AppConfig,
  _sources: RetrievedSource[],
  _outPath: string,
): Promise<{ ok: boolean; path?: string; message: string }> {
  void _config;
  void _sources;
  void _outPath;
  return {
    ok: false,
    message:
      "Zotero export stub: set ZOTERO_API_KEY and ZOTERO_USER_ID, then implement item creation or use Better BibTeX manual import.",
  };
}
