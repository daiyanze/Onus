// Criterion 17: bench/legacy/ and bench/review/ are as they were when this
// request was written: the same tracked files with the same bytes. That
// holds before the work too, so the check first asks that the work is in
// (bench/criteria/decisive-v2.json is there); until then it fails.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { check, fixture, git, no, root } from "./lib.mjs";

// sha256 over each tracked path of the two folders and its bytes, at commit 804d7c9.
const WAS = { "bench/legacy": "eacac05efbccc7262a3c02affeebde42672558fe8a0896070a311b0add792853", "bench/review": "d5835fbb21fe6239ee052b740cc177a7e656b79ed088fe4b6ff81f1b8e51dae8" };

await check(() => {
  if (!existsSync(join(root, "bench/criteria/decisive-v2.json"))) no("the work of this request is not in (bench/criteria/decisive-v2.json is missing), so nothing shows yet that bench/legacy/ and bench/review/ stay through it");
  const counts = [];
  for (const [dir, was] of Object.entries(WAS)) {
    const ls = git(root, "ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", dir);
    if (ls.status !== 0) fixture(`git ls-files ${dir}: ${ls.stderr}`);
    const files = ls.stdout.split("\0").filter(Boolean).sort();
    const h = createHash("sha256");
    const gone = [];
    for (const f of files) {
      if (!existsSync(join(root, f))) { gone.push(f); continue; }
      h.update(f); h.update("\0"); h.update(readFileSync(join(root, f))); h.update("\0");
    }
    if (gone.length) no(`${dir}/ lost ${gone.length} files: ${gone.slice(0, 4).join(", ")}`);
    const now = h.digest("hex");
    if (now !== was) {
      const diff = git(root, "status", "--porcelain", "--", dir).stdout.trim().split("\n").filter(Boolean);
      no(`${dir}/ is not as it was (${files.length} files, hash ${now.slice(0, 12)}, was ${was.slice(0, 12)})${diff.length ? `: ${diff.slice(0, 4).join("; ")}` : ""}`);
    }
    counts.push(`${dir}/ (${files.length} files)`);
  }
  return `with the new criteria in, ${counts.join(" and ")} have the files and bytes they had before this request`;
});
