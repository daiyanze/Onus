// Criterion (point 2): the lead gives the writer paths, not text: the
// request, acceptance/<sprint>/, the workflow file, the approach file, the
// brief (writer.md). The lead reads the index line of an approach and does not
// open the approach file. Read in the steps of skills/onus/SKILL.md.
import { SKILL, fail, find, leadSteps, ok, sentences, writerSteps } from "./lib.mjs";

const w = writerSteps();
const give = find(w, [
  ["paths", /\bpaths?\b/i],
  ["the request", /\brequest\b/i],
  ["acceptance/<sprint>/", /acceptance\/<sprint>\/?/],
  ["the workflow file", /\bworkflow\b/i],
  ["the approach file", /\bapproach\b/i],
  ["the brief, writer.md", /writer\.md/],
]);
if (give.missing.length) fail(`the step of ${SKILL} that starts the writer does not give it these paths: ${give.missing.join("; ")}`);
if (/word for word|verbatim/i.test(give.unit)) fail(`the step of ${SKILL} that starts the writer gives text word for word, not paths: "${give.unit.slice(0, 100)}..."`);

const { list } = leadSteps();
const said = sentences(list);
const opens = said.find((x) => /(^|[:;]\s*)open\b/i.test(x) && /\bapproach|\bfile\b/i.test(x) && !/\bwriter\b/i.test(x));
if (opens) fail(`a step of ${SKILL} still tells the lead to open the approach file: "${opens.slice(0, 120)}"`);
const index = said.find((x) => /\bindex\b/i.test(x) && /\bline\b/i.test(x) && (/\b(not|never|no)\b[^.]*\bopen/i.test(x) || /\bwriter\b[^.]*\bopens?\b/i.test(x)));
if (!index) fail(`no sentence of the steps of ${SKILL} says the lead reads the index line of an approach and does not open the file (or that the writer opens it)`);
ok(`the step of ${SKILL} that starts the writer gives paths (request, acceptance/<sprint>/, workflow, approach, writer.md), and the lead reads only the index line: "${index.slice(0, 90)}"`);
