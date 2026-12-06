// level: surface
// Real surface: `onus verify` on two fixture repositories. In A, each of the 2 checks is at `structure`; in B,
// one is at `surface` and one at `structure`. The first part of the evidence of A (the lines before the first
// `## ` heading) must have a line that says each check is a structure check (a line with "structure" and "all",
// "each", "every" or "only", other than the counts line), and the first part of B must have no such line.
import { check, fail, fixture, firstPart, repo, shCheck } from "./lib.mjs";

const SAYS = /^(?=.*\bstructure\b)(?=.*\b(all|each|every|only)\b).*$/gim;

function evidenceWith(levels) {
  const f = repo();
  levels.forEach((level, i) => f.put(`acceptance/s1/${i + 1}-c.sh`, shCheck(`word${i + 1}`, level)));
  const l = f.onus("lock", "s1");
  if (l.code !== 0) fixture(`onus lock s1 at levels ${levels.join(", ")} gave exit ${l.code}: ${l.all}`);
  f.commit("plan: s1", "acceptance");
  f.put("app.txt", levels.map((_, i) => `word${i + 1}`).join(" ") + "\n");
  f.commit("work");
  const v = f.verify();
  if (v.code !== 0) fixture(`onus verify at levels ${levels.join(", ")} gave exit ${v.code}, "${v.last}"`);
  return firstPart(v.evidence);
}

check(() => {
  const a = evidenceWith(["structure", "structure"]);
  const b = evidenceWith(["surface", "structure"]);
  const inA = (a.match(SAYS) ?? []).filter((x) => !/stated by the author/i.test(x));
  const inB = (b.match(SAYS) ?? []).filter((x) => !/stated by the author/i.test(x));
  if (!inA.length) fail(`the first part of the evidence, with each check at structure, has no line that says each check is a structure check:\n${a}`);
  if (inB.length) fail(`the first part of the evidence with a surface check says each check is a structure check: ${inB.join(" | ")}`);
  return `with each check at structure, the first part of the evidence says so: ${inA[0].trim()}`;
});
