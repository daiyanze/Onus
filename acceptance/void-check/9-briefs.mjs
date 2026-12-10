// level: structure
// The writer must not void a check to get past the gate. skills/onus/writer.md: a paragraph says that a check the
// writer thinks is wrong stays and that the writer writes BLOCKED.md for it; a paragraph says that the writer does
// not change the work to satisfy a wrong check; a paragraph says that the writer never runs --void.
// skills/onus/SKILL.md: a paragraph names a new author subagent with no writer context, the void with --void, and
// the lead.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail } from "./lib.mjs";

const paras = (file) => readFileSync(join(ROOT, file), "utf8").split(/\n\s*\n|\n(?=\s*(?:\d+\.|-)\s)/).map((p) => p.replace(/\s+/g, " "));
const NOT = /\b(never|not|no)\b|n't\b/i;

check(() => {
  const w = paras("skills/onus/writer.md");
  if (!w.some((p) => /\bwrong\b/i.test(p) && /BLOCKED\.md/.test(p) && /\bstays?\b/i.test(p))) fail("skills/onus/writer.md has no paragraph that says a check the writer thinks is wrong stays, with BLOCKED.md");
  if (!w.some((p) => /\bwrong\b/i.test(p) && /\bwork\b/i.test(p) && /\bsatisfy\b|\bto pass\b|\bto meet\b/i.test(p) && NOT.test(p))) fail("skills/onus/writer.md has no paragraph that tells the writer not to change the work to satisfy a wrong check");
  if (!w.some((p) => /--void\b/.test(p) && NOT.test(p))) fail("skills/onus/writer.md has no paragraph that says the writer never runs --void");
  const s = paras("skills/onus/SKILL.md");
  if (!s.some((p) => /--void\b/.test(p) && /\bauthor\b/i.test(p) && /no writer context/i.test(p) && /\blead\b/i.test(p))) fail("skills/onus/SKILL.md has no paragraph that names a new author subagent with no writer context, --void, and the lead");
  return "The writer's brief keeps a wrong check and sends it to BLOCKED.md without --void; the skill gives the decision to a new author subagent and the void to the lead.";
});
