// Criterion: the plan has "## Revision 8 (owner, chat, 2026-12-05)", after
// revision 7, with a table of its changes, and it names the pstack commit it
// was compared with (a0ddd1a). Folded in, as limits that must stay true (they
// hold before the work, so they can have no check of their own): no file under
// skills/ or scripts/ differs from the base or is new, scripts/onus.mjs is 360
// lines at most, and package.json has the same dependencies as the base.
import { BASE, ROOT, fail, git, ok, plan, read, section } from "./lib.mjs";

const changed = git("diff", "--name-only", BASE, "--", "skills", "scripts").split("\n").filter(Boolean);
const untracked = git("ls-files", "--others", "--exclude-standard", "--", "skills", "scripts").split("\n").filter(Boolean);
const deps = (p) => JSON.stringify([p.dependencies ?? {}, p.devDependencies ?? {}, p.peerDependencies ?? {}, p.optionalDependencies ?? {}]);
const headPkg = JSON.parse(read("package.json"));
const basePkg = JSON.parse(git("show", `${BASE}:package.json`));
const onusLines = read("scripts/onus.mjs").trimEnd().split("\n").length;

if (changed.length || untracked.length) fail(`this PR must change no skill and no script; changed: ${[...changed, ...untracked].join(", ")}`);
if (onusLines > 360) fail(`scripts/onus.mjs has ${onusLines} lines; 360 at most`);
if (deps(headPkg) !== deps(basePkg)) fail("package.json dependencies differ from the base: no new dependency is allowed");

const text = plan();
const r8 = section(text, "Revision 8 (owner, chat, 2026-12-05)");
if (!r8) fail(`the plan has no heading "## Revision 8 (owner, chat, 2026-12-05)"`);
if (text.indexOf("## Revision 8") < text.indexOf("## Revision 7")) fail("revision 8 is not after revision 7");
const rows = r8.split("\n").filter((l) => /^\|\s*\d+\s*\|/.test(l));
if (rows.length < 5) fail(`the revision 8 table has ${rows.length} numbered rows; the five gaps need 5 at least`);
if (!/a0ddd1a/.test(r8)) fail("revision 8 does not name the pstack commit it was compared with (a0ddd1a)");
ok(`revision 8 is in the plan with ${rows.length} rows and names a0ddd1a; no skill or script changed, scripts/onus.mjs has ${onusLines} lines, no new dependency (root ${ROOT})`);
