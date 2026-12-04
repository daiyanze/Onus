// Criterion: `onus verify --hook` reached through a symbolic link (a linked
// scripts/ or plugin root) still runs the checks and stops the agent: exit 2
// with the reason while a locked check fails, as through the real path.
// The fixture: a temporary git repository on the branch onus/s1 with the
// sprint s1 locked and committed; its one check fails.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, broken, check, fail, linkTo, realTemp, sh, shown } from "./lib.mjs";

check(() => {
  const repo = realTemp("onus-b249-repo-");
  const git = (...args) => {
    const r = sh("git", args, { cwd: repo });
    if (r.code !== 0) broken(`git ${args.join(" ")}: ${r.err}`);
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "check@example.invalid");
  git("config", "user.name", "check");
  git("config", "commit.gpgsign", "false");
  writeFileSync(join(repo, "app.txt"), "old\n");
  git("add", "-A");
  git("commit", "-q", "-m", "initial");
  git("checkout", "-q", "-b", "onus/s1");
  mkdirSync(join(repo, "acceptance", "s1"), { recursive: true });
  writeFileSync(join(repo, "acceptance", "s1", "REQUEST.md"), "app.txt says new\n");
  writeFileSync(join(repo, "acceptance", "s1", "1-app.sh"), 'if [ "$(cat app.txt)" = new ]; then echo "ok: app.txt says new"; else echo "FAIL: app.txt says $(cat app.txt)"; exit 1; fi\n');
  const real = join(ROOT, "scripts", "onus.mjs");
  const l = sh("node", [real, "lock", "s1", "--no-tests"], { cwd: repo });
  if (l.code !== 0) broken(`onus lock s1 --no-tests through the real path: ${shown(l)}`);
  git("add", "acceptance");
  git("commit", "-q", "-m", "plan: s1");

  const direct = sh("node", [real, "verify", "--hook"], { cwd: repo });
  if (direct.code !== 2) broken(`onus verify --hook through the real path: wanted exit 2 (the check fails), got ${shown(direct)}`);
  const linked = sh("node", [join(linkTo(join(ROOT, "scripts")), "onus.mjs"), "verify", "--hook"], { cwd: repo });
  if (linked.code !== 2 || !linked.err.trim())
    fail(`onus verify --hook through a link to scripts/, with a locked check that fails: ${shown(linked)}; wanted exit 2 with the reason, as through the real path`);
  return `onus verify --hook through a link to scripts/ exits 2 with the reason while the locked check fails (same as the real path), so the Stop hook keeps the agent working`;
});
