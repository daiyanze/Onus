// Criterion 9: bench/criteria/decisive-v2.json is there and decisive-v1.json
// is not. Its theme is t1-hard, its one part is `examine` with the effect
// examine - gate, and it names no arm but gate and examine. A structure
// check: the verdict that reads this file is proved by checks 10 to 15.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { check, no, root } from "./lib.mjs";

await check(() => {
  const dir = join(root, "bench/criteria");
  const has = readdirSync(dir).sort().join(", ");
  if (!existsSync(join(dir, "decisive-v2.json"))) no(`bench/criteria/decisive-v2.json is missing (the folder holds: ${has})`);
  if (existsSync(join(dir, "decisive-v1.json"))) no("bench/criteria/decisive-v1.json is still there: v2 replaces it");
  const text = readFileSync(join(dir, "decisive-v2.json"), "utf8");
  let c;
  try { c = JSON.parse(text); } catch (e) { no(`decisive-v2.json is not JSON: ${e.message}`); }
  if (c.theme !== "t1-hard") no(`decisive-v2.json has theme ${JSON.stringify(c.theme)}, not t1-hard`);
  const parts = Object.keys(c.parts ?? {});
  if (parts.join(",") !== "examine") no(`decisive-v2.json has the parts [${parts.join(", ")}], not the one part examine`);
  const effect = c.parts.examine.effect;
  if (JSON.stringify(effect) !== JSON.stringify(["examine", "-gate"])) no(`the part examine has the effect ${JSON.stringify(effect)}, not ["examine", "-gate"] (examine - gate)`);
  if (c.arms !== undefined && JSON.stringify([...c.arms].sort()) !== JSON.stringify(["examine", "gate"])) no(`decisive-v2.json has arms ${JSON.stringify(c.arms)}, not gate and examine`);
  const old = ["onus-noreview", "review-only", "\"onus\"", "\"-onus\"", "\"none\"", "\"-none\""].filter((w) => text.includes(w));
  if (old.length) no(`decisive-v2.json still names ${old.join(", ")}: its arms are gate and examine`);
  for (const a of ["gate", "examine"]) if (!text.includes(`"${a}"`)) no(`decisive-v2.json does not name the arm ${a}`);
  return "bench/criteria/decisive-v2.json replaces decisive-v1.json: theme t1-hard, one part examine with the effect examine - gate, and no arm named but gate and examine";
});
