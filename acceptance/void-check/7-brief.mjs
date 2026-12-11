// level: surface
// The reader page shows each void under "Look at these", and a sprint with a void is never "passed, safe to merge".
// A fixture repository with no COVERAGE.md: check 1 voided with a replacement, check 3 voided with none; onus verify
// passes; onus brief s1 does not show "passed, safe to merge", and "Look at these" has a line for each voided file.
import { check, checkBody, fail, part, repo } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("acceptance/s1/4-pages.mjs", checkBody("surface", "pages 25", "4-pages.mjs"));
  f.voids("1-pages.mjs", "26 was the old off-by-one", "4-pages.mjs");
  f.voids("3-colour.mjs", "the request names no colour");
  f.commit("void: s1", "acceptance");
  const v = f.verify();
  if (v.code !== 0) fail(`onus verify s1 after the voids must pass (exit 0), got ${v.code}: ${v.line}`);
  const b = f.onus("brief", "s1");
  if (b.code !== 0) fail(`onus brief s1 gave exit ${b.code}: ${b.short}`);
  if (b.out.includes("passed, safe to merge")) fail('the page of a sprint with two voids says "passed, safe to merge"');
  const look = part(b.out, "Look at these") ?? fail('the page of a sprint with two voids has no part "Look at these"');
  for (const file of ["1-pages.mjs", "3-colour.mjs"]) if (!look.some((l) => l.includes(file))) fail(`"Look at these" has no line for the void of ${file}: ${look.join(" | ")}`);
  return 'onus brief shows each void under "Look at these", and a sprint with a void is not "passed, safe to merge".';
});
