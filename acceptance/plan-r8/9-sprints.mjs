// Criterion: sprints P1 to P4 in "Sprints and issues", each small enough to
// test from a phone: P1 entry, P2 `Uses` and `Reply`, P3 depth, P4 cover.
import { fail, ok, plan, section } from "./lib.mjs";

const s = section(plan(), "Sprints and issues");
if (!s) fail('the plan has no section "## Sprints and issues"');
const row = (p) => s.split("\n").find((l) => new RegExp(`^\\s*(\\|\\s*|[-*]\\s+)?(\\*\\*)?${p}\\b`).test(l));
const want = {
  P1: [["entry: addition 9 or the approaches folder", /\b9\b|approach|entry/i]],
  P2: [["`Uses`", /\bUses\b/], ["`Reply`", /\bReply\b/]],
  P3: [["`root-cause`", /root-cause/], ["`refactor`", /\brefactor\b/], ["`investigate`", /investigate/]],
  P4: [["`perf`", /\bperf\b/], ["`prototype`", /prototype/], ["`no-fit`", /no-fit/]],
};
const faults = [];
for (const [p, terms] of Object.entries(want)) {
  const l = row(p);
  if (!l) { faults.push(`no line starts with ${p}`); continue; }
  const miss = terms.filter(([, re]) => !re.test(l)).map(([t]) => t);
  if (miss.length) faults.push(`${p} does not name ${miss.join(", ")}`);
}
if (!/phone/i.test(s)) faults.push("the section does not say how each sprint is tested from a phone");
if (faults.length) fail(faults.join(" | "));
ok('"Sprints and issues" has P1 (entry), P2 (`Uses`, `Reply`), P3 (depth), P4 (cover), and says how each is tested from a phone');
