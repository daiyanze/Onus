// Criterion 1: an approach file can have one optional line,
// `Uses: <name>, <name>`, with 2 names at most. In a temporary project
// whose index (`.onus/approaches/INDEX.md`) names five approaches, each
// with a file and no `Uses` line of its own, `onus workflow` passes
// (exit 0) an approach with no `Uses` line, with one name and with two
// names, and refuses (exit not 0) one with three names; the three names
// are all in the index, and the output names the limit.
import { DIR, approach, check, index, passes, project, refused, today } from "./lib.mjs";

check(() => {
  today();
  const leaves = ["alpha", "bravo", "charlie"];
  const tops = { none: null, one: "alpha", two: "alpha, bravo", three: "alpha, bravo, charlie" };
  const p = project({
    [`${DIR}/INDEX.md`]: index([...leaves, ...Object.keys(tops)]),
    ...Object.fromEntries(leaves.map((n) => [`${DIR}/${n}.md`, approach(n)])),
    ...Object.fromEntries(Object.entries(tops).map(([n, uses]) => [`${DIR}/${n}.md`, approach(n, uses)])),
  });
  passes(p, `${DIR}/none.md`, "an approach with no Uses line");
  passes(p, `${DIR}/one.md`, "an approach with `Uses: alpha`, a name in the index");
  passes(p, `${DIR}/two.md`, "an approach with `Uses: alpha, bravo`, two names in the index");
  refused(p, `${DIR}/three.md`, "an approach with `Uses: alpha, bravo, charlie`, three names in the index", /\b[23]\b|\btwo\b|\bthree\b|\bmost\b|\bmany\b|\bmore\b/i, "2 names at most");
  return "onus workflow passes an approach with no Uses line, with 1 name and with 2 names (exit 0), and refuses one with 3 names that are all in the index, with output that names the limit";
});
