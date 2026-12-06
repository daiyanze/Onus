// level: surface
// Real surface: the evidence of `onus verify` on two fixture repositories. In the first, each of the two checks
// states `structure`: the first part of the evidence (the lines before its first "## " heading) has a line that
// says each check is a structure check. In the second, one check states `surface` and one `structure`: its first
// part has no such line. Next to the result line of the first, the count is 2 for structure.
import { check, fail, fixture, firstPart, givesCount, nearResult, worked } from "./lib.mjs";

const ALL = /\b(each|every|all)\b[^\n]{0,20}\bchecks?\b[^\n]*\bstructure\b|\bonly\b[^\n]{0,30}\bstructure\b|\bstructure\b[^\n]{0,30}\bonly\b|\bstructure\b[^\n]{0,20}\b(each|every|all)\b/i;

check(() => {
  const all = worked({ "1-a.sh": ["alpha", "structure"], "2-b.sh": ["bravo", "structure"] }).verify();
  if (all.code !== 0 || !all.evidence) fixture(`onus verify of two passing structure checks gave exit ${all.code}: ${all.last}`);
  const mixed = worked({ "1-a.sh": ["alpha", "surface"], "2-b.sh": ["bravo", "structure"] }).verify();
  if (mixed.code !== 0 || !mixed.evidence) fixture(`onus verify of a surface and a structure check gave exit ${mixed.code}: ${mixed.last}`);
  const head = firstPart(all.evidence);
  const says = head.find((l) => ALL.test(l));
  if (!says) fail(`each check states structure, but the first part of the evidence does not say so. First part: ${head.filter((l) => l.trim()).join(" / ")}`);
  if (!nearResult(all.evidence).some((l) => givesCount(l, "structure", 2))) fail(`the evidence of two structure checks does not give 2 for structure next to the result line: ${nearResult(all.evidence).join(" / ")}`);
  const wrong = firstPart(mixed.evidence).find((l) => ALL.test(l));
  if (wrong) fail(`one check states surface, but the first part of the evidence says each check is structure: ${wrong}`);
  return `when each check states structure, the first part of the evidence says so (${says.trim()}), and not when one check states surface`;
});
