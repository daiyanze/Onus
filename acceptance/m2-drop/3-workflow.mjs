// level: structure
// The workflow `examine` (skills/onus/workflows/examine.md) says that each finding that is not kept gets a line:
// it gives the command `onus examine <sprint> --drop` with `--why` and the three words not-true, no-check and
// out-of-request. The file stays at 40 lines.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, WORDS, check, fail } from "./lib.mjs";

check(() => {
  const text = readFileSync(join(ROOT, "skills", "onus", "workflows", "examine.md"), "utf8");
  const n = text.replace(/\n$/, "").split("\n").length;
  const missing = [];
  if (!/onus examine [^\n`]*--drop/.test(text)) missing.push("`onus examine <sprint> --drop`");
  if (!text.includes("--why")) missing.push("`--why`");
  for (const w of WORDS) if (!text.includes(w)) missing.push(`the word ${w}`);
  if (missing.length) fail(`skills/onus/workflows/examine.md does not give ${missing.join(", ")}`);
  if (n !== 40) fail(`skills/onus/workflows/examine.md has ${n} lines, wanted 40`);
  return `skills/onus/workflows/examine.md gives onus examine --drop --why with ${WORDS.join(", ")}, in 40 lines`;
});
