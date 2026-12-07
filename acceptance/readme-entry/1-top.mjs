// level: structure
// Criterion 1, in README.md and README.zh-CN.md. The top is the lines before the first "## " heading, as a reader
// sees them (no tag, no badge, a link as its text).
// - It keeps the two lines "Proof of done for coding agents." and "The burden of proof is on the agent."
//   (README.zh-CN.md: these, or its two lines of the base: "给 coding agent 的“完成”举证。" and "举证责任在 agent。").
// - It links to the other language (README.md to README.zh-CN.md, and back).
// - It has prose after the two lines: 30 words or more (README.zh-CN.md: 40 Han characters or more), with the word
//   "evidence" (证据): what the user gets. Only a person can judge that it says what Onus is and the problem.
// - It has none of the internal words, in any case, as a word of its own: author, writer, lead, sprint, lock
//   (locks, locked, locking), plan commit, tamper, gate. README.zh-CN.md: the same, and the words that the base
//   README.zh-CN.md uses for them: 出题人, 作者, 写手, 锁定, 计划提交, 篡改, 门禁, 冲刺.
import { EN, FILES, ZH, fail, flat, han, links, ok, plain, read, resolve, top, unfenced, words } from "./lib.mjs";

const LINES = { [EN]: [["Proof of done for coding agents.", "The burden of proof is on the agent."]], [ZH]: [["Proof of done for coding agents.", "The burden of proof is on the agent."], ["给 coding agent 的“完成”举证。", "举证责任在 agent。"]] };
const INTERNAL = /(?<![\p{L}\p{N}_-])(authors?|writers?|leads?|sprints?|lock(?:s|ed|ing)?|plan[\s-]+commits?|tamper(?:s|ed|ing)?|gate[sd]?)(?![\p{L}\p{N}_-])/giu;
const INTERNAL_ZH = /出题人|作者|写手|锁定|计划提交|篡改|门禁|冲刺/g;

const problems = [];
for (const file of FILES) {
  const p = (m) => problems.push(`${file}: ${m}`);
  const head = top(read(file));
  const seen = flat(plain(unfenced(head)));
  const pair = LINES[file].find((l) => l.every((x) => seen.includes(x)));
  if (!pair) p(`the top does not keep the two lines "${LINES[file][0].join('" and "')}"`);
  const other = file === EN ? ZH : EN;
  if (!links(head).some((l) => { const r = resolve(file, l.target); return r.kind === "file" && r.path === other; })) p(`the top has no link to ${other}`);
  let rest = seen;
  for (const x of pair || []) rest = rest.replace(x, " ");
  const size = file === EN ? words(rest) : han(rest);
  const min = file === EN ? 30 : 40;
  if (size < min) p(`the top has ${size} ${file === EN ? "words" : "Han characters"} beside the two lines; it does not say in plain words what Onus is, the problem and what the user gets (${min} or more)`);
  if (!(file === EN ? /\bevidence\b/i : /证据/).test(rest)) p(`the top does not say what the user gets (no word "${file === EN ? "evidence" : "证据"}")`);
  const found = new Set([...seen.matchAll(INTERNAL)].map((m) => m[1].toLowerCase()));
  if (file === ZH) for (const m of seen.matchAll(INTERNAL_ZH)) found.add(m[0]);
  if (found.size) p(`the top uses the internal word${found.size > 1 ? "s" : ""} ${[...found].join(", ")}`);
}
if (problems.length) fail(problems.join("; "));
ok("the top of each README keeps the two lines, links to the other language, says in prose what the user gets (evidence), and uses none of the internal words author, writer, lead, sprint, lock, plan commit, tamper, gate");
