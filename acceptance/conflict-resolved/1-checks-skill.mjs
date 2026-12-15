// The checks skill: a pair of requirements that the request itself decides ("unless", "except", "takes precedence", or an
// example that shows the result) is not a conflict: follow the request. The pair goes in COVERAGE.md as
// `- resolved: R<a> vs R<b>: "<the request's own words>"`, and its checks are written as the request says.
import { fail, skill } from "./skill.mjs";

const t = skill("checks");
const line = '`- resolved: R<a> vs R<b>: "<the request\'s own words>"`';
const at = t.indexOf(line);
if (at < 0) fail(`the checks skill does not give the line ${line}`);
const from = t.lastIndexOf("## ", at), to = t.indexOf("## ", at);
const sec = t.slice(Math.max(0, from), to < 0 ? undefined : to);
const need = (what, re) => { if (!re.test(sec)) fail(`the checks skill does not say, where it gives the resolved line: ${what}`); };
need("the line goes in COVERAGE.md", /COVERAGE\.md/);
for (const w of ["unless", "except", "takes precedence"]) need(`a request that says "${w}" decides the pair`, new RegExp(`['"\`]${w}['"\`]`, "i"));
need("an example of the request that shows the result decides the pair", /example[^.]*shows the result/i);
need("such a pair is not a conflict: follow the request", /not a conflict[^.]*follow the request/i);
need("write the checks as the request says", /checks?[^.]*as the request says/i);
console.log("The checks skill writes a pair that the request decides as a resolved line in COVERAGE.md, with checks as the request says.");
