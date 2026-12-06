// Real surface: the locked checks run quick ones first, up to the first one that fails. Two checks need a.txt:
// 1-slow.sh (it sleeps 1 second) and 2-quick.sh. Each writes its name and what a.txt says to a log. With a.txt back
// at the plan commit ("nothing yet"), the log must show 2-quick.sh alone: it runs first, it fails, and 1-slow.sh does not run.
import { join } from "node:path";
import { check, fail, logLines, repo, tmp, wantReport } from "./lib.mjs";

check(() => {
  const log = join(tmp(), "log");
  const body = (name, sleep) => `${sleep ? "sleep 1\n" : ""}echo "${name} $(cat a.txt)" >> "${log}"\ngrep -q hello a.txt && echo "a.txt says hello"\n`;
  const f = repo();
  f.plan("s1", { "1-slow.sh": body("slow", true), "2-quick.sh": body("quick", false) });
  f.work("s1", { "a.txt": "hello\n", "extra.txt": "more\n" });
  const start = logLines(log).length;
  const r = f.probe({}, "s1");
  wantReport(r, ["extra.txt"], ["a.txt"], "onus probe s1");
  const back = logLines(log).slice(start).filter((l) => l.endsWith("nothing yet"));
  if (back.join("|") !== "quick nothing yet") fail(`with a.txt back at the plan commit, the checks that ran were: ${JSON.stringify(back)}; wanted only the quick one`);
  return "with a file back at the plan commit, the quick check ran first and failed, and the slow one did not run";
});
