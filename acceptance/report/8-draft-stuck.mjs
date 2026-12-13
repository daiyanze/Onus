// onus report <sprint>, for capped and blocked: the heading and the facts, then Stuck at, Missing, Tried and "Needs you: <one question or
// decision>". Stuck at, Missing and Tried come from BLOCKED.md (criterion, missing, tried) when it has them, else they are slots <...>.
// onus report writes no BLOCKED.md and does not grow the run log.
import { draft, fail, lockSprint, verify, withRepo } from "./repo.mjs";
// Replaces 2-draft-stuck.mjs: the facts say "1 run", not "1 runs" (sprint trial-fixes).

const NEEDS = "Needs you: <one question or decision>";

withRepo("onus/c1", (r) => {
  lockSprint(r, "c1", { flags: ["--max-runs", "2"] });
  r.commit("plan: c1");
  r.put("app.txt", "hello 1\n");
  verify(r, "c1", 1);
  r.put("app.txt", "hello 2\n");
  const out = r.onus(["report", "c1"]), rows = out.out.split("\n");
  const shape = [/^## c1: capped$/, /^1\/2 checks · 2 runs · 0 min$/, /^$/, /^Stuck at: <[^<>]+>$/, /^Missing: <[^<>]+>$/, /^Tried:$/, /^- <[^<>]+>$/, /^Needs you: <one question or decision>$/, /^$/];
  if (out.code !== 0 || rows.length !== shape.length || !shape.every((re, i) => re.test(rows[i]))) fail(`onus report c1 (capped, no BLOCKED.md) is not the stuck draft with slots:\n${out.out}${out.err}`);
  if (r.get("acceptance/c1/BLOCKED.md") !== null) fail("onus report wrote BLOCKED.md");
  if (r.log().length !== 1) fail(`onus report changed the run log: ${r.log().length} lines`);
  verify(r, "c1", 3);
  draft(r, "c1", ["## c1: capped", "1/2 checks · 2 runs · 0 min", "", "Stuck at: the cap runs", "Missing: 2-world.sh", "Tried:", "- 2 runs, 0 minutes", NEEDS]);
});

withRepo("onus/b1", (r) => {
  lockSprint(r, "b1");
  r.commit("plan: b1");
  r.put("app.txt", "world\n");
  r.put("acceptance/b1/BLOCKED.md", "# Blocked\n\ncriterion: 1-hello.sh, the greeting\nmissing: the text of the greeting from the owner\ntried: hi; hey\n");
  draft(r, "b1", ["## b1: blocked", "1/2 checks · 1 run · 0 min", "", "Stuck at: 1-hello.sh, the greeting", "Missing: the text of the greeting from the owner", "Tried:", "- hi; hey", NEEDS]);
  if (r.log().length !== 0) fail(`onus report changed the run log: ${r.log().length} lines`);
});

console.log("onus report prints the stuck sections for capped and blocked, from BLOCKED.md when it has them, else as slots.");
