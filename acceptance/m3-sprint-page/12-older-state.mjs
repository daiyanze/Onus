// level: surface
// In `--sprint` the work-state test of item 1, step 5, is not made for each request. Fixture as on a real sprint
// branch: for each request in turn, `onus lock`, the plan commit, its work, `onus verify`, the evidence commit; so the
// evidence of the earlier requests is of an older work state. `onus brief a-look` alone still prints one line and
// ends with exit 1 (item 1); `onus brief --sprint` still shows each request with its form, the "Look at these" lines
// of a-look with `a-look: ` before them, the worst form with the count, and the Next of the worst request.
import { FORMS, check, fail, findLine, findPrefixed, fixture, hasResult, sprintRepo } from "./lib.mjs";

check(() => {
  const look = ["- not covered: the colour of the button", "- not verified: the mail is sent"];
  const missing = "a world service that only the owner can give";
  const f = sprintRepo({ oneByOne: true, requests: [
    { name: "a-look", kind: "look", coverage: look }, { name: "b-blocked", kind: "blocked", missing }, { name: "c-safe", kind: "safe" },
  ] });
  const alone = f.request("a-look");
  if (alone.page) fixture("onus brief a-look shows a page, but its evidence is of an older work state");
  if (!f.request("c-safe").page) fixture("onus brief c-safe, the last request, shows no page");
  const sp = f.sprint();
  hasResult(sp, FORMS.blocked, 3);
  for (const [s, form] of [["a-look", FORMS.look(2)], ["b-blocked", FORMS.blocked], ["c-safe", FORMS.safe]]) {
    if (findPrefixed(sp, s, form) < 0) fail(`the sprint page has no line "${s}: ${form}"\n${sp.text}`);
  }
  for (const l of look) if (findPrefixed(sp, "a-look", l) < 0) fail(`the sprint page has no line "a-look: ${l}"\n${sp.text}`);
  if (findLine(sp, "b-blocked", `The owner decides: ${missing}`) < 0) fail(`the sprint page lacks the Next of b-blocked\n${sp.text}`);
  return "On a sprint branch whose requests were verified one by one, the sprint page still shows each request with its form and lines, though onus brief <earlier> alone refuses.";
});
