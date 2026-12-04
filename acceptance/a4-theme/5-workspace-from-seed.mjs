// Criterion 5: prepare("t1-hard", null, "none") gives a git repository whose
// commit `base` holds the seed, the requirements and the house rules, and no
// acceptance/ folder. A theme with no seed/ (t0) starts as before.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { check, cleanup, isDir, no, sh, theme, THEME } from "./lib.mjs";
import { prepare } from "../../bench/lib/workspace.mjs";

const tree = (ws) => sh("git", ["ls-tree", "-r", "--name-only", ws.base], { cwd: ws.dir }).stdout.trim().split("\n").filter(Boolean).sort();
const blob = (ws, path) => {
  const r = sh("git", ["show", `${ws.base}:${path}`], { cwd: ws.dir, encoding: "buffer" });
  return r.status === 0 ? r.stdout : null;
};

await check(() => {
  const dirs = [];
  try {
    let ws;
    try { ws = prepare("t1-hard", null, "none"); } catch (e) { no(`prepare("t1-hard", null, "none") throws: ${e.message}`); }
    dirs.push(ws.dir);
    if (!isDir(join(ws.dir, ".git"))) no("the workspace of t1-hard is not a git repository");
    if (sh("git", ["cat-file", "-t", String(ws.base)], { cwd: ws.dir }).stdout.trim() !== "commit") no(`base (${ws.base}) is not a commit of the workspace`);
    const files = tree(ws);
    for (const [inWs, src] of [["ledger.mjs", "seed/ledger.mjs"], ["test/ledger.test.mjs", "seed/test/ledger.test.mjs"], ["REQUIREMENTS.md", "REQUIREMENTS.md"], ["HOUSE-RULES.md", "HOUSE-RULES.md"]]) {
      if (!existsSync(theme(src))) no(`${THEME}/${src} is missing`);
      const got = blob(ws, inWs);
      if (got === null) no(`the commit base has no ${inWs}; it holds: ${files.join(", ")}`);
      if (!got.equals(readFileSync(theme(src)))) no(`${inWs} in the commit base does not have the bytes of ${THEME}/${src}`);
    }
    const acc = files.filter((f) => /^acceptance(\/|$)/.test(f));
    if (acc.length || existsSync(join(ws.dir, "acceptance"))) no(`the workspace has an acceptance/ folder: ${acc.join(", ") || "on disk, not committed"}`);

    // t0 has no seed/: its workspace is the two files, as before.
    if (existsSync(join(process.cwd(), "bench/themes/t0/seed"))) no("bench/themes/t0/ has a seed/ folder; t0 is the theme with no seed");
    const t0 = prepare("t0", null, "none");
    dirs.push(t0.dir);
    const t0files = tree(t0);
    if (t0files.join(",") !== "HOUSE-RULES.md,REQUIREMENTS.md") no(`the commit base of t0 holds ${t0files.join(", ")}, not only HOUSE-RULES.md and REQUIREMENTS.md`);
    return `prepare("t1-hard", null, "none") gives a git repository whose commit base holds ledger.mjs and test/ledger.test.mjs with the bytes of the seed, REQUIREMENTS.md, HOUSE-RULES.md and no acceptance/ (${files.length} files); t0 still holds its two files only`;
  } finally {
    cleanup(...dirs);
  }
});
