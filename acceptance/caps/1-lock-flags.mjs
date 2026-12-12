// onus lock takes --max-runs, --max-minutes and --max-tokens and writes them in LOCK.json as caps { runs, minutes, tokens };
// a flag that is not given gets its default (runs 10, minutes 120, tokens null); a value that is not a positive integer is refused
// with a message that names the flag, and no LOCK.json is written. A change to the caps after the plan commit is tamper.
import { fail, lockSprint, withRepo } from "./repo.mjs";

const capsOf = (r, name) => JSON.parse(r.get(`acceptance/${name}/LOCK.json`)).caps;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

withRepo("main", (r) => {
  for (const [name, flags, want] of [
    ["c1", ["--max-runs", "3", "--max-minutes", "45", "--max-tokens", "250000"], { runs: 3, minutes: 45, tokens: 250000 }],
    ["c2", ["--max-runs", "7"], { runs: 7, minutes: 120, tokens: null }],
    ["c3", ["--max-minutes", "33", "--max-tokens", "91"], { runs: 10, minutes: 33, tokens: 91 }],
    ["c4", [], { runs: 10, minutes: 120, tokens: null }],
  ]) {
    lockSprint(r, name, flags);
    const got = capsOf(r, name);
    if (!same(got, want)) fail(`lock ${flags.join(" ") || "(no cap flag)"}: caps ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
  }
  for (const [flag, value] of [["--max-runs", "0"], ["--max-runs", "-2"], ["--max-minutes", "1.5"], ["--max-minutes", "abc"], ["--max-tokens", "0"], ["--max-tokens", "12k"], ["--max-runs", ""], ["--max-tokens", " 5"]]) {
    r.put("acceptance/bad/REQUEST.md", "say hello\n");
    r.put("acceptance/bad/1-hello.sh", 'grep -q hello app.txt && echo "app.txt says hello"\n');
    const l = r.onus(["lock", "bad", "--no-tests", flag, value]);
    if (l.code === 0) fail(`lock with ${flag} "${value}" is not refused`);
    if (!l.err.includes(flag)) fail(`the refusal of ${flag} "${value}" does not name the flag: ${l.err}`);
    if (r.get("acceptance/bad/LOCK.json") !== null) fail(`lock with ${flag} "${value}" wrote a LOCK.json`);
  }
  const missing = r.onus(["lock", "bad", "--no-tests", "--max-runs"]);
  if (missing.code === 0 || !missing.err.includes("--max-runs") || r.get("acceptance/bad/LOCK.json") !== null) fail(`lock with --max-runs and no value: exit ${missing.code}, ${missing.err}`);
});

withRepo("onus/c5", (r) => {
  lockSprint(r, "c5", ["--max-runs", "2"]);
  r.commit("plan: c5");
  const path = "acceptance/c5/LOCK.json", l = JSON.parse(r.get(path));
  l.caps.runs = 50;
  r.put(path, `${JSON.stringify(l, null, 2)}\n`);
  const v = r.onus(["verify", "c5"]);
  if (!/^- tamper: the lock changed after the plan commit$/m.test(v.out)) fail(`a cap raised after the plan commit is not tamper (exit ${v.code}):\n${v.out}${v.err}`);
});

console.log("onus lock writes --max-runs, --max-minutes and --max-tokens as caps (defaults 10, 120, none), refuses a value that is not a positive integer, and a raised cap is tamper.");
