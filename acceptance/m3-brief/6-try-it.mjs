// level: surface
// "Try it" gives one command for each check of LOCK.json, by the level line of each check: surface checks first,
// then test, then structure (not the order of their names). A .mjs check is `node acceptance/s1/<file>`.
import { check, fail, pageOf, repo } from "./lib.mjs";

check(() => {
  const f = repo({ checks: [
    { name: "1-shape.mjs", level: "structure" }, { name: "2-drive.mjs", level: "surface" },
    { name: "3-unit.mjs", level: "test" }, { name: "4-click.mjs", level: "surface" },
  ] });
  f.verify("pass");
  const p = pageOf(f);
  const b = p.body("Try it");
  if (!b) fail(`the page has no part "Try it"\n${p.text}`);
  const want = ["2-drive.mjs", "4-click.mjs", "3-unit.mjs", "1-shape.mjs"].map((c) => `node acceptance/s1/${c}`);
  const at = want.map((w) => b.findIndex((l) => l.includes(w)));
  if (at.some((i) => i < 0)) fail(`"Try it" lacks: ${want.filter((_, k) => at[k] < 0).join(", ")}; it has:\n${b.join("\n")}`);
  const surfaces = [at[0], at[1]], test = at[2], structure = at[3];
  if (!(Math.max(...surfaces) < test && test < structure)) fail(`"Try it" is not surface, then test, then structure:\n${b.join("\n")}`);
  if (b.length !== 4) fail(`"Try it" has ${b.length} lines for 4 checks:\n${b.join("\n")}`);
  return "Try it gives one node command for each check: the surface checks first, then test, then structure.";
});
