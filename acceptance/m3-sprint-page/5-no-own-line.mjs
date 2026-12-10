// level: surface
// It makes no line of its own, and its parts come in order. In a fixture sprint branch with the four forms, each
// line of `onus brief --sprint` other than the result line is a line of the page of a request (`onus brief
// <sprint>`), with or without `<sprint>: ` before it, or a heading of a request page, or an `and N more: ` line;
// an empty line is not counted. The order: the result line first, then the lines of the requests, then the "Look
// at these" lines, then the Next.
import { FORMS, check, fail, findLine, findPrefixed, hasRequestLines, hasResult, isPrefixed, norm, sprintRepo } from "./lib.mjs";

check(() => {
  const names = ["a-safe", "b-look", "c-blocked", "d-tamper"];
  const f = sprintRepo({ requests: [
    { name: names[0], kind: "safe" }, { name: names[1], kind: "look", coverage: ["- not covered: the colour of the button", "- not verified: the mail is sent"] },
    { name: names[2], kind: "blocked" }, { name: names[3], kind: "tamper" },
  ] });
  const reqs = names.map((s) => f.request(s));
  const sp = f.sprint();
  const top = hasResult(sp, FORMS.tamper, 4);
  const heads = new Set(reqs.flatMap((q) => q.lines.filter((l) => l.startsWith("#")).map((l) => l.trim())));
  const known = new Set(reqs.flatMap((q) => q.lines.filter((l) => l.trim()).map(norm)));
  for (const { l, i } of sp.shown) {
    if (i === top) continue;
    if (l.trim().startsWith("#") ? heads.has(l.trim()) : known.has(norm(l))) continue;
    if (reqs.some((q) => q.lines.some((x) => x.trim() && isPrefixed(l, q.name, x)))) continue;
    if (/^([\w.-]+: )?and \d+ more: /.test(norm(l))) continue;
    fail(`the sprint page makes a line of its own: "${l}"\n${sp.text}`);
  }
  const forms = hasRequestLines(sp, reqs);
  const looks = reqs[1].look.map((l) => findPrefixed(sp, reqs[1].name, l));
  if (looks.some((i) => i < 0)) fail(`the sprint page lacks a "Look at these" line of b-look\n${sp.text}`);
  const next = findLine(sp, "d-tamper", reqs[3].next);
  if (next < 0) fail(`the sprint page lacks the Next of d-tamper: ${reqs[3].next}\n${sp.text}`);
  if (!(Math.max(...forms) < Math.min(...looks) && Math.max(...looks) < next && top < Math.min(...forms))) {
    fail(`the parts are not in order (result line, a line for each request, "Look at these", Next): lines ${top}; ${forms.join(",")}; ${looks.join(",")}; ${next}\n${sp.text}`);
  }
  return "Each line of the sprint page after its result line is a line of a request's page, with its sprint name before it, in the order result, requests, Look at these, Next.";
});
