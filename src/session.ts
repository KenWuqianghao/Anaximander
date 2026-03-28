import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { JSONFilePreset } from "lowdb/node";
import FlexSearch from "flexsearch";
import type { RetrievedSource, SessionData } from "./schemas.js";
import { SessionDataSchema } from "./schemas.js";
import { sessionsDir, sessionFile } from "./paths.js";

const defaultSession = (id: string): SessionData => ({
  id,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  sources: [],
  notes: [],
  artifacts: [],
});

export class SessionStore {
  private db!: Awaited<ReturnType<typeof JSONFilePreset<SessionData>>>;
  private index = new FlexSearch.Index({ tokenize: "forward" });
  private idToSource = new Map<string, RetrievedSource>();

  private rebuildIndex(): void {
    this.index = new FlexSearch.Index({ tokenize: "forward" });
    this.idToSource.clear();
    for (const s of this.db.data.sources) {
      this.idToSource.set(s.id, s);
      const blob = `${s.title}\n${s.abstract ?? ""}\n${s.authors.join(" ")}`;
      this.index.add(s.id, blob);
    }
  }

  async init(sessionId?: string): Promise<string> {
    await fs.mkdir(sessionsDir(), { recursive: true });
    const id = sessionId ?? randomUUID();
    const file = sessionFile(id);
    this.db = await JSONFilePreset<SessionData>(file, defaultSession(id));
    await this.db.read();
    if (!SessionDataSchema.safeParse(this.db.data).success) {
      this.db.data = { ...defaultSession(id), ...this.db.data, id };
    }
    this.rebuildIndex();
    await this.persist();
    return id;
  }

  async load(sessionId: string): Promise<void> {
    const file = sessionFile(sessionId);
    try {
      await fs.access(file);
    } catch {
      throw new Error(`Session not found: ${sessionId}`);
    }
    this.db = await JSONFilePreset<SessionData>(file, defaultSession(sessionId));
    await this.db.read();
    const parsed = SessionDataSchema.safeParse(this.db.data);
    if (!parsed.success) {
      throw new Error(`Corrupt session ${sessionId}: ${parsed.error.message}`);
    }
    this.db.data = parsed.data;
    this.rebuildIndex();
  }

  get data(): SessionData {
    return this.db.data;
  }

  async persist(): Promise<void> {
    this.db.data.updatedAt = new Date().toISOString();
    await this.db.write();
  }

  async addSources(sources: RetrievedSource[]): Promise<void> {
    for (const s of sources) {
      const exists = this.db.data.sources.some((x) => x.id === s.id);
      if (!exists) {
        this.db.data.sources.push(s);
        this.idToSource.set(s.id, s);
        this.index.add(s.id, `${s.title}\n${s.abstract ?? ""}\n${s.authors.join(" ")}`);
      }
    }
    await this.persist();
  }

  async addArtifact(relPath: string, kind: string): Promise<void> {
    this.db.data.artifacts.push({ path: relPath, kind });
    await this.persist();
  }

  recall(query: string, limit = 15): RetrievedSource[] {
    const ids = this.index.search(query, limit) as string[];
    return ids
      .map((id) => this.idToSource.get(id))
      .filter((x): x is RetrievedSource => Boolean(x));
  }
}

export function resolveOutputDir(base: string | undefined, sessionId: string): string {
  return path.resolve(base ?? path.join(process.cwd(), "output", sessionId));
}
