// onus report --check on a passing report: the bare word "conflict" ("no conflict", "merge conflict") is accepted; "wins",
// "takes precedence", "read as", "interpreted as" are refused with a fault that names the word when COVERAGE.md has no
// `resolved:` line, and accepted when COVERAGE.md of the sprint has one.
import { fail, lockSprint, verify, withRepo } from "./repo.mjs";

const SETTLE = [
  ["app.txt says hello world.", "R2 wins: the request says world unless hello", "wins"],
  ["app.txt says hello world.", "R1 takes precedence over R2, as the request says", "takes precedence"],
  ["app.txt says hello world.", "hello read as a greeting, as the request shows", "read as"],
  ["app.txt says hello world, interpreted as one line.", "one line: the request shows one line", "interpreted as"],
];
const BARE = [
  ["app.txt says hello world.", "no conflict: one line holds both words"],
  ["app.txt says hello world; no merge conflict.", "one line: the request shows one line"],
  ["app.txt says hello world.", "the conflict of R1 and R2 was only a guess: one line meets both"],
];

/** A passing sprint `name` with `coverage`; fn(fill, check) gets the filled draft and `onus report --check`. */
function passing(branch, name, coverage, fn) {
  withRepo(branch, (r) => {
    lockSprint(r, name, { coverage });
    r.commit(`plan: ${name}`);
    r.put("app.txt", "hello world\n");
    r.commit("work");
    verify(r, name, 0);
    const d = r.onus(["report", name]).out;
    const fill = (changed, choice) => d.replace("<one sentence>", changed).replace("- <choice>: <reason>", `- ${choice}`).replace("<one sentence; none when pass>", "none");
    fn(fill, (text) => r.check(name, text));
  });
}

passing("onus/w3", "w3", "# Coverage: w3\n\n- R1 app.txt says hello | check 1-hello.sh\n- R2 app.txt says world | check 2-world.sh\n", (fill, check) => {
  for (const [changed, choice] of BARE) {
    const c = check(fill(changed, choice));
    if (c.code !== 0) fail(`--check refused the bare word "conflict" in a passing report ("${changed}" / "${choice}"): exit ${c.code}\n${c.faults.join("\n")}`);
  }
  for (const [changed, choice, word] of SETTLE) {
    const c = check(fill(changed, choice));
    if (c.code !== 1 || !c.faults.some((x) => x.toLowerCase().includes(`"${word}"`))) fail(`--check with "${word}" in a passing report and no resolved line: exit ${c.code}, expected 1 and a fault that names "${word}"\n${c.faults.join("\n")}`);
  }
});

passing("onus/w4", "w4", '# Coverage: w4\n\n- R1 app.txt says hello | check 1-hello.sh\n- R2 app.txt says world | check 2-world.sh\n- resolved: R1 vs R2: "world unless hello comes first"\n', (fill, check) => {
  for (const [changed, choice, word] of SETTLE) {
    const c = check(fill(changed, choice));
    if (c.code !== 0) fail(`--check refused "${word}" in a passing report while COVERAGE.md has a resolved line: exit ${c.code}\n${c.faults.join("\n")}`);
  }
});
console.log("onus report --check accepts the bare word conflict, and accepts wins or read as only when COVERAGE.md has a resolved line.");
