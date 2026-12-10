// level: surface
// "Look at these" of the sprint page: the "Look at these" lines of each request (as `onus brief <sprint>` shows
// them), joined, each with `<sprint>: ` before it; N in the result line is their sum. A request with nothing to look
// at adds no line there.
import { FORMS, check, fail, findPrefixed, fixture, hasResult, sprintRepo } from "./lib.mjs";

check(() => {
  const f = sprintRepo({ requests: [
    { name: "a-look", kind: "look", coverage: ["- not covered: the colour of the button", "- not verified: the mail is sent"] },
    { name: "b-safe", kind: "safe" },
    { name: "c-look", kind: "look", coverage: ["- not covered: the speed of the page"] },
  ] });
  const reqs = ["a-look", "c-look"].map((s) => f.request(s));
  if (reqs[0].look.length !== 2 || reqs[1].look.length !== 1) fixture("the request pages do not show their lines");
  const sp = f.sprint();
  hasResult(sp, FORMS.look(3), 3);
  for (const q of reqs) for (const l of q.look) if (findPrefixed(sp, q.name, l) < 0) fail(`the sprint page has no line "${q.name}: ${l}"\n${sp.text}`);
  if (sp.lines.some((l) => /\bb-safe: .*not (covered|verified)/.test(l))) fail(`the sprint page shows a "Look at these" line for b-safe, which has none\n${sp.text}`);
  return "The sprint page joins the \"Look at these\" lines of each request, each with its sprint name before it, and counts their sum.";
});
