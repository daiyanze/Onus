// level: surface
// The requests are the ones whose acceptance/<sprint>/LOCK.json the branch adds against the base; the base is
// `main` when --base is not given. Fixture: `main` holds a locked request of its own (never verified, so it has no
// page); branch `work` adds r1-first, then (branch `mid` here) r2-look and r3-last. `onus brief --sprint` shows the
// three requests and not the one of main; `onus brief --sprint --base mid` shows r2-look and r3-last only.
import { FORMS, check, fail, hasRequestLines, hasResult, sprintRepo } from "./lib.mjs";

check(() => {
  const f = sprintRepo({
    base: [{ name: "old-base" }],
    requests: [{ name: "r1-first", kind: "safe" }, { name: "r2-look", kind: "look", coverage: ["- not covered: a", "- not verified: b"] }, { name: "r3-last", kind: "safe" }],
    marks: { mid: 1 },
  });
  const reqs = ["r1-first", "r2-look", "r3-last"].map((s) => f.request(s));
  let sp = f.sprint();
  hasResult(sp, FORMS.look(2), 3);
  hasRequestLines(sp, reqs);
  if (sp.lines.some((l) => l.includes("old-base"))) fail(`with the base main, the sprint page names old-base, a request of main\n${sp.text}`);
  sp = f.sprint("--base", "mid");
  hasResult(sp, FORMS.look(2), 2);
  hasRequestLines(sp, reqs.slice(1));
  if (sp.lines.some((l) => l.includes("r1-first") || l.includes("old-base"))) fail(`with --base mid, the sprint page names a request that the branch does not add against mid\n${sp.text}`);
  return "The sprint page shows the requests that the branch adds against main, or against the --base ref when given, and no other.";
});
