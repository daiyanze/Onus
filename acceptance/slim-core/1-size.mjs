// level: structure
// The repository is at least 3,700 lines smaller: the tracked files (without this sprint's own folder and evidence) have 13,164 lines or fewer; before the work they had 16,864.
import { join } from "node:path";
import { existsSync, readFileSync, statSync } from "node:fs";
import { ROOT, fail, fixtureError, sh } from "./lib.mjs";
const ls = sh(ROOT, "git", "ls-files", "-z");
if (ls.exit !== 0) fixtureError(`git ls-files: ${ls.all}`);
const files = ls.out.split("\0").filter((f) => f && !f.startsWith("acceptance/slim-core/") && !/^evidence\/slim-core(\.md|\/)/.test(f));
let count = 0;
for (const f of files) {
  const p = join(ROOT, f);
  if (!existsSync(p) || !statSync(p).isFile()) continue;
  const text = readFileSync(p, "latin1");
  count += (text.match(/\n/g) ?? []).length; // as `wc -l` counts
}
if (count > 13164) fail(`the tracked files have ${count} lines (${files.length} files), more than 13,164`);
console.log(`The tracked files have ${count} lines in ${files.length} files (16,864 before; at most 13,164).`);
