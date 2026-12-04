// Criterion 4: a `removes` path added to LOCK.json after the plan commit is
// tamper. The list is found by its value (`old/` or `old` in an array), not
// by a field name.
import { readFileSync, writeFileSync } from "node:fs";
import { IN, OUT, TAMPER, check, fail, repo, want } from "./lib.mjs";

/** The first array, at any depth, that holds the string `old/` or `old`. */
function find(value) {
  if (Array.isArray(value) && value.some((v) => v === "old/" || v === "old")) return value;
  if (value && typeof value === "object") for (const v of Object.values(value)) { const hit = find(v); if (hit) return hit; }
  return null;
}

check(() => {
  const r = repo("--removes", "old/");
  const lock = JSON.parse(readFileSync(r.lockPath, "utf8"));
  const list = find(lock);
  if (!list) fail("LOCK.json keeps no list with the path given to --removes old/");
  r.remove(IN);
  want(r.verify(), 0, `before the edit, ${IN} deleted`);

  list.push(list.includes("old/") ? "test/" : "test");
  writeFileSync(r.lockPath, `${JSON.stringify(lock, null, 2)}\n`);
  want(r.verify(), TAMPER, "a path added to the list in LOCK.json by hand, not committed");
  r.commit("widen the lock", "acceptance");
  want(r.verify(), TAMPER, "the same edit, committed");
  r.remove(OUT);
  want(r.verify(), TAMPER, `the same edit, and ${OUT} deleted under the added path`);
  return "LOCK.json keeps the --removes path, and a path added to that list after the plan commit is tamper, committed or not";
});
