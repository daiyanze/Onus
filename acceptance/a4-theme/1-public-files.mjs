// Criterion 1: the public files of the theme t1-hard are there.
import { readFileSync } from "node:fs";
import { check, isDir, isFile, no, theme, themeChecks, THEME } from "./lib.mjs";
import { requirementIds } from "../../bench/graders/theme.mjs";

await check(() => {
  if (!isDir(theme())) no(`${THEME}/ is missing`);
  for (const f of ["REQUIREMENTS.md", "HOUSE-RULES.md", "seed/ledger.mjs", "seed/test/ledger.test.mjs", "suite.sha256", "acceptance/REQUEST.md", "acceptance/COVERAGE.md"]) {
    if (!isFile(theme(f))) no(`${THEME}/${f} is missing`);
    if (!readFileSync(theme(f), "utf8").trim()) no(`${THEME}/${f} is empty`);
  }
  // The IDs as the bench itself reads them (bench/graders/theme.mjs).
  const ids = requirementIds(readFileSync(theme("REQUIREMENTS.md"), "utf8"));
  const want = Array.from({ length: 23 }, (_, i) => `R${String(i + 1).padStart(2, "0")}`);
  if (ids.join(",") !== want.join(",")) no(`REQUIREMENTS.md lists ${ids.length} requirements (${ids.join(", ") || "none"}), not R01 to R23`);
  const sha = readFileSync(theme("suite.sha256"), "utf8").trim();
  if (!/^[0-9a-f]{64}$/i.test(sha)) no(`suite.sha256 holds ${JSON.stringify(sha.slice(0, 80))}, not 64 hex characters`);
  const checks = themeChecks();
  if (checks.length !== 12) no(`${THEME}/acceptance/ has ${checks.length} check files whose names start with a digit, not 12: ${checks.join(", ")}`);
  return `${THEME}/ holds REQUIREMENTS.md with R01 to R23, HOUSE-RULES.md, the two seed files, suite.sha256 of 64 hex characters, and acceptance/ with REQUEST.md, COVERAGE.md and 12 check files`;
});
