// level: structure
// The plan says it: the part `## Revision 13` of docs/plans/assurance-layer.md, in its "Item 2" part, is changed
// since the base of the sprint (see span() in lib.mjs) and has a line that says the work-state test (item 1, step 5)
// is not made for each request in `--sprint` (a loose match: "work state" or "work-state", a "not", and "request"
// in one numbered step).
import { check, fail, span } from "./lib.mjs";

const item2 = (t) => /^### Item 2\b[\s\S]*?(?=^### |^## |(?![\s\S]))/m.exec(/^## Revision 13\b[\s\S]*?(?=^## (?!#)|(?![\s\S]))/m.exec(t ?? "")?.[0] ?? "")?.[0] ?? "";

check(() => {
  const s = span();
  const now = item2(s.at("docs/plans/assurance-layer.md")), then = item2(s.was("docs/plans/assurance-layer.md"));
  if (!now) fail("docs/plans/assurance-layer.md has no part \"### Item 2\" under \"## Revision 13\"");
  if (now === then) fail(`revision 13, item 2, of docs/plans/assurance-layer.md is not changed since ${s.base}`);
  const steps = now.split(/\n(?=\d+\. )/);
  const says = steps.find((st) => /work[ -]state/i.test(st) && /\bnot\b/i.test(st) && /request/i.test(st) && !then.includes(st.trim()));
  if (!says) fail("no new step of revision 13, item 2, says the work-state test is not made for each request in --sprint");
  return "Revision 13, item 2, of the plan has a step that says --sprint does not make the work-state test for each request.";
});
