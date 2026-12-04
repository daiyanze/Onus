// What: `onus ci` is in `scripts/onus-more.mjs`; `onus.mjs` hands it the
// command line. `node scripts/onus.mjs ci --base <ref>` still answers (true
// before the work; it must stay).
import { cpSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { CORE, MORE, ROOT, broken, check, fail, has, repo, sh, tmp } from "./lib.mjs";

const shown = (r) => `exit ${r.code} and "${r.last}"${r.err ? ` (${r.err})` : ""}`;
const answers = (r) => r.code === 0 && r.last.startsWith("ci: ");

/** `onus ci --base HEAD` in a clean repository, with a copy of the script that has only these files. */
function copyOf(...files) {
  const home = tmp();
  mkdirSync(join(home, "scripts"));
  for (const f of files) cpSync(join(ROOT, f), join(home, f));
  return sh(repo(), "node", join(home, CORE), "ci", "--base", "HEAD");
}

check(() => {
  // Held before the work: the command answers in this checkout. With the base at HEAD no sprint is touched: it writes nothing.
  const here = sh(ROOT, "node", join(ROOT, CORE), "ci", "--base", "HEAD");
  if (!answers(here)) broken(`node ${CORE} ci --base HEAD in this checkout: wanted exit 0 and a last line "ci: ...", got ${shown(here)}`);

  if (!has(MORE)) fail(`no ${MORE}: \`onus ci\` and the later commands are in that file`);

  const both = copyOf(CORE, MORE);
  if (!answers(both)) fail(`a copy with ${CORE} and ${MORE} and no other file: \`ci --base HEAD\` gave ${shown(both)}, wanted exit 0 and "ci: ..."`);
  const alone = copyOf(CORE);
  if (alone.out.some((l) => l.startsWith("ci: "))) fail(`a copy with ${CORE} alone still answers "${alone.last}": the gate is in ${CORE}, not in ${MORE}`);

  return `"${here.last}" in this checkout; ${MORE} is there; a copy of the two files answers "ci: ..." and a copy of ${CORE} alone does not`;
});
