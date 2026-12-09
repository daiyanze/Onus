// level: surface
// `node bench/run.mjs` refuses each removed checkpoint and theme by name
// (cp1, cp2-buggy, cp2-clean, t0, t1): exit not 0, no trial printed, and a
// line that names it and says that it is gone. Alone, with a hidden grader
// for it, and in a list with t1-hard. With no `--checkpoints` it runs none
// of them, and `--help` offers none of them.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GONE, REMOVED_NAMES, bench, check, dryBlocks, fail, sub, why } from "./lib.mjs";

const names = (n) => new RegExp(`(?<![\\w-])${n}(?![\\w-])`);

check(() => {
  // A hidden folder with a grader for each name: the harness cannot say that only the grader is missing.
  const hidden = sub("onus-test");
  for (const n of [...REMOVED_NAMES, "t1-hard"]) {
    mkdirSync(join(hidden, "hidden", n), { recursive: true });
    writeFileSync(join(hidden, "hidden", n, "grader.mjs"), "export function grade() { return { requirements: [] }; }\n");
  }
  const said = [];
  for (const n of REMOVED_NAMES) {
    const runs = [
      [`--checkpoints ${n}`, ["--checkpoints", n]],
      [`--checkpoints ${n} --hidden <dir>`, ["--checkpoints", n, "--hidden", hidden]],
      [`--checkpoints t1-hard,${n}`, ["--checkpoints", `t1-hard,${n}`, "--hidden", hidden]],
    ];
    for (const [what, args] of runs) {
      const r = bench(["--runtime", "claude", "--arms", "none", ...args, "--dry-run"]);
      const blocks = dryBlocks(r.stdout);
      if (blocks.length) fail(`${what} --dry-run still prints ${blocks.length} trial(s): "${blocks[0].header}" (exit ${r.status})`);
      if (r.status === 0) fail(`${what} --dry-run is not refused: exit 0`);
      if (/^(Type|Reference|Syntax|Range)Error\b/m.test(r.all)) fail(`${what} --dry-run ends with a crash, not a refusal: ${why(r)}`);
      const line = r.all.split("\n").find((l) => names(n).test(l) && GONE.test(l));
      if (!line) fail(`${what} --dry-run ends with exit ${r.status}, but no line names ${n} and says that it is gone (removed, no longer, ...): ${why(r)}`);
      if (args.length === 2) said.push(`${n}: "${line.trim().replace(/^\w*Error: /, "").slice(0, 90)}"`);
    }
  }
  // With no --checkpoints, the harness does not fall back to a removed checkpoint.
  const bare = bench(["--runtime", "claude", "--arms", "none", "--dry-run"]);
  const old = dryBlocks(bare.stdout).filter((b) => REMOVED_NAMES.includes(b.checkpoint));
  if (old.length) fail(`with no --checkpoints, --arms none --dry-run still prints ${old.length} trial(s) of removed checkpoints: "${old[0].header}"`);
  const help = bench(["--help"]);
  if (help.status !== 0) fail(`--help ends with exit ${help.status}: ${why(help)}`);
  const offered = help.stdout.split("\n").filter((l) => REMOVED_NAMES.some((n) => names(n).test(l)) && !GONE.test(l));
  if (offered.length) fail(`--help still offers a removed checkpoint or theme: "${offered[0].trim().slice(0, 140)}"`);
  return `run.mjs refuses each of ${REMOVED_NAMES.join(", ")} by name, alone, with a hidden grader and beside t1-hard, with no trial printed (${said.join("; ")}); with no --checkpoints it runs none of them; --help offers none of them`;
});
