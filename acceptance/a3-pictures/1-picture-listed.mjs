// Criterion 1: on a fixture, a check that writes shot.png to $ONUS_PICTURES
// gets a line for it in the evidence, under that check, and the file is in
// evidence/<sprint>/<check name>/.
import { SHOT, check, repo, wantListed, wantSaved } from "./lib.mjs";

check(() => {
  const r = repo();
  r.plan("s1", { "1-shot.sh": SHOT });
  r.put("app.txt", "hello\n");
  r.commit("work");
  const text = r.verify("s1", 0);
  const at = wantSaved(r.root, "s1", "1-shot.sh");
  wantListed(r.root, "s1", "1-shot.sh", text, at);
  return `ok: a check that wrote shot.png to $ONUS_PICTURES has it in ${at}, and evidence/s1.md links it under that check with a relative path`;
});
