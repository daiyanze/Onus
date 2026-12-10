// level: surface
// The limits of item 1, step 6, hold for each part of the sprint page: 5 lines at most, then `and N more: <path>`.
// Fixture: 6 requests, two of them with 3 "Look at these" lines each. The lines of the requests show 5 and then
// `and 1 more: `; "Look at these" shows 5 of the 6 joined lines and then `and 1 more: `; the result line counts all 6
// lines and all 6 requests.
import { FORMS, check, fail, findLine, hasResult, isPrefixed, norm, sprintRepo } from "./lib.mjs";

check(() => {
  const cov = (tag) => [1, 2, 3].map((i) => `- not covered: ${tag} sentence ${i}`);
  const requests = [
    { name: "l1-look", kind: "look", coverage: cov("l1") }, { name: "l2-look", kind: "look", coverage: cov("l2") },
    ...[1, 2, 3, 4].map((i) => ({ name: `s${i}-safe`, kind: "safe" })),
  ];
  const f = sprintRepo({ requests });
  const reqs = requests.map((q) => f.request(q.name));
  const sp = f.sprint();
  hasResult(sp, FORMS.look(6), 6);
  const formAt = sp.lines.map((l, i) => (reqs.some((q) => isPrefixed(l, q.name, q.form)) ? i : -1)).filter((i) => i >= 0);
  const lookAt = sp.lines.map((l, i) => (reqs.some((q) => q.look.some((x) => isPrefixed(l, q.name, x))) ? i : -1)).filter((i) => i >= 0);
  const moreAt = sp.lines.map((l, i) => (/^([\w.-]+: )?and 1 more: \S/.test(norm(l)) ? i : -1)).filter((i) => i >= 0);
  if (formAt.length !== 5) fail(`the part of the lines of the requests shows ${formAt.length} of 6, not 5\n${sp.text}`);
  if (lookAt.length !== 5) fail(`"Look at these" shows ${lookAt.length} of the 6 joined lines, not 5\n${sp.text}`);
  const next = findLine(sp, "l1-look", reqs[0].next);
  const after = (rows, end) => moreAt.some((i) => i > Math.max(...rows) && i < end && !sp.lines.slice(Math.max(...rows) + 1, i).some((l) => l.trim() && !l.startsWith("#")));
  if (!after(formAt, Math.min(...lookAt))) fail(`no "and 1 more: <path>" line comes right after the 5 lines of the requests\n${sp.text}`);
  if (!after(lookAt, next < 0 ? sp.lines.length : next)) fail(`no "and 1 more: <path>" line comes right after the 5 lines of "Look at these"\n${sp.text}`);
  return "Each part of the sprint page shows 5 lines at most, then \"and N more\" with a path; the result line counts all lines and all requests.";
});
