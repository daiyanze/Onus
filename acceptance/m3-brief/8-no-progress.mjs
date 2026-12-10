// level: surface
// A blocked result with the note "no progress" (no BLOCKED.md: five verifies of five work states with the same
// failing check) shows "blocked, the owner decides", and its Next names the check in `failing` of the last line of
// the sprint in the run log (2-world.mjs).
import { FORMS, check, fail, fixture, hasForm, pageOf, repo } from "./lib.mjs";

check(() => {
  const f = repo({ checks: [{ name: "1-hello.mjs", needs: "hello" }, { name: "2-world.mjs", needs: "world" }] });
  for (let i = 1; i <= 4; i++) { f.put("app.txt", `hello ${i}\n`); f.verify("fail"); }
  f.put("app.txt", "hello 5\n");
  f.verify("blocked");
  if (!/\*\*blocked: no progress\*\*/.test(f.read("evidence/s1.md"))) fixture("the evidence is not blocked: no progress");
  const p = pageOf(f);
  hasForm(p, FORMS.blocked);
  const next = p.body("Next");
  if (!next || !next.some((l) => l.includes("2-world"))) fail(`with "no progress", Next does not name the failing check 2-world.mjs:\n${(next ?? []).join("\n")}`);
  return "A blocked request with no progress shows the blocked form, and Next names the checks that still fail.";
});
