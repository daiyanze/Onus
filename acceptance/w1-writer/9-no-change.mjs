// Criterion (point 8): no change in workflows/sprint.md, scripts/onus.mjs
// (360 lines) and hooks/. Compared with the commit 41bbeff (sprint/W1 when the
// checks were written) for these three paths only, so a later sprint PR that
// changes other files keeps it true. The writer's brief, skills/onus/writer.md,
// must be there: this sprint moved the build into it and nothing into these files.
import { BASE, WRITER, changedFrom, fail, git, lineCount, ok, read, readNew } from "./lib.mjs";

git("rev-parse", "--verify", "--quiet", `${BASE}^{commit}`);
readNew(WRITER);
const paths = ["skills/onus/workflows/sprint.md", "scripts/onus.mjs", "hooks"];
const changed = changedFrom(BASE, ...paths);
if (changed.length) fail(`these files must not change; they differ from ${BASE}: ${changed.join(", ")}`);
const n = lineCount(read("scripts/onus.mjs"));
if (n > 360) fail(`scripts/onus.mjs has ${n} lines; 360 at most`);
ok(`${WRITER} is there, and workflows/sprint.md, scripts/onus.mjs (${n} lines) and hooks/ are as at ${BASE}`);
