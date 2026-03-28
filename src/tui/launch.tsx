import { render } from "ink";
import { App } from "./App.js";

export async function launchTui(): Promise<void> {
  const { waitUntilExit } = render(<App />);
  await waitUntilExit();
}
