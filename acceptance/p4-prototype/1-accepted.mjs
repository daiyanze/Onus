// Criterion 1: skills/onus/approaches/prototype.md has the five parts of
// an approach (When, Steps, Proof, Do not, Source), each with text, and 60
// lines at most. `onus workflow` run on it at the root accepts it (exit 0,
// and it is judged as an approach). In a temporary project,
// `onus lock <sprint> --approach investigate` takes it as a shipped
// approach and writes its name in LOCK.json.
import { FILE, NAME, PARTS, ROOT, approach, check, fail, fixture, lines, onus, project, short, today } from "./lib.mjs";

check(() => {
  today();
  const { text } = approach(...PARTS);
  if (lines(text) > 60) fail(`${FILE} has ${lines(text)} lines; 60 at most`);
  const r = onus(ROOT, "workflow", FILE);
  if (r.code !== 0) fail(`wanted exit 0 from \`onus workflow ${FILE}\`, got ${short(r)}`);
  if (!/^approach: ok\b/m.test(r.text)) fail(`\`onus workflow ${FILE}\` did not judge it as an approach: got ${short(r)}`);

  const p = project();
  for (const sprint of ["known", "choose"]) {
    p.put(`acceptance/${sprint}/REQUEST.md`, "Which of two cache shapes is smaller?\n");
    p.put(`acceptance/${sprint}/1-finding.sh`, "echo 'no finding yet'\nexit 1\n");
  }
  const known = p.onus("lock", "known", "--no-tests", "--approach", "text-to-checks");
  if (known.code !== 0) fixture(`onus lock --approach text-to-checks in a new project gave ${short(known)}, not exit 0`);
  const l = p.onus("lock", "choose", "--no-tests", "--approach", NAME);
  if (l.code !== 0) fail(`wanted exit 0 from \`onus lock choose --no-tests --approach ${NAME}\` in a new project, got ${short(l)}`);
  const named = JSON.parse(p.read("acceptance/choose/LOCK.json")).approach;
  if (named !== NAME) fail(`LOCK.json of the locked sprint names the approach ${JSON.stringify(named)}; wanted "${NAME}"`);
  return `${FILE} has the five parts (${PARTS.join(", ")}) and ${lines(text)} lines (60 at most); \`onus workflow\` accepts it as an approach (exit 0), and \`onus lock --approach ${NAME}\` takes it in a new project`;
});
