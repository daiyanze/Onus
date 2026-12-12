// onus verify and onus ci add the line "late (hint): <short sha> was written before the plan commit" for each work commit
// after the plan commit with an earlier author date (a cherry-pick), and for no other commit; the result and exit code stay.
import { fail, lockSprint, withRepo } from "./repo.mjs";

const LATE = /^- late \(hint\): ([0-9a-f]{7,40}) was written before the plan commit$/gm;
const at = (author, committer = author) => ({ GIT_AUTHOR_DATE: author, GIT_COMMITTER_DATE: committer });
const commitAt = (r, message, env) => { r.git(["add", "-A"]); r.git(["commit", "-q", "--allow-empty", "-m", message], env); return r.git(["rev-parse", "HEAD"]); };
const lates = (out) => [...out.matchAll(LATE)].map((m) => m[1]);
const expectLate = (where, out, shas) => {
  const got = lates(out);
  if (got.length !== shas.length || new Set(got).size !== got.length || !shas.every((s) => got.some((g) => s.startsWith(g)))) fail(`${where}: late lines ${JSON.stringify(got)}, expected ${JSON.stringify(shas.map((s) => s.slice(0, 7)))}\n${out}`);
};

withRepo("onus/m2-late", (r) => {
  // main moves on, with a commit dated before the plan commit; the branch merges it later.
  r.git(["checkout", "-q", "main"]);
  r.put("other.txt", "from main\n");
  commitAt(r, "main: other", at("2026-03-01T08:00:00Z"));
  r.git(["checkout", "-q", "onus/m2-late"]);
  lockSprint(r, "m2-late");
  commitAt(r, "plan: m2-late", at("2026-03-10T12:00:00Z"));
  r.put("app.txt", "hello\n");
  const early = commitAt(r, "work written before, cherry-picked", at("2026-03-09T09:30:00Z", "2026-03-10T13:00:00Z"));
  r.put("notes.txt", "later\n");
  commitAt(r, "work after the plan", at("2026-03-10T14:00:00Z"));
  r.put("more.txt", "an hour before\n");
  const early2 = commitAt(r, "a second cherry-pick", at("2026-03-10T11:00:00Z", "2026-03-10T15:00:00Z"));
  r.git(["merge", "-q", "--no-ff", "-m", "merge main", "main"], at("2026-03-10T16:00:00Z"));

  const v = r.onus(["verify", "m2-late"]);
  if (v.code !== 0 || !/^## onus verify m2-late: pass$/m.test(v.out)) fail(`verify is not pass with exit 0 (exit ${v.code})\n${v.out}${v.err}`);
  expectLate("verify", v.out, [early, early2]);
  const c = r.onus(["ci", "--base", "main"]);
  if (c.code !== 0 || !/^## onus ci: pass$/m.test(c.out)) fail(`ci is not pass with exit 0 (exit ${c.code})\n${c.out}${c.err}`);
  expectLate("ci", c.out, [early, early2]);
});

withRepo("onus/m3-fail", (r) => {
  // dates near now: the plan commit stays under the default minutes cap (120), so the result is fail, not capped.
  const ago = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString();
  lockSprint(r, "m3-fail");
  commitAt(r, "plan: m3-fail", at(ago(10)));
  r.put("app.txt", "not yet\n");
  const early = commitAt(r, "work from before", at(ago(24 * 60), ago(5)));
  const v = r.onus(["verify", "m3-fail"]);
  if (v.code !== 1 || !/^## onus verify m3-fail: fail$/m.test(v.out)) fail(`a failing sprint with a late commit is not fail with exit 1 (exit ${v.code})\n${v.out}`);
  expectLate("verify of a failing sprint", v.out, [early]);
});

withRepo("onus/m4-none", (r) => {
  lockSprint(r, "m4-none");
  commitAt(r, "plan: m4-none", at("2026-07-01T12:00:00Z"));
  r.put("app.txt", "hello\n");
  commitAt(r, "work", at("2026-07-01T12:30:00Z"));
  const v = r.onus(["verify", "m4-none"]);
  if (v.code !== 0) fail(`verify is not exit 0 (exit ${v.code})\n${v.out}`);
  expectLate("work after the plan commit only", v.out, []);
  if (/late/i.test(v.out)) fail(`a report with no early commit says late:\n${v.out}`);
});

console.log("verify and ci add one late (hint) line for each work commit written before the plan commit, and keep the result and exit code.");
