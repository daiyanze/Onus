// level: surface
// One line for each request: `<sprint>: <its form>`, where the form is the one that `onus brief <sprint>` shows for
// that request, in a fixture sprint branch with the four forms (tamper, blocked, look first, safe to merge). Each
// request has one such line, not two.
import { check, fail, hasRequestLines, isPrefixed, sprintRepo } from "./lib.mjs";

check(() => {
  const names = ["a-safe", "b-look", "c-blocked", "d-tamper"];
  const f = sprintRepo({ requests: [
    { name: names[0], kind: "safe" }, { name: names[1], kind: "look", coverage: ["- not covered: the colour of the button"] },
    { name: names[2], kind: "blocked" }, { name: names[3], kind: "tamper" },
  ] });
  const reqs = names.map((s) => f.request(s));
  const sp = f.sprint();
  hasRequestLines(sp, reqs);
  for (const q of reqs) {
    const n = sp.lines.filter((l) => isPrefixed(l, q.name, q.form)).length;
    if (n !== 1) fail(`the sprint page has ${n} lines "${q.name}: ${q.form}", not one\n${sp.text}`);
  }
  return "The sprint page has one line \"<sprint>: <its form>\" for each request, with the form of that request's own page.";
});
