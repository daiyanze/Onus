// level: surface
// The earlier locked checks that use the bench: each one passes, or
// acceptance/RETIRED.md lists it with its reason. A check that this sprint
// adds to acceptance/RETIRED.md does fail now (a check that passes is not
// retired), and each new line names a check file that exists. The check runs
// the numbered checks of the sprints a4-arms, a4-theme, a5-cut, b249-symlink,
// g3-records, a3-tokens and w1-tokens, but for four that take about 2
// minutes each. This holds before the work too, so the check first asks that
// the cut is in.
import { spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, cutIsIn, fail, fixture, read } from "./lib.mjs";

const SPRINTS = ["a4-arms", "a4-theme", "a5-cut", "b249-symlink", "g3-records", "a3-tokens", "w1-tokens"];
// These run `npm run test:bench` or `npm test` in copies: about 2 minutes each, more than a check has.
const SLOW = ["acceptance/a4-arms/16-suite-and-readme.mjs", "acceptance/a4-theme/8-bench-test-suite.mjs", "acceptance/b249-symlink/3-bench-linked-tmpdir.mjs", "acceptance/b249-symlink/4-test-catches-link.mjs"];
const before = new Set(JSON.parse(readFileSync(new URL("./frozen.json", import.meta.url), "utf8")).retired);

const runOne = (file) => new Promise((resolve) => {
  const [cmd, args] = file.endsWith(".sh") ? ["sh", [file]] : file.endsWith(".py") ? ["python3", [file]] : [process.execPath, [file]];
  const child = spawn(cmd, args, { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, ONUS_ROOT: ROOT } });
  let out = "";
  child.stdout.on("data", (d) => { out += d; });
  child.stderr.on("data", (d) => { out += d; });
  const timer = setTimeout(() => child.kill("SIGKILL"), 60_000);
  child.on("close", (code) => { clearTimeout(timer); resolve({ file, code, last: out.trim().split("\n").at(-1)?.slice(0, 160) ?? "" }); });
  child.on("error", () => { clearTimeout(timer); resolve({ file, code: "error", last: `${cmd} did not start` }); });
});

await check(async () => {
  cutIsIn("the earlier locked checks pass or are retired with a reason");
  const lines = read("acceptance/RETIRED.md").split("\n").map((l) => l.match(/^- (acceptance\/[^:\s]+):\s*(.*)$/)).filter(Boolean);
  const retired = new Map(lines.map((m) => [m[1], m[2]]));
  const lostLines = [...before].filter((f) => !retired.has(f));
  if (lostLines.length) fail(`acceptance/RETIRED.md lost ${lostLines.length} lines that it had: ${lostLines.slice(0, 3).join(", ")}`);
  const added = [...retired.keys()].filter((f) => !before.has(f));
  for (const f of added) {
    if (!existsSync(join(ROOT, f))) fail(`acceptance/RETIRED.md lists ${f}, which is not a file`);
    if (f.startsWith("acceptance/bench-cut/")) fail(`acceptance/RETIRED.md lists a check of this sprint: ${f}`);
    if (retired.get(f).trim().length < 40) fail(`acceptance/RETIRED.md lists ${f} with no reason (${retired.get(f).trim().length} characters after the name)`);
  }
  const all = SPRINTS.flatMap((s) => {
    const dir = join(ROOT, "acceptance", s);
    if (!existsSync(dir)) fixture(`acceptance/${s}/ is missing`);
    return readdirSync(dir).filter((n) => /^\d.*\.(mjs|sh|py)$/.test(n)).map((n) => `acceptance/${s}/${n}`);
  }).sort();
  // Run: each check that is not retired (it must pass), and each check that this sprint retired (it must fail).
  const toRun = all.filter((f) => !SLOW.includes(f) && (!retired.has(f) || added.includes(f)));
  const results = [];
  const queue = [...toRun];
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) results.push(await runOne(queue.shift())); }));
  const broken = results.filter((r) => r.code !== 0 && !retired.has(r.file)).sort((a, b) => a.file.localeCompare(b.file));
  if (broken.length) fail(`${broken.length} earlier locked checks fail and acceptance/RETIRED.md does not list them: ${broken.slice(0, 4).map((r) => `${r.file} (exit ${r.code}: ${r.last.slice(0, 90)})`).join("; ")}`);
  const early = results.filter((r) => r.code === 0 && added.includes(r.file));
  if (early.length) fail(`acceptance/RETIRED.md lists ${early.length} checks that still pass: ${early.map((r) => r.file).join(", ")}`);
  const slowLeft = SLOW.filter((f) => !retired.has(f));
  return `with the cut in: ${results.filter((r) => r.code === 0).length} earlier locked checks of ${SPRINTS.join(", ")} pass; acceptance/RETIRED.md has ${added.length} new lines, each for a check file with a reason${added.length ? ` (${results.filter((r) => added.includes(r.file)).length} of them run here, and they fail)` : ""}; not run here: ${slowLeft.length ? slowLeft.map((f) => f.replace("acceptance/", "")).join(", ") : "none"}`;
});
