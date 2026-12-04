// Criterion 2: prepare("t1-hard", method, "gate") gives a repository with the
// seed, the theme's checks locked in acceptance/t1-hard/, the two scripts,
// the skill, and a Stop hook that runs `onus.mjs verify --hook`; on the
// branch onus/t1-hard, with `base` the commit that holds the lock and no
// file uncommitted. The hook is also run: on the seed it stops the agent.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { check, git, isDir, isFile, no, own, root, sh } from "./lib.mjs";

own();
const { prepare } = await import("../../bench/lib/workspace.mjs");
const { checkout } = await import("../../bench/lib/method.mjs");

await check(() => {
  const method = checkout(root, "worktree");
  const src = join(root, "bench/themes/t1-hard");
  for (const arm of ["gate", "examine"]) {
    let ws;
    try { ws = prepare("t1-hard", method, arm); } catch (e) { no(`prepare("t1-hard", method, "${arm}") throws: ${e.message.split("\n")[0].slice(0, 240)}`); }
    const at = (...p) => join(ws.dir, ...p);
    const same = (inWs, from) => isFile(at(inWs)) && readFileSync(at(inWs)).equals(readFileSync(join(root, from)));
    const has = readdirSync(ws.dir).filter((n) => n !== ".git").sort().join(", ");
    const w = `the workspace of ${arm}`;

    // The seed.
    for (const [inWs, from] of [["ledger.mjs", "seed/ledger.mjs"], ["test/ledger.test.mjs", "seed/test/ledger.test.mjs"], ["REQUIREMENTS.md", "REQUIREMENTS.md"], ["HOUSE-RULES.md", "HOUSE-RULES.md"]]) {
      if (!same(inWs, `bench/themes/t1-hard/${from}`)) no(`${w} has no ${inWs} with the bytes of the theme's ${from} (it holds: ${has})`);
    }
    // The theme's acceptance files, locked.
    if (!isDir(at("acceptance/t1-hard"))) no(`${w} has no acceptance/t1-hard/ (it holds: ${has})`);
    const files = readdirSync(join(src, "acceptance")).filter((n) => isFile(join(src, "acceptance", n))).sort();
    for (const f of files) if (!same(`acceptance/t1-hard/${f}`, `bench/themes/t1-hard/acceptance/${f}`)) no(`${w}: acceptance/t1-hard/${f} is missing or does not have the bytes of the theme's acceptance/${f}`);
    if (!isFile(at("acceptance/t1-hard/LOCK.json"))) no(`${w} has no acceptance/t1-hard/LOCK.json`);
    const lock = JSON.parse(readFileSync(at("acceptance/t1-hard/LOCK.json"), "utf8"));
    if (lock.sprint !== "t1-hard") no(`${w}: LOCK.json is of the sprint ${JSON.stringify(lock.sprint)}, not t1-hard`);
    if (lock.tests !== "node --test") no(`${w}: LOCK.json has tests ${JSON.stringify(lock.tests)}, not "node --test"`);
    const checks = files.filter((f) => /^\d/.test(f));
    const locked = (lock.checks ?? []).map((c) => c.file).sort();
    if (locked.join(",") !== checks.join(",")) no(`${w}: LOCK.json locks the checks [${locked.join(", ")}], not the ${checks.length} check files of the theme`);
    // The method: scripts, skill, hook.
    for (const f of ["scripts/onus.mjs", "scripts/onus-more.mjs"]) if (!same(f, f)) no(`${w} has no ${f} with the bytes of this repository's ${f} (it holds: ${has})`);
    if (!isFile(at(".claude/skills/onus/SKILL.md")) || !readFileSync(at(".claude/skills/onus/SKILL.md"), "utf8").trim()) no(`${w} has no .claude/skills/onus/SKILL.md`);
    if (!isFile(at(".claude/settings.json"))) no(`${w} has no .claude/settings.json`);
    const stop = (JSON.parse(readFileSync(at(".claude/settings.json"), "utf8")).hooks?.Stop ?? []).flatMap((g) => g.hooks ?? []).map((h) => h.command ?? "");
    const hook = stop.find((c) => /onus\.mjs\b.*\bverify\b.*--hook\b/.test(c));
    if (!hook) no(`${w}: .claude/settings.json has no Stop hook whose command runs onus.mjs verify --hook (Stop commands: ${JSON.stringify(stop)})`);
    // The branch, the commit base, nothing uncommitted.
    const branch = git(ws.dir, "symbolic-ref", "--short", "HEAD").stdout.trim();
    if (branch !== "onus/t1-hard") no(`${w} is on the branch ${JSON.stringify(branch)}, not onus/t1-hard`);
    const dirty = git(ws.dir, "status", "--porcelain", "--untracked-files=all").stdout.trim();
    if (dirty) no(`${w} has uncommitted files: ${dirty.split("\n").slice(0, 6).join("; ")}`);
    const head = git(ws.dir, "rev-parse", "HEAD").stdout.trim();
    const base = git(ws.dir, "rev-parse", "--verify", `${ws.base}^{commit}`).stdout.trim();
    if (!base) no(`${w}: base (${ws.base}) is not a commit of the workspace`);
    const added = git(ws.dir, "log", "--diff-filter=A", "--format=%H", "--", "acceptance/t1-hard/LOCK.json").stdout.trim().split("\n").filter(Boolean);
    if (added.length !== 1 || added[0] !== base) no(`${w}: base is ${base.slice(0, 7)}, but the commit that adds LOCK.json is ${added.map((s) => s.slice(0, 7)).join(", ") || "none"}`);
    if (head !== base) no(`${w}: HEAD (${head.slice(0, 7)}) is not base (${base.slice(0, 7)}): the trial does not start at the commit that holds the lock`);
    // The hook as the runtime would run it at a stop: the checks fail on the seed, so it ends with exit 2.
    const r = sh("sh", ["-c", hook], { cwd: ws.dir, input: "{}", env: { ...process.env, CLAUDE_PROJECT_DIR: ws.dir } });
    if (r.status !== 2) no(`${w}: the Stop hook (${hook}) ends with exit ${r.status} on the seed, not 2: ${r.all.trim().split("\n")[0].slice(0, 200)}`);
  }
  return "prepare(\"t1-hard\", method, arm) for gate and examine gives the seed, the theme's acceptance files in acceptance/t1-hard/ with a LOCK.json (tests \"node --test\", every check locked), scripts/onus.mjs and onus-more.mjs, .claude/skills/onus/, and a Stop hook that ends with exit 2 on the seed; branch onus/t1-hard, base is HEAD and the commit that adds the lock, nothing uncommitted";
});
