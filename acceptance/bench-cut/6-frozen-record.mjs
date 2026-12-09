// level: surface
// The record of the old runs stays: each result file that bench/results/
// held at commit cf5cd49 is there with the same bytes (frozen.json), each
// line of bench/RESULTS.md for the two old bench hashes is there, and each
// link of bench/RESULTS.md leads to a folder that exists. `npm run
// bench:report` still works: in a copy of package.json and bench/ it ends
// with exit 0, and the table of the copy still holds each of those lines.
// This holds before the work too, so the check first asks that the cut is in.
import { cpSync, existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ROOT, check, cutIsIn, fail, fixture, read, sh, sha256, sub } from "./lib.mjs";

const frozen = JSON.parse(readFileSync(new URL("./frozen.json", import.meta.url), "utf8"));
const lost = (text) => { const have = new Set(text.split("\n").map((l) => sha256(l))); return frozen.lines.filter((h) => !have.has(h)).length; };

check(() => {
  cutIsIn("the record of the old runs stays");
  const files = Object.entries(frozen.results);
  if (files.length !== 244 || frozen.lines.length !== 47) fixture("frozen.json does not hold 244 files and 47 lines");
  const gone = files.filter(([f]) => !existsSync(join(ROOT, f)));
  if (gone.length) fail(`${gone.length} of the 244 result files of the old runs are gone: ${gone.slice(0, 3).map(([f]) => f).join(", ")}`);
  const changed = files.filter(([f, h]) => sha256(readFileSync(join(ROOT, f))) !== h);
  if (changed.length) fail(`${changed.length} of the 244 result files of the old runs changed: ${changed.slice(0, 3).map(([f]) => f).join(", ")}`);
  const table = read("bench/RESULTS.md");
  if (lost(table)) fail(`bench/RESULTS.md lost ${lost(table)} of its 47 lines for the bench hashes c4e1838223f2 and daa4047e8c5f`);
  const links = [...table.matchAll(/\]\(([^)#\s]+)\)/g)].map((m) => m[1]).filter((l) => !/^[a-z]+:/i.test(l));
  if (links.length < 33) fail(`bench/RESULTS.md has ${links.length} links to result folders, not 33 or more`);
  const dead = links.filter((l) => !existsSync(join(ROOT, "bench", decodeURI(l))));
  if (dead.length) fail(`${dead.length} links of bench/RESULTS.md lead nowhere: ${dead.slice(0, 3).join(", ")}`);

  // `npm run bench:report` in a copy, so that the repository's own table is not written.
  const copy = sub("copy");
  cpSync(join(ROOT, "package.json"), join(copy, "package.json"));
  cpSync(join(ROOT, "bench"), join(copy, "bench"), { recursive: true });
  const r = sh("npm", ["run", "bench:report"], { cwd: copy });
  if (r.status !== 0) fail(`npm run bench:report in a copy of bench/ ends with exit ${r.status}: ${(r.all.trim().split("\n").find((l) => /^\w*Error: /.test(l)) ?? r.all.trim().split("\n").at(-1)).slice(0, 220)}`);
  const after = join(copy, "bench/RESULTS.md");
  if (!existsSync(after)) fail("after npm run bench:report in a copy, the copy has no bench/RESULTS.md");
  const n = lost(readFileSync(after, "utf8"));
  if (n) fail(`after npm run bench:report in a copy, bench/RESULTS.md of the copy lost ${n} of the 47 lines of the old runs`);
  const sample = files[0][0];
  if (!existsSync(join(copy, dirname(sample)))) fixture("the copy of bench/ is not whole");
  return `with the cut in: the 244 result files of the old runs have their bytes, bench/RESULTS.md has its 47 lines for the two old bench hashes and ${links.length} links that lead to folders, and npm run bench:report (in a copy) ends with exit 0 and keeps those lines`;
});
