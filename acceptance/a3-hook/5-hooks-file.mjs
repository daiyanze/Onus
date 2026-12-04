// Criterion 5 (a text check): hooks/hooks.json is JSON with a `Stop` hook
// whose command holds `onus.mjs` and `verify --hook`, and the `plugin` script
// of package.json names `hooks`, so that the pack takes it.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.env.ONUS_ROOT || process.cwd();
const stop = (message) => { console.error(`not met: ${message}`); process.exit(1); };

const file = join(root, "hooks", "hooks.json");
if (!existsSync(file)) stop("no hooks/hooks.json");
let hooks;
try { hooks = JSON.parse(readFileSync(file, "utf8")); } catch (e) { stop(`hooks/hooks.json is not JSON: ${e.message}`); }

/** Every value under a key `Stop`, at any depth. */
const stops = (node) => (node && typeof node === "object"
  ? Object.entries(node).flatMap(([k, v]) => [...(!Array.isArray(node) && k === "Stop" ? [v] : []), ...stops(v)])
  : []);
/** Every string in a value. */
const strings = (node) => (typeof node === "string" ? [node] : node && typeof node === "object" ? Object.values(node).flatMap(strings) : []);

const found = stops(hooks);
if (!found.length) stop("hooks/hooks.json has no key `Stop`");
const commands = found.flatMap(strings);
if (!commands.some((c) => c.includes("onus.mjs") && /verify\s+--hook/.test(c))) stop(`no command of the Stop hook holds \`onus.mjs\` and \`verify --hook\`: ${JSON.stringify(commands)}`);

const plugin = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts?.plugin ?? "";
if (!/\bhooks\b/.test(plugin)) stop(`the \`plugin\` script of package.json does not name \`hooks\`: ${plugin}`);

console.log("hooks/hooks.json holds a Stop hook whose command runs onus.mjs verify --hook, and the plugin script of package.json names hooks");
