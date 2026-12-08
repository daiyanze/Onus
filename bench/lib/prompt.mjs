import { readFileSync } from "node:fs";
import { join } from "node:path";
import { testRunner } from "./suite.mjs";
import { BENCH, isTheme } from "./workspace.mjs";

/**
 * The prompt for a checkpoint. Every arm gets the same words; an arm's own
 * lines (`ARMS` in method.mjs) go where the template has `{{use:...}}`.
 * A task of a suite (`task` given) uses `task.md`, with the text of the
 * task's ticket, as it is, at `{{ticket}}`. A Python task also gets
 * `python.md` at `{{python}}`, with the runner of its `test` command
 * (`testRunner`); the same words for every arm.
 */
export function prompt(checkpoint, extraLines = [], task = null) {
  const file = task ? "task.md" : isTheme(checkpoint) ? "theme.md" : checkpoint === "cp1" ? "cp1.md" : "cp2.md";
  const shared = readFileSync(join(BENCH, "prompts/shared.md"), "utf8").trim();
  const text = readFileSync(join(BENCH, "prompts", file), "utf8")
    .replace("{{shared}}", () => shared)
    .replace("{{python}}", () => (task?.python ? readFileSync(join(BENCH, "prompts/python.md"), "utf8").trim().replace("{{runner}}", () => testRunner(task.test)) : ""))
    .replace(/\{\{use:(\w+)\}\}/g, () => extraLines.filter(Boolean).join("\n\n"))
    .replace(/\n{3,}/g, "\n\n");
  // The ticket goes in last, word for word: no template rule touches its text.
  return (task ? text.replace("{{ticket}}", () => task.ticket.trim()) : text).trim();
}
