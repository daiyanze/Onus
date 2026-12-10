// level: structure
// Criterion: revision 13 is a new part at the end of the plan, after revision
// 12, headed `## Revision 13 (owner, chat, ...)` like the others; it takes the
// place of "Sprint R"; it has items 1 to 4.
import { fail, find, ok, part, plan, sections } from "./lib.mjs";

const text = plan();
const lines = text.split("\n");
const at = lines.findIndex((l) => /^## Revision 13\b/.test(l));
if (at < 0) fail('the plan has no part headed "## Revision 13"');
if (!/^## Revision 13 \(owner, chat, [^)]+\)\s*$/.test(lines[at])) fail(`the heading is "${lines[at]}", not "## Revision 13 (owner, chat, ...)"`);
const r12 = lines.findIndex((l) => /^## Revision 12\b/.test(l));
if (r12 < 0 || r12 > at) fail("revision 13 is not after revision 12");
if (lines.some((l, i) => i > at && /^## /.test(l))) fail("revision 13 is not the last part of the plan: a `## ` heading comes after it");
const p = part();
const r = find(sections(p).concat([p.split(/\n\s*\n/)].flat()), [["Sprint R", /\bSprint R\b/], ["takes its place", /\b(place|instead|replac|supersed)/i]]);
if (r.missing.length) fail(`no paragraph of revision 13 says that it takes the place of "Sprint R"; it lacks: ${r.missing.join("; ")}`);
const item = (n) => new RegExp(`^(#{3,6}\\s+)?(\\*\\*)?(item\\s+)?${n}[.):]`, "im");
const missing = [1, 2, 3, 4].filter((n) => !item(n).test(p));
if (missing.length) fail(`revision 13 lacks item(s) ${missing.join(", ")} (a numbered line or subheading)`);
ok("The plan ends with a part headed `## Revision 13 (owner, chat, ...)` after revision 12; it takes the place of Sprint R and has items 1 to 4.");
