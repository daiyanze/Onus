// Structure: skills/onus/SKILL.md has at most 80 lines, and one paragraph (or list item) of it says that a session
// that starts on a sprint branch runs `onus status` first: it names `onus status`, a sprint branch, and "first".
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail } from "./lib.mjs";

check(() => {
  const text = readFileSync(join(ROOT, "skills", "onus", "SKILL.md"), "utf8");
  const n = text.trimEnd().split("\n").length;
  if (n > 80) fail(`skills/onus/SKILL.md has ${n} lines; at most 80`);
  const parts = text.split(/\n\s*\n|\n(?=\s*(?:\d+\.|[-*]) )/);
  const hit = parts.find((p) => /`onus status`/.test(p) && /sprint[ -]branch|`sprint\/<?[\w-]*>?`/i.test(p) && /\bfirst\b|\bbefore\b|\bstart/i.test(p));
  if (!hit) fail("no paragraph of skills/onus/SKILL.md says that a session on a sprint branch runs `onus status` first");
  return `skills/onus/SKILL.md (${n} lines) says a session on a sprint branch runs onus status first: ${hit.trim().replace(/\s+/g, " ").slice(0, 120)}`;
});
