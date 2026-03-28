import React, { useCallback, useState } from "react";
import { Box, Text } from "ink";
import TextInput from "ink-text-input";
import Spinner from "ink-spinner";
import { randomUUID } from "node:crypto";
import { dispatchTuiLine, TUI_HELP } from "./dispatch.js";

const MAX_LOG_LINES = 24;
const MAX_CHARS = 16_000;

function trimEntry(text: string): string {
  if (text.length <= MAX_CHARS) return text;
  return `${text.slice(0, MAX_CHARS)}\n… (truncated for TUI — see output/ files for full text)`;
}

const WELCOME = `Welcome. Type /help for slash commands (Feynman-style). Output: ./output/<session>/

`;

export function App(): React.ReactElement {
  const [sessionId, setSessionId] = useState<string>(() => randomUUID());
  const [log, setLog] = useState<{ kind: "info" | "error" | "out"; text: string }[]>([
    { kind: "out", text: WELCOME + TUI_HELP.split("\n").slice(0, 12).join("\n") + "\n…" },
  ]);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");

  const append = useCallback((kind: "info" | "error" | "out", text: string) => {
    setLog((prev) => [...prev.slice(-(MAX_LOG_LINES - 1)), { kind, text: trimEntry(text) }]);
  }, []);

  const onSubmit = useCallback(
    async (value: string) => {
      const line = value.trim();
      if (!line || busy) return;
      setBusy(true);
      setInput("");
      try {
        await dispatchTuiLine(line, {
          sessionId,
          setSessionId,
          append,
        });
      } catch (e) {
        append("error", e instanceof Error ? e.message : String(e));
      } finally {
        setBusy(false);
      }
    },
    [sessionId, append, busy],
  );

  const tail = log.slice(-MAX_LOG_LINES);

  return (
    <Box flexDirection="column" padding={1}>
      <Box marginBottom={1}>
        <Text bold color="cyan">
          Anaximander
        </Text>
        <Text> TUI · session </Text>
        <Text bold>{sessionId.slice(0, 10)}…</Text>
      </Box>
      <Box flexDirection="column" marginBottom={1}>
        {tail.map((row, i) => (
          <Text
            key={i}
            color={row.kind === "error" ? "red" : row.kind === "info" ? "yellow" : undefined}
          >
            {row.text}
          </Text>
        ))}
      </Box>
      {busy ? (
        <Box marginBottom={1}>
          <Text color="yellow">
            <Spinner type="dots" />
            {"  "}
            working…
          </Text>
        </Box>
      ) : null}
      <Box>
        <Text bold color="green">
          ›{" "}
        </Text>
        <TextInput
          value={input}
          onChange={setInput}
          onSubmit={onSubmit}
          focus={!busy}
          placeholder="/deepresearch …"
        />
      </Box>
    </Box>
  );
}
