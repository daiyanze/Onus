// Helpers of the checks of replace-passing: a fixture repository with a locked sprint s1 whose 2 checks pass at the work.
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
export const ROOT = process.cwd();
export const fail = (m) => { console.log(`not met: ${m}`); process.exit(1); };
export const fixtureError = (m) => { console.log(`fixture error: ${m}`); process.exit(2); };
export const read = (f) => (existsSync(join(ROOT, f)) ? readFileSync(join(ROOT, f), "utf8") : null);
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_") && !k.startsWith("ONUS_")));
/** A check file: it passes when app.txt holds `needs`. */
export const body = (level, needs) => `// level: ${level}\nimport { readFileSync } from "node:fs";\nif (!readFileSync("app.txt", "utf8").includes(${JSON.stringify(needs)})) { console.log("app.txt lacks ${needs}"); process.exit(1); }\nconsole.log("app.txt says ${needs}");\n`;
export function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "replace-passing-"));
  const sh = (cmd, ...a) => { const r = spawnSync(cmd, a, { cwd: dir, encoding: "utf8", env: ENV }); return { exit: r.status, all: `${r.stdout}${r.stderr}` }; };
  const git = (...a) => { const r = sh("git", ...a); if (r.exit !== 0) fixtureError(`git ${a.join(" ")}: ${r.all}`); };
  const put = (file, text) => { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), text); };
  const commit = (m) => { git("add", "-A"); git("commit", "-q", "-m", m); };
  const onus = (...a) => sh("node", join(ROOT, "scripts/onus.mjs"), ...a);
  git("init", "-q", "-b", "main"); git("config", "user.email", "t@example.com"); git("config", "user.name", "t"); git("config", "commit.gpgsign", "false");
  put("app.txt", "nothing\n"); commit("base");
  git("checkout", "-q", "-b", "work");
  put("acceptance/s1/REQUEST.md", "Sprint s1.\n");
  put("acceptance/s1/1-pages.mjs", body("surface", "pages 25"));
  put("acceptance/s1/2-hello.mjs", body("surface", "hello"));
  if (onus("lock", "s1", "--no-tests").exit !== 0) fixtureError("onus lock s1");
  commit("plan: s1");
  put("app.txt", "hello\npages 25\ngreeting\n"); commit("work");
  const v = onus("verify", "s1");
  if (v.exit !== 0) fixtureError(`onus verify s1 before the void: ${v.all}`);
  commit("evidence");
  return { dir, put, commit, onus, lockText: () => readFileSync(join(dir, "acceptance/s1/LOCK.json"), "utf8"), evidence: () => readFileSync(join(dir, "evidence/s1.md"), "utf8"), clean: () => rmSync(dir, { recursive: true, force: true }) };
}
