import path from "node:path";
import os from "node:os";

export function anaximanderHome(): string {
  return path.join(os.homedir(), ".anaximander");
}

export function sessionsDir(): string {
  return path.join(anaximanderHome(), "sessions");
}

export function sessionFile(sessionId: string): string {
  return path.join(sessionsDir(), `${sessionId}.json`);
}
