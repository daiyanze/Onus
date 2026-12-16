// The checks skill, in the paragraph that gives the resolved line (a pair that the request decides): a requirement that names
// an input (a request, a flag, a value) decides that input over one that covers it only in general words ('every', 'all',
// 'any'): the request asked for that exception. Write a resolved line that quotes the named input, and follow the specific
// requirement. It is still a conflict when both name the same input, or both cover it only in general words.
import { fail, flat, raw } from "./skill.mjs";

const line = '`- resolved: R<a> vs R<b>: "<the request\'s own words>"`';
const para = raw("checks").split(/\n\s*\n/).map(flat).find((p) => p.includes(line));
if (!para) fail(`the checks skill has no paragraph that gives the line ${line}`);
const need = (what, re) => { if (!re.test(para)) fail(`the checks skill, where it gives the resolved line, does not say: ${what}`); };
need("a requirement that names an input (a request, a flag, a value) decides that input", /a requirement that names an input \(a request, a flag, a value\) decides that input/i);
need("over one that covers it only in general words ('every', 'all', 'any')", /over (?:one|a requirement) that covers it only in general words \('every', 'all', 'any'\)/i);
need("the request asked for that exception", /the request asked for that exception/i);
need("the resolved line quotes the named input", /resolved:[^.]*quot\w* the named input|quot\w* the named input[^.]*resolved:/i);
need("follow the specific requirement", /follow the specific requirement/i);
need("it is still a conflict when both requirements name the same input", /still a conflict when both (?:requirements )?name the same input/i);
need("or both cover it only in general words", /or both cover it only in general words/i);
console.log("The checks skill resolves a named input over general words, and keeps a conflict when both name it or neither does.");
