// The split skill (skills/split/SKILL.md): a change asked for one sprint is made on its branch with `onus lock <sprint> --redo`
// (with --confirm), and only that sprint is shown again; no sentence says to delete LOCK.json.
import { fail, flat, sentences } from "./skill.mjs";

const FILE = "skills/split/SKILL.md", text = flat(FILE);
const change = /A change asked for one sprint(.*?)(?=## |$)/.exec(text)?.[1] ?? fail(`${FILE}: no paragraph "A change asked for one sprint"`);
if (!/`onus lock <sprint> --redo[^`]*--confirm[^`]*`|`onus lock <sprint> --redo[^`]*` [^.]*--confirm/.test(change)) fail(`${FILE}: a change for one sprint does not say \`onus lock <sprint> --redo\` with --confirm`);
if (!/only that sprint/i.test(change) || !/other sprints keep/i.test(change)) fail(`${FILE}: a change for one sprint no longer shows only that sprint, or the others no longer keep their answer`);
const bad = sentences(FILE).find((s) => /delet|remov|\brm\b/i.test(s) && /LOCK\.json/.test(s));
if (bad) fail(`${FILE}: a sentence still says to delete LOCK.json: ${bad.trim()}`);
console.log("The split skill says: a change for one sprint is locked again with onus lock <sprint> --redo --confirm, and only that sprint is shown again.");
