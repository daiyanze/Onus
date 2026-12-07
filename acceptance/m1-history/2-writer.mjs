// level: structure
// Criterion 2: skills/onus/writer.md, the writer's brief, says in one unit (a step, a list item or a paragraph) that
// the writer runs `onus verify` of its own sprint and does not run the checks of other sprints. The file has 40 lines
// or fewer.
import { check, fail, read } from "./lib.mjs";

const FILE = "skills/onus/writer.md";

check(() => {
  const text = read(FILE);
  const lines = text.replace(/\n$/, "").split("\n").length;
  if (lines > 40) fail(`${FILE} has ${lines} lines, more than 40`);
  // Units: paragraphs, with each list item (numbered or bulleted) a unit of its own.
  const units = text.split(/\n\s*\n|\n(?=\s*(?:\d+\.|[-*])\s)/).map((u) => u.replace(/\s+/g, " ").trim()).filter(Boolean);
  const need = [
    ["onus verify", /\bonus verify\b/],
    ["of its own sprint", /\b(own|its|this|your|the writer's) sprint\b|<sprint>/i],
    ["the checks of other sprints", /\b(checks?|acceptance)\b[^.]*\b(other|another|different) sprints?\b|\b(other|another|different) sprints?'?\s*(checks?|acceptance)/i],
    ["a not", /\b(not|no|never|only)\b|n't\b/i],
  ];
  const scored = units.map((u) => ({ u, missing: need.filter(([, re]) => !re.test(u)).map(([w]) => w) })).sort((a, b) => a.missing.length - b.missing.length);
  const best = scored[0];
  if (!best || best.missing.length) fail(`no unit of ${FILE} says the writer runs onus verify of its own sprint and not the checks of other sprints; the closest lacks: ${best?.missing.join("; ")} ("${best?.u.slice(0, 100)}")`);
  return `${FILE} (${lines} lines, 40 at most) says the writer runs onus verify of its own sprint and not the checks of other sprints: "${best.u.slice(0, 120)}"`;
});
