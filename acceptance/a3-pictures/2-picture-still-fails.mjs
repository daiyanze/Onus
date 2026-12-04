// Criterion 2: a check that saves a picture and exits non-zero is still a
// fail. Folded in, because both hold today when no picture is saved: so is a
// check that saves a picture and prints nothing. What is new: the picture of
// each is saved and listed under its check, and the result stays fail.
import { SHOT_EXIT_1, SHOT_SILENT, check, fail, repo, section, wantListed, wantSaved } from "./lib.mjs";

check(() => {
  const r = repo();
  r.plan("s1", { "1-exit.sh": SHOT_EXIT_1, "2-silent.sh": SHOT_SILENT });
  r.put("app.txt", "hello\n");
  r.commit("work");
  // Exit 1 (fail) is what verify gives today for these two checks: it must stay.
  const text = r.verify("s1", 1);
  for (const file of ["1-exit.sh", "2-silent.sh"]) {
    const at = wantSaved(r.root, "s1", file);
    wantListed(r.root, "s1", file, text, at);
    const { heading } = section(text, file);
    if (!heading.includes("FAIL")) fail(`${file} saved a picture and its heading in the evidence is "${heading}", not a FAIL`);
  }
  if (!/^\*\*fail\*\* · 0 of 2 checks pass/m.test(text)) fail("the evidence does not say fail, 0 of 2 checks pass");
  return "ok: a check that saved a picture and exited 1, and one that saved a picture and printed nothing, both have the picture listed and are both FAIL (verify exit 1, 0 of 2 pass)";
});
