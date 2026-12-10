// level: surface
// A request with no page (item 1, step 5) is worst of all, and its one line is the result line: in a fixture with a
// tamper request and a request with no evidence file, and in one with a safe request and a failed one, the first
// line (not a heading) of `onus brief --sprint` (stdout or stderr) holds the one line that `onus brief <sprint>` prints for that
// request.
import { check, fail, fixture, norm, sprintRepo } from "./lib.mjs";

function worstIsNoPage(reqs, none) {
  const f = sprintRepo({ requests: reqs });
  const q = f.request(none);
  if (q.page) fixture(`${none} has a page`);
  const core = norm(q.one.replace(/^onus: /, "").replace(/^brief: /, ""));
  const r = f.onus("brief", "--sprint");
  const first = r.all.split("\n").find((l) => l.trim() && !l.trim().startsWith("#") && !/^[\s\-*_=#`>|~]*$/.test(l)) ?? "";
  if (!norm(first).includes(core)) fail(`the first line of the sprint page is "${first}"; wanted the one line of ${none}: ${q.one}`);
}

check(() => {
  worstIsNoPage([{ name: "t-tamper", kind: "tamper" }, { name: "n-none", kind: "safe", verify: false }], "n-none");
  worstIsNoPage([{ name: "p-safe", kind: "safe" }, { name: "f-fail", kind: "fail" }], "f-fail");
  return "A request with no page is worse than tamper: its one line is the result line of the sprint page.";
});
