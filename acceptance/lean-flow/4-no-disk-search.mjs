// The onus skill says where the onus script is when the project has none (two folders up from the base directory of the skill,
// which Claude Code shows when the skill loads), and forbids a search of the disk for it (no find /).
import { fail, skill } from "./skill.mjs";

const line = skill("onus").split("\n").find((l) => /`onus` is `node scripts\/onus\.mjs`/.test(l)) ?? "";
if (!/base directory/i.test(line)) fail(`the onus skill does not say that the plugin folder is two folders up from the skill's base directory\n${line}`);
if (!/(do not|never) search[^.]*(disk|find)/i.test(line)) fail(`the onus skill does not forbid a search of the disk for the script\n${line}`);
console.log("The onus skill says where the onus script is and forbids a search of the disk for it.");
