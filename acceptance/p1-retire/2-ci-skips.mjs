// Criterion: the CI step "Each locked check of each sprint still passes" skips
// each check on acceptance/RETIRED.md and prints one line for each check it
// skips; it still fails on any other check that fails.
// Proof: run the step's own shell script (read from check.yml) in a scratch
// repository of fake checks, with the real RETIRED.md and with test lists.
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { parse } from "yaml";
import { RETIRED, ROOT, STEP, TARGET, fail, fixture, ok } from "./lib.mjs";

const wf = parse(readFileSync(join(ROOT, ".github/workflows/check.yml"), "utf8"));
const step = Object.values(wf.jobs ?? {}).flatMap((j) => j.steps ?? []).find((s) => s.name === STEP);
if (!step?.run) fixture(`check.yml has no step "${STEP}" with a run script`);

const PASS = `import { writeFileSync } from "node:fs"; writeFileSync("ran-" + process.argv[1].split("/").slice(-2).join("_"), ""); console.log("ok");\n`;
const BROKEN = `console.error("not met: broken on purpose"); process.exit(1);\n`;

/** Run the step in a new scratch repo. files: { relPath: text }. Returns { status, out, ran }. */
function run(files) {
  const dir = mkdtempSync(join(tmpdir(), "p1-retire-"));
  try {
    for (const [rel, text] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, rel)), { recursive: true });
      if (text === "@real-retired") copyFileSync(join(ROOT, RETIRED), join(dir, rel));
      else writeFileSync(join(dir, rel), text);
    }
    writeFileSync(join(dir, "step.sh"), step.run);
    execFileSync("git", ["init", "-q"], { cwd: dir });
    // The step sets git config --global: keep it in the scratch folder.
    const env = { ...process.env, HOME: dir, GIT_CONFIG_GLOBAL: join(dir, ".gitconfig"), GIT_CONFIG_NOSYSTEM: "1" };
    const r = spawnSync("bash", ["--noprofile", "--norc", "-eo", "pipefail", "step.sh"], { cwd: dir, env, encoding: "utf8", timeout: 60_000 });
    const seen = new Set(readdirSync(dir).filter((f) => f.startsWith("ran-")));
    const ran = (f) => seen.has(`ran-${f.split("/").slice(-2).join("_")}`);
    return { status: r.status, out: `${r.stdout}${r.stderr}`, ran };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const linesWith = (out, path) => out.split("\n").filter((l) => l.includes(path));
const show = (out) => JSON.stringify(out.trim().split("\n").slice(-4).join(" | "));

if (!existsSync(join(ROOT, RETIRED))) fail(`${RETIRED} is missing, so the step has no list to skip`);

// A: the real RETIRED.md; a failing check at the retired path is skipped, others run.
const a = run({
  "acceptance/RETIRED.md": "@real-retired",
  [TARGET]: BROKEN,
  "acceptance/plan-r8/2-fine.mjs": PASS,
  "acceptance/zz/1-fine.mjs": PASS,
});
if (a.status !== 0) fail(`with the real ${RETIRED} and a failing ${TARGET}, the step exits ${a.status}: ${show(a.out)}`);
if (linesWith(a.out, TARGET).length !== 1) fail(`the step prints ${linesWith(a.out, TARGET).length} lines that name the skipped ${TARGET}; 1 expected: ${show(a.out)}`);
if (!a.ran("acceptance/plan-r8/2-fine.mjs") || !a.ran("acceptance/zz/1-fine.mjs")) fail("the step did not run the checks that are not retired");

// B: two retired checks: one line for each, none for the checks it runs.
const r1 = "acceptance/s1/2-broken.mjs", r2 = "acceptance/s2/1-broken.mjs";
const b = run({
  "acceptance/RETIRED.md": `# Retired checks\n\n- ${r1}: broken on purpose\n- ${r2}: also broken on purpose\n`,
  [r1]: BROKEN, [r2]: BROKEN,
  "acceptance/s1/1-fine.mjs": PASS,
});
if (b.status !== 0) fail(`with two retired failing checks, the step exits ${b.status}: ${show(b.out)}`);
for (const p of [r1, r2]) if (linesWith(b.out, p).length !== 1) fail(`the step prints ${linesWith(b.out, p).length} lines that name the skipped ${p}; 1 expected: ${show(b.out)}`);
if (linesWith(b.out, "acceptance/s1/1-fine.mjs").length) fail(`the step prints a skip line for a check that is not retired: ${show(b.out)}`);
if (!b.ran("acceptance/s1/1-fine.mjs")) fail("the step did not run the check that is not retired");

// C: a failing check that is not on the list still fails the step and is named.
const c = run({
  "acceptance/RETIRED.md": `- ${r1}: broken on purpose\n`,
  [r1]: BROKEN, [r2]: BROKEN,
});
if (c.status === 0) fail(`the step passes although ${r2} fails and is not retired: ${show(c.out)}`);
if (!linesWith(c.out, r2).length) fail(`the step fails but does not name the failing ${r2}: ${show(c.out)}`);

ok(`the CI step skips each retired check with one line each (${TARGET} with the real list; two with a test list), runs the others, and still fails on ${r2}, which is not retired`);
