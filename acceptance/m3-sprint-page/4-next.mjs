// level: surface
// One Next: the Next of the worst request, word for word (as `onus brief <sprint>` shows it), with or without
// `<sprint>: ` before it; the Next of the other requests is not shown. Fixtures: {tamper, blocked, look, safe},
// {blocked, look, safe}, {look, safe}, {safe, safe}.
import { check, fail, findLine, sprintRepo } from "./lib.mjs";

function oneNext(reqs, worst) {
  const f = sprintRepo({ requests: reqs });
  const pages = reqs.map((q) => f.request(q.name));
  const sp = f.sprint();
  const w = pages.find((p) => p.name === worst);
  const same = pages.filter((p) => p.next === w.next);
  const at = sp.lines.filter((l) => same.some((p) => findLine({ lines: [l] }, p.name, w.next) === 0));
  if (at.length !== 1) fail(`the sprint page shows the Next of ${worst} ("${w.next}") ${at.length} times, not once\n${sp.text}`);
  for (const p of pages) {
    if (p.next === w.next) continue;
    if (findLine(sp, p.name, p.next) >= 0) fail(`the sprint page shows the Next of ${p.name} ("${p.next}"), which is not the worst request\n${sp.text}`);
  }
}

check(() => {
  const safe = { name: "a-safe", kind: "safe" }, look = { name: "b-look", kind: "look", coverage: ["- not covered: the colour of the button"] };
  const blocked = { name: "c-blocked", kind: "blocked", missing: "a world service that only the owner can give" };
  oneNext([safe, look, blocked, { name: "d-tamper", kind: "tamper" }], "d-tamper");
  oneNext([safe, look, blocked], "c-blocked");
  oneNext([safe, look], "b-look");
  oneNext([safe, { name: "e-safe", kind: "safe" }], "a-safe");
  return "The sprint page shows one Next, the Next of its worst request word for word, and not the Next of the others.";
});
