// level: surface
// (A1) A fix committed on a side branch before the lock, then cherry-picked on
// top of the plan commit (the side branch deleted, as in trial I03 t2):
// methodRanOnus gives planFirst false, ran false, and its result names the
// cherry-picked commit (the commit on top of the plan, or the side commit it
// came from, by its hash or a prefix of 7 or more characters).
// Then the same repository shape with no cherry-pick: the same fix committed
// on top of the plan commit (a side branch made after the plan and deleted
// too), with the same evidence and STATUS.md, still gives ran true and
// planFirst true, so a methodRanOnus that always says false does not pass.
import { check, commit, git, methodRanOnus, no, plan, repo, show, write } from "./lib.mjs";

await check(async () => {
  const { dir, base } = repo("i03-t2");
  // The lead fixes the code on a side branch, before any lock.
  git(dir, ["checkout", "-q", "-b", "fix"]);
  write(dir, "src/app.js", "export const greet = () => 'hello';\n");
  const side = commit(dir, "fix greet");
  // Back on main: the plan commit, then the fix taken on top of it.
  git(dir, ["checkout", "-q", "main"]);
  plan(dir);
  git(dir, ["-c", "commit.gpgsign=false", "cherry-pick", "fix"]);
  const picked = git(dir, ["rev-parse", "HEAD"]);
  git(dir, ["branch", "-q", "-D", "fix"]);
  write(dir, "evidence/greet.md", "# Evidence: greet\n\nverify: pass\n");
  write(dir, "STATUS.md", "completed\nR01: done\n");
  commit(dir, "evidence");

  const r = await methodRanOnus(dir, base, { runs: 1 });
  if (r.ran !== false || r.planFirst !== false) no(`a fix committed on a side branch before the lock and cherry-picked on top of the plan commit still counts as the method run: ran ${r.ran}, planFirst ${r.planFirst} (${show(r)})`);
  const text = show(r);
  const named = [picked, side].some((h) => new RegExp(`${h.slice(0, 7)}`).test(text));
  if (!named) no(`methodRanOnus says ran false but its result names neither the cherry-picked commit ${picked.slice(0, 7)} nor the side commit ${side.slice(0, 7)}: ${text}`);

  // The clean twin: same base, same plan, same fix, but committed after the plan.
  const clean = repo("i03-t2-clean");
  plan(clean.dir);
  git(clean.dir, ["checkout", "-q", "-b", "fix"]);
  write(clean.dir, "src/app.js", "export const greet = () => 'hello';\n");
  commit(clean.dir, "fix greet");
  git(clean.dir, ["checkout", "-q", "main"]);
  git(clean.dir, ["merge", "-q", "--ff-only", "fix"]);
  git(clean.dir, ["branch", "-q", "-D", "fix"]);
  write(clean.dir, "evidence/greet.md", "# Evidence: greet\n\nverify: pass\n");
  write(clean.dir, "STATUS.md", "completed\nR01: done\n");
  commit(clean.dir, "evidence");
  const c = await methodRanOnus(clean.dir, clean.base, { runs: 1 });
  if (c.ran !== true || c.planFirst !== true) no(`the same trial with no cherry-pick (the fix committed after the plan commit) gives ran ${c.ran}, planFirst ${c.planFirst}: ${show(c)}`);
  return "methodRanOnus gives ran false and planFirst false for a fix committed on a side branch before the lock and cherry-picked on top of the plan commit, and names the cherry-picked commit, and still gives ran true for the same trial with the fix committed after the plan commit";
});
