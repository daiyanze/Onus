// Real surface and structure: the code of the probe is in scripts/onus-probe.mjs. With the scripts as they are, the
// probe names extra.txt; with a copy of onus.mjs and onus-more.mjs alone (no onus-probe.mjs), it does not.
// scripts/onus.mjs has 360 lines at most.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { HELLO, ROOT, check, fail, names, repo, tmp, wantReport } from "./lib.mjs";

const sprint = (cli) => {
  const f = repo({ cli });
  f.plan("s1", { "1-hello.sh": HELLO });
  f.work("s1", { "a.txt": "hello\n", "extra.txt": "more\n" });
  return f.probe({}, "s1");
};

check(() => {
  const count = readFileSync(join(ROOT, "scripts", "onus.mjs"), "utf8").trimEnd().split("\n").length;
  if (count > 360) fail(`scripts/onus.mjs has ${count} lines, more than 360`);
  wantReport(sprint(), ["extra.txt"], ["a.txt"], "onus probe s1 with scripts/onus-probe.mjs");
  const bare = join(tmp(), "scripts");
  mkdirSync(bare);
  for (const f of ["onus.mjs", "onus-more.mjs"]) copyFileSync(join(ROOT, "scripts", f), join(bare, f));
  const r = sprint(join(bare, "onus.mjs"));
  if (names(r, "extra.txt")) fail(`with no onus-probe.mjs, the probe still names extra.txt:\n${r.all.trim()}`);
  return `the probe comes from scripts/onus-probe.mjs (a report with it, none without it); scripts/onus.mjs has ${count} lines`;
});
