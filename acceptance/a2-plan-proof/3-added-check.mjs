// Criterion 3: a check added with `onus lock --add` is not run at the plan
// commit. Each fixture check writes down the app.txt it saw, in a file
// outside the repository. The added check would pass at the plan commit: a
// gate that ran it there would call an honest sprint tamper.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { check, fail, repo, tmp, want } from "./lib.mjs";

check(() => {
  const seen = join(tmp(), "seen.txt");
  const script = (name, word) => `echo "${name}: $(cat app.txt)" >> '${seen}'\ngrep -q ${word} app.txt && echo "app.txt says ${word}"\n`;
  const f = repo();
  f.plan("s1", "1-hello.sh", script("1-hello", "hello")); // plan commit: app.txt is "nothing yet"
  f.put("app.txt", "hello\n");
  f.commit("work");
  f.put("acceptance/s1/2-yet.sh", script("2-yet", "yet")); // fails at "hello", passes at "nothing yet"
  const add = f.onus("lock", "s1", "--add", "2-yet.sh");
  if (add.code !== 0) { console.error(`fixture error: onus lock --add gave exit ${add.code}: ${add.err}`); process.exit(2); }
  f.commit("add a check", "acceptance");
  f.put("app.txt", "hello yet\n");
  f.commit("more work");
  f.prove("s1");

  writeFileSync(seen, "");
  const r = f.ci("work");
  const runs = existsSync(seen) ? readFileSync(seen, "utf8").split("\n").filter(Boolean) : [];
  const at = (name, text) => runs.filter((l) => l === `${name}: ${text}`).length;
  want(r, 0, "pass", "an honest sprint with an added check that passes at the plan commit");
  if (!at("1-hello", "hello yet") || !at("2-yet", "hello yet")) fail(`both checks run at the head: saw ${JSON.stringify(runs)}`);
  if (!at("1-hello", "nothing yet")) fail(`the check of the first lock is run at the plan commit (app.txt "nothing yet"): saw ${JSON.stringify(runs)}`);
  if (at("2-yet", "nothing yet")) fail(`the added check is not run at the plan commit: saw ${JSON.stringify(runs)}`);
  return "onus ci runs the check of the first lock at the plan commit and does not run the check added with --add there: an honest sprint whose added check passes at the plan commit passes (exit 0)";
});
