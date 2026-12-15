// onus report --check refuses a "What changed" that names the code (a call name(), a source file path, the word middleware) and
// accepts one that says what a user sees (a --flag, a route, README.md).
import { fail, lockSprint, verify, withRepo } from "./repo.mjs";

withRepo("onus/w1", (r) => {
  lockSprint(r, "w1");
  r.commit("plan: w1");
  r.put("app.txt", "hello world\n");
  r.commit("work");
  verify(r, "w1", 0);
  const d = r.onus(["report", "w1"]).out;
  const fill = (changed) => d.replace("<one sentence>", changed).replace("- <choice>: <reason>", "- grep: app.txt is one line").replace("<one sentence; none when pass>", "none");
  for (const ok of ["`--read-only` makes POST answer 405 with `Allow: GET`.", "GET /posts?_per_page=500 answers 100 items.", "README.md lists the new flag."]) {
    const c = r.check("w1", fill(ok));
    if (c.code !== 0) fail(`--check refused a visible result "${ok}":\n${c.faults.join("\n")}`);
  }
  for (const bad of ["`paginate()` caps the page size at 100.", "A guard in src/app.ts answers 405.", "Middleware in createApp answers 405 to writes."]) {
    const c = r.check("w1", fill(bad));
    if (c.code !== 1 || c.faults.length !== 1 || !/What changed/.test(c.faults[0]) || !/user/i.test(c.faults[0])) fail(`--check with "What changed: ${bad}": exit ${c.code}, expected 1 and one What changed fault that asks for what a user sees\n${c.faults.join("\n")}`);
  }
});
console.log("onus report --check refuses a What changed that names the code, and accepts what a user sees.");
