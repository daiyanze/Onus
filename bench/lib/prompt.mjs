import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BENCH, isTheme } from "./workspace.mjs";

/** The extra line a method arm gets. A theme names the entry for a goal: plan, then run. */
function skillLine(role, roles) {
  if (role === "goal") {
    if (roles?.plan && roles?.run) return `Use the \`${roles.plan}\` skill to plan this goal, then the \`${roles.run}\` skill to carry it out.`;
    return roles?.run ? `Use the \`${roles.run}\` skill for this.` : "";
  }
  return roles?.[role] ? `Use the \`${roles[role]}\` skill for this.` : "";
}

/**
 * The prompt for a checkpoint. Every arm gets the same words, except that a
 * method arm is told which of its skills to use, and an arm's own
 * `extraLines` (`ARMS` in method.mjs) go in the same place. `roles` is null
 * for "none" and for `review-only`, which is not told to use a skill.
 */
export function prompt(checkpoint, roles, extraLines = []) {
  const file = isTheme(checkpoint) ? "theme.md" : checkpoint === "cp1" ? "cp1.md" : "cp2.md";
  const shared = readFileSync(join(BENCH, "prompts/shared.md"), "utf8").trim();
  return readFileSync(join(BENCH, "prompts", file), "utf8")
    .replace("{{shared}}", shared)
    .replace(/\{\{use:(\w+)\}\}/g, (_, role) => [skillLine(role, roles), ...extraLines].filter(Boolean).join("\n\n"))
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
