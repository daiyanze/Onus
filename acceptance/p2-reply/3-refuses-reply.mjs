// Criterion 3: `onus workflow <file>` refuses (exit not 0, with output that
// names Reply and the fault) a workflow with no Reply, a Reply of 7 lines,
// a Reply whose result line is second, and a Reply with no result line. The
// same file with a good Reply passes, so the Reply alone is the fault. The
// fixtures are a project's own workflows in a temporary repository.
import { ORDER, RESULT, check, fail, file, project, said, short, today } from "./lib.mjs";

const seven = [RESULT, "- The link to the PR.", "- What no check proves.", "- Each choice, with its reason.", "- What is not done.", "- The next step for the owner.", "- The cost of the run."];
const BAD = [
  ["r1.md", "a workflow with no Reply", file({ order: ORDER.filter((n) => n !== "Reply") }), /\breply\b/i, "Reply"],
  ["r2.md", "a workflow whose Reply has 7 lines", file({ over: { Reply: seven } }), /\breply\b[^]*(\b[67]\b|\blines?\b|long)|(\b[67]\b|\blines?\b|long)[^]*\breply\b/i, "Reply and 6, or the lines"],
  ["r3.md", "a workflow whose Reply has the link first and the result line second", file({ over: { Reply: ["- The link to the PR.", RESULT] } }), /\breply\b[^]*(result|verify|first|start|begin)|(result|verify|first|start|begin)[^]*\breply\b/i, "Reply and the result"],
  ["r4.md", "a workflow whose Reply has no result line", file({ over: { Reply: ["- The link to the PR.", "- Each choice, with its reason."] } }), /\breply\b[^]*(result|verify|first|start|begin)|(result|verify|first|start|begin)[^]*\breply\b/i, "Reply and the result"],
];

check(() => {
  today();
  const p = project();
  const dir = ".onus/workflows";
  p.put(`${dir}/good.md`, file());
  const good = p.workflow(`${dir}/good.md`);
  if (good.code !== 0) fail(`a workflow with a Reply of 2 lines, the result line first: wanted exit 0, got ${short(good)}`);
  const out = [];
  for (const [name, what, text, names, word] of BAD) {
    p.put(`${dir}/${name}`, text);
    const r = p.workflow(`${dir}/${name}`);
    if (r.code === 0) fail(`${what}: wanted an exit that is not 0 from \`onus workflow\`, got ${short(r)}`);
    const t = said(r, p, `${dir}/${name}`);
    if (!names.test(t)) fail(`${what}: no line of the output names the fault (${word}): got ${short(r)}`);
    out.push([what, t]);
  }
  // No Reply, a long Reply and a Reply with the result second are three faults: three outputs.
  for (const [i, [what, t]] of out.slice(0, 3).entries()) {
    const twin = out.slice(0, i).find(([, x]) => x === t);
    if (twin) fail(`${twin[0]} and ${what} give the same output, so it does not name the fault: "${t}"`);
  }
  return "onus workflow passes a workflow whose Reply starts with the result line, and refuses (exit not 0, the fault named) one with no Reply, one with a Reply of 7 lines, one with the result line second, and one with no result line";
});
