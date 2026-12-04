// plugin.json: the outputStyles path exists and holds onus.md; its
// description and marketplace.json's name no old skill.
import { existsSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { fail, oldAsWords, pass, readJson, root } from "./lib.mjs";

const plugin = readJson(".claude-plugin/plugin.json");
const market = readJson(".claude-plugin/marketplace.json");

const styles = [plugin.outputStyles].flat().filter((s) => typeof s === "string");
if (!styles.length) fail("plugin.json has no outputStyles path");
const holds = (s) => {
  const p = join(root, s);
  if (!existsSync(p)) return false;
  return statSync(p).isDirectory() ? existsSync(join(p, "onus.md")) : basename(p) === "onus.md";
};
const missing = styles.filter((s) => !existsSync(join(root, s)));
if (missing.length) fail(`plugin.json outputStyles names a path that is not there: ${missing.join(", ")}`);
if (!styles.some(holds)) fail(`plugin.json outputStyles (${styles.join(", ")}) holds no onus.md`);

const texts = {
  "plugin.json description": plugin.description ?? "",
  "marketplace.json descriptions": [market.metadata?.description, market.description, ...(market.plugins ?? []).map((p) => p.description)].filter(Boolean).join(" "),
};
for (const [where, text] of Object.entries(texts)) {
  const old = oldAsWords(text);
  if (old.length) fail(`${where} still names a removed skill: ${old.join(", ")}`);
}
pass(`plugin.json outputStyles (${styles.join(", ")}) holds onus.md, and no description names a removed skill`);
