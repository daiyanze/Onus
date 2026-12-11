// level: surface
// `onus lock s1 --void <file> --reason "<text>"` voids one locked check, and with `--replace <new file>` adds the
// corrected check in the same step. A fixture repository: check 1 holds a wrong assertion and fails at the head; it is
// voided with a replacement; check 3 (also wrong) is voided with no replacement. Each call gives exit 0 and LOCK.json
// then holds the voided file, the reason and the replacement, and the hash of the replacement.
import { check, checkBody, fail, holder, repo, sha } from "./lib.mjs";

check(() => {
  const f = repo();
  const v = f.verify();
  if (v.code !== 1) fail(`before the void, onus verify s1 must fail on the wrong check (exit 1), got ${v.code}: ${v.line}`);
  const replacement = checkBody("surface", "pages 25", "4-pages.mjs");
  f.put("acceptance/s1/4-pages.mjs", replacement);
  const r1 = "the work rightly counts 25 pages; 26 was the old off-by-one";
  f.voids("1-pages.mjs", r1, "4-pages.mjs");
  let lock = f.lock();
  const one = holder(lock, r1);
  if (!one) fail(`LOCK.json does not hold the reason "${r1}"`);
  const vals = JSON.stringify(one.node);
  if (!vals.includes("1-pages.mjs")) fail(`the void in LOCK.json does not name the voided file 1-pages.mjs: ${vals}`);
  if (!vals.includes("4-pages.mjs")) fail(`the void in LOCK.json does not name the replacement 4-pages.mjs: ${vals}`);
  if (!JSON.stringify(lock).includes(sha(replacement))) fail("LOCK.json does not hold the hash of the replacement 4-pages.mjs");
  const r2 = "the request says nothing about a colour";
  f.voids("3-colour.mjs", r2);
  lock = f.lock();
  const two = holder(lock, r2);
  if (!two || !JSON.stringify(two.node).includes("3-colour.mjs")) fail(`after the void with no replacement, LOCK.json does not hold 3-colour.mjs with the reason "${r2}"`);
  if (!holder(lock, r1)) fail("the second void removed the first void from LOCK.json");
  return "onus lock --void voids a failing locked check with its reason, with --replace or without, and the lock records the file, the reason and the replacement.";
});
