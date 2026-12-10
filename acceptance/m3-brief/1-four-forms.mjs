// level: surface
// The four forms, each in its own fixture repository made real with `onus lock` and `onus verify`: a pass with no
// COVERAGE line shows "passed, safe to merge" and Next "Merge the PR." (no "Look at these", no "Decided for you");
// a pass with 2 COVERAGE lines shows "passed, look at 2 things first" and its Next; a blocked verify (BLOCKED.md)
// shows "blocked, the owner decides" and "The owner decides: <missing:>"; a tamper (a locked check changed) shows
// "tamper, do not merge" and "Do not merge: <the first line of ## Tamper>". `onus brief` writes no file.
import { FORMS, check, fail, hasForm, hasLine, pageOf, repo } from "./lib.mjs";

check(() => {
  const safe = repo();
  safe.verify("pass");
  const before = safe.snapshot();
  let p = pageOf(safe);
  if (safe.snapshot() !== before) fail("onus brief s1 wrote or changed a file in the fixture repository");
  hasForm(p, FORMS.safe);
  hasLine(p, "Next", "Merge the PR.");
  for (const name of ["Look at these", "Decided for you"]) if (p.body(name)) fail(`the page of a pass with nothing to look at shows the empty part "${name}"`);

  const cov = ["- not covered: the colour of the button", "- not verified: the mail is sent"];
  const look = repo({ coverage: cov });
  look.verify("pass");
  p = pageOf(look);
  hasForm(p, FORMS.look(2));
  hasLine(p, "Next", 'Read the 2 lines of "Look at these", then merge or ask for a change.');
  for (const l of cov) hasLine(p, "Look at these", l);

  const blocked = repo({ checks: [{ name: "1-hello.mjs", needs: "hello" }, { name: "2-world.mjs", needs: "world" }] });
  blocked.put("acceptance/s1/BLOCKED.md", "criterion: 2-world.mjs\nmissing: a world service that the fixture lacks\ntried: a stub\n");
  blocked.verify("blocked");
  p = pageOf(blocked);
  hasForm(p, FORMS.blocked);
  hasLine(p, "Next", "The owner decides: a world service that the fixture lacks");

  const tamper = repo();
  tamper.put("acceptance/s1/1-hello.mjs", `${tamper.read("acceptance/s1/1-hello.mjs")}// changed after the lock\n`);
  tamper.verify("tamper");
  const first = /^## Tamper\n\n(.*)$/m.exec(tamper.read("evidence/s1.md"))?.[1].replace(/^- /, "") ?? "changed: 1-hello.mjs";
  p = pageOf(tamper);
  hasForm(p, FORMS.tamper);
  hasLine(p, "Next", "Do not merge: ");
  hasLine(p, "Next", first);
  return "In fixture repositories, onus brief shows the four forms, each with its Next sentence, and writes no file.";
});
