// level: surface
// The result line of `onus brief --sprint` is the form of the worst request, word for word, with the count of
// requests; the order from worst is tamper, blocked, look first, safe to merge; for look first, N is the sum of the
// "Look at these" lines of all requests. Four fixture sprint branches, each with requests made real by `onus lock`
// and `onus verify`: {tamper, blocked, look, safe}, {blocked, look, safe}, {look 2, look 1, safe}, {safe, safe}.
import { FORMS, check, hasResult, sprintRepo } from "./lib.mjs";

const cov = (n, tag) => Array.from({ length: n }, (_, i) => `- not covered: ${tag} sentence ${i + 1}`);

check(() => {
  let f = sprintRepo({ requests: [
    { name: "a-safe", kind: "safe" }, { name: "b-look", kind: "look", coverage: cov(2, "b") },
    { name: "c-blocked", kind: "blocked" }, { name: "d-tamper", kind: "tamper" },
  ] });
  hasResult(f.sprint(), FORMS.tamper, 4);
  f = sprintRepo({ requests: [
    { name: "a-safe", kind: "safe" }, { name: "b-look", kind: "look", coverage: cov(2, "b") }, { name: "c-blocked", kind: "blocked" },
  ] });
  hasResult(f.sprint(), FORMS.blocked, 3);
  f = sprintRepo({ requests: [
    { name: "a-look", kind: "look", coverage: cov(2, "a") }, { name: "b-safe", kind: "safe" }, { name: "c-look", kind: "look", coverage: cov(1, "c") },
  ] });
  hasResult(f.sprint(), FORMS.look(3), 3);
  f = sprintRepo({ requests: [{ name: "a-safe", kind: "safe" }, { name: "b-safe", kind: "safe" }] });
  hasResult(f.sprint(), FORMS.safe, 2);
  return "The sprint page starts with the form of its worst request (tamper, then blocked, then look first, then safe) and the count of requests; look first counts all their lines.";
});
