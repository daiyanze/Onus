// level: surface
// "Decided for you" is made from evidence/s1/decided.md, which the writer adds after `onus verify` (it is under
// evidence/, so the page is still of the same work state): `- <path>:<line> | <choice> | <reason>` shows as
// `<path>:<line>: <choice> (<reason>)`, `- - | <choice> | <reason>` as `<choice> (<reason>)`; a heading, an empty line
// or other text is not read; a line that starts with "- " and has not three fields shows in "Look at these" as
// `decided.md line <k> is not in the form`.
import { check, fail, hasLine, pageOf, repo } from "./lib.mjs";

check(() => {
  const f = repo();
  f.verify("pass");
  f.put("evidence/s1/decided.md", [
    "# Decided in s1", "",
    "- app.txt:1 | the greeting is hello | the request says so",
    "- - | the base of the PR is sprint/M3 | the request says so",
    "some other text that is not a choice",
    "- only | two fields",
  ].join("\n") + "\n");
  f.commit("evidence: s1", "evidence");
  const p = pageOf(f);
  hasLine(p, "Decided for you", "app.txt:1: the greeting is hello (the request says so)");
  hasLine(p, "Decided for you", "the base of the PR is sprint/M3 (the request says so)");
  const d = p.body("Decided for you");
  if (d.length !== 2) fail(`"Decided for you" has ${d.length} lines for 2 choices:\n${d.join("\n")}`);
  if (d.some((l) => /-:|- \||Decided in s1|other text|two fields/.test(l))) fail(`"Decided for you" shows a line that is not a choice, or the "-" path:\n${d.join("\n")}`);
  hasLine(p, "Look at these", "decided.md line 6 is not in the form");
  return "Decided for you shows each choice of decided.md as path:line: choice (reason), or choice (reason) for \"-\"; a bad line is named in Look at these.";
});
