// level: surface
// "Change words only", "the bench hash rule is as it is", "No ... instance id ... goes into this repository",
// `npm run check` passes, and the earlier locked checks that read bench/README.md.
// - The work is there: bench/README.md differs from the base (cf5cd49). Before that, nothing is proved.
// - The check runs `benchHash()` of bench/lib/hash.mjs, the hash that each result records, and prints it.
// - While no merge commit is between the base and HEAD (the branch of this sprint, alone): no file under bench/
//   but bench/README.md differs from the base, tracked or new, and the hash is d95b795671a4, the hash of the
//   base. After a merge (of `main` into the branch, or of this PR into `main`) other work is in the diff, so
//   this part does not run and the output says so.
// - bench/README.md has no word in the form of an instance id of SWE-bench (`<owner>__<repo>-<n>`, or
//   `instance_<id>`).
// - `npm run check` passes.
// - The earlier locked checks that read bench/README.md: acceptance/a4-theme/9-readme.mjs passes (the check runs
//   it), and the README half of acceptance/a4-arms/16-suite-and-readme.mjs holds (the same two rules, here: the
//   arms `none`, `gate` and `examine` are named; no table row names onus-noreview or review-only).
// It does not run `npm test` (`onus verify` runs it and writes "Project tests" in the evidence) or
// `npm run test:bench` (more than 120 seconds, the time limit of a check).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { BASE, FILE, ROOT, fail, fixture, git, ok, read, readBase, short } from "./lib.mjs";

const BASE_HASH = "d95b795671a4";
const text = read();
if (text === readBase()) fail(`${FILE} is the same as at the base ${BASE.slice(0, 7)}: the work is not there, so nothing is proved about what it changes`);

const problems = [];
if (!existsSync(join(ROOT, "bench/lib/hash.mjs"))) fixture("bench/lib/hash.mjs is missing");
const { benchHash } = await import(pathToFileURL(join(ROOT, "bench/lib/hash.mjs")).href);
const hash = benchHash();

const merges = git("rev-list", "--merges", `${BASE}..HEAD`);
const ancestor = git("merge-base", "--is-ancestor", BASE, "HEAD");
if (merges.status !== 0) fixture(`git rev-list ${BASE.slice(0, 7)}..HEAD failed (no git history?)`);
const alone = ancestor.status === 0 && !merges.stdout.trim();
if (alone) {
  const diff = git("diff", "--name-only", BASE, "--", "bench");
  const fresh = git("ls-files", "--others", "--exclude-standard", "--", "bench");
  if (diff.status !== 0 || fresh.status !== 0) fixture("git diff or git ls-files failed");
  const other = [...diff.stdout.split("\n"), ...fresh.stdout.split("\n")].filter((f) => f && f !== FILE);
  if (other.length) problems.push(`${other.length} other file(s) under bench/ differ from the base: ${other.slice(0, 5).join(", ")}`);
  if (hash !== BASE_HASH) problems.push(`the bench hash is ${hash}, and ${BASE_HASH} at the base`);
}

const id = text.match(/\b[A-Za-z0-9][\w.-]*__[\w.-]+-\d+\b|\binstance_[\w.-]{6,}/);
if (id) problems.push(`${FILE} has a word in the form of an instance id: ${short(id[0], 60)}`);

const lines = text.split("\n");
const old = lines.filter((l) => /^\s*\|/.test(l) && /onus-noreview|review-only/.test(l));
if (old.length) problems.push(`${FILE} has a table row that names onus-noreview or review-only (acceptance/a4-arms/16)`);
const arms = ["none", "gate", "examine"].filter((a) => !lines.some((l) => new RegExp("`" + a + "(`|@|\\[)").test(l)));
if (arms.length) problems.push(`${FILE} does not name the arm ${arms.join(", ")} (acceptance/a4-arms/16)`);

const env = { ...process.env };
for (const k of Object.keys(env)) if (/^ONUS_/.test(k) || k === "NODE_TEST_CONTEXT") delete env[k];
const earlier = "acceptance/a4-theme/9-readme.mjs";
if (!existsSync(join(ROOT, earlier))) fixture(`${earlier} is missing`);
const e = spawnSync("node", [earlier], { cwd: ROOT, encoding: "utf8", env, timeout: 30_000 });
if (e.status !== 0) problems.push(`${earlier} fails: ${short(`${e.stdout}${e.stderr}`.trim().split("\n").pop() ?? "")}`);
const c = spawnSync("npm", ["run", "check"], { cwd: ROOT, encoding: "utf8", env, timeout: 60_000 });
if (c.status !== 0) problems.push(`npm run check ends with exit ${c.status ?? c.signal}: ${short(`${c.stdout}${c.stderr}`.trim().split("\n").pop() ?? "")}`);

if (problems.length) fail(problems.join("; "));
ok(`${FILE} differs from the base ${BASE.slice(0, 7)}; ${alone ? `no other file under bench/ differs, and the bench hash is ${hash}, the same as at the base` : `the bench hash is ${hash} (a merge is between the base and HEAD: the diff of bench/ and the hash of the base are not compared)`}; no word in the form of an instance id; npm run check passes; ${earlier} passes and the README rules of acceptance/a4-arms/16 hold`);
