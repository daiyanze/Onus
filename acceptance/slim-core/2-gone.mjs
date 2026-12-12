// level: surface
// The commands examine, brief, tokens, run, spec, workflow and note are gone: each ends with exit 1 and the usage of
// onus, which names none of them; the files of the removed features are not in the repository.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT, fail, onus } from "./lib.mjs";
const GONE = ["skills/petition", "skills/spec", "skills/lead/approaches", "skills/lead/workflows", ".github/ISSUE_TEMPLATE/petition.yml", "scripts/onus-lead.mjs", "scripts/token-audit.mjs", "scripts/check-agent-files.mjs", "scripts/check-agent-files.test.mjs"];
const there = GONE.filter((p) => existsSync(join(ROOT, p)));
if (there.length) fail(`still in the repository: ${there.join(", ")}`);
const COMMANDS = ["examine", "brief", "tokens", "run", "spec", "workflow", "note"];
for (const c of COMMANDS) {
  const r = onus(ROOT, c, "s1");
  const usage = r.all.split("\n").find((l) => /usage:/.test(l)) ?? "";
  if (r.exit !== 1 || !usage) fail(`onus ${c} s1: wanted exit 1 and the usage of onus; got exit ${r.exit}: ${r.all.trim().slice(-300)}`);
  const named = COMMANDS.filter((x) => new RegExp(`onus ${x}\\b`).test(usage));
  if (named.length) fail(`onus ${c} s1: the usage still names ${named.map((x) => `onus ${x}`).join(", ")}: ${usage}`);
}
console.log(`onus ${COMMANDS.join(", ")} each end with exit 1 and a usage that names none of them; ${GONE.length} files and folders of the removed features are gone.`);
