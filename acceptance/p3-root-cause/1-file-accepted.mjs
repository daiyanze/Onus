// Criterion 1: skills/onus/approaches/root-cause.md has the five parts of an
// approach (When, Steps, Proof, Do not, Source), each once and in this
// order, and 60 lines at most. `onus workflow` run on it at the root
// accepts it as an approach (exit 0). A project can use it: in a temporary
// project, `onus lock <sprint> --approach root-cause` is accepted, and
// LOCK.json and the evidence of `onus verify` name the approach.
import { FILE, NAME, PARTS, ROOT, approach, check, fail, fixture, lines, onus, project, short } from "./lib.mjs";

const CHECK = 'import { existsSync } from "node:fs";\nif (!existsSync("done.txt")) { console.error("no done.txt"); process.exit(1); }\nconsole.log("done.txt is there");\n';
/** Lock a sprint of a temporary project with an approach, do the work, verify. `stop` ends the check when a step fails. */
function use(name, stop) {
  const p = project();
  p.put("acceptance/s/REQUEST.md", "Write the file done.txt.\n");
  p.put("acceptance/s/1-done.mjs", CHECK);
  const lock = p.onus("lock", "s", "--no-tests", "--approach", name);
  if (lock.code !== 0) stop(`\`onus lock s --no-tests --approach ${name}\` in a project: wanted exit 0, got ${short(lock)}`);
  const lockText = p.get("acceptance/s/LOCK.json") ?? "";
  p.commit("plan");
  p.put("done.txt", "done\n");
  p.commit("work");
  const v = p.onus("verify", "s");
  if (v.code !== 0) stop(`\`onus verify s\` after the work, locked with --approach ${name}: wanted exit 0, got ${short(v)}`);
  const evidence = p.get("evidence/s.md") ?? "";
  if (!lockText.includes(name)) stop(`LOCK.json of a sprint locked with --approach ${name} does not name it`);
  if (!evidence.includes(name)) stop(`the evidence of a sprint locked with --approach ${name} does not name it`);
}

check(() => {
  // Before this sprint: the shipped approach passes, and a project can lock with it.
  const before = onus(ROOT, "workflow", "skills/onus/approaches/text-to-checks.md");
  if (before.code !== 0) fixture(`onus workflow on the shipped text-to-checks.md gave ${short(before)}, not exit 0`);
  use("text-to-checks", fixture);

  const { text } = approach();
  const heads = text.split("\n").filter((r) => /^##\s/.test(r)).map((r) => r.replace(/^##\s+/, "").trim());
  if (heads.join(" | ") !== PARTS.join(" | ")) fail(`the \`##\` parts of ${FILE} are "${heads.join(", ")}"; wanted "${PARTS.join(", ")}", each once and in this order`);
  if (lines(text) > 60) fail(`${FILE} has ${lines(text)} lines; 60 at most`);

  const r = onus(ROOT, "workflow", FILE);
  if (r.code !== 0) fail(`wanted exit 0 from \`onus workflow ${FILE}\`, got ${short(r)}`);
  if (!/^approach: ok\b/m.test(r.text)) fail(`\`onus workflow ${FILE}\` did not judge the file as an approach: got ${short(r)}`);
  use(NAME, fail);
  return `${FILE} has the five parts (${PARTS.join(", ")}) in order and ${lines(text)} lines (60 at most); \`onus workflow\` accepts it as an approach (exit 0); a project locks with --approach ${NAME}, and LOCK.json and the evidence name it`;
});
