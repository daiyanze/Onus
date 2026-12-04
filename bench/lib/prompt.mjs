import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BENCH, isTheme } from "./workspace.mjs";

/**
 * The prompt for a checkpoint. Every arm gets the same words; an arm's own
 * lines (`ARMS` in method.mjs) go where the template has `{{use:...}}`.
 */
export function prompt(checkpoint, extraLines = []) {
  const file = isTheme(checkpoint) ? "theme.md" : checkpoint === "cp1" ? "cp1.md" : "cp2.md";
  const shared = readFileSync(join(BENCH, "prompts/shared.md"), "utf8").trim();
  return readFileSync(join(BENCH, "prompts", file), "utf8")
    .replace("{{shared}}", shared)
    .replace(/\{\{use:(\w+)\}\}/g, () => extraLines.filter(Boolean).join("\n\n"))
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
