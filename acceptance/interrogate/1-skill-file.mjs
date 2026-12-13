// The interrogate skill exists, is named interrogate, is model-invocable, says when to use it, carries the pstack notice
// and its MIT license (Lauren Tan), needs no arena or in-your-own-words skill, and is short (about 70 lines).
import { read, fail, SKILL } from "./doc.mjs";

const text = read(SKILL);
const fm = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? fail(`${SKILL} has no frontmatter`);
if (!/^name: interrogate$/m.test(fm)) fail("the frontmatter has no line name: interrogate");
if (/disable-model-invocation:\s*true/.test(fm)) fail("the skill is not model-invocable: ship and auto run it");
const d = /^description: (.+)$/m.exec(fm)?.[1] ?? fail("the frontmatter has no description");
if (!/verify/i.test(d) || !/merge/i.test(d)) fail(`the description does not say: after onus verify, before merge: ${d}`);
if (!/Adapted from pstack's interrogate skill[^>]*MIT[^>]*Lauren Tan/.test(text)) fail("no notice: Adapted from pstack's interrogate skill (MIT, Lauren Tan)");
const lic = read("skills/interrogate/LICENSE");
if (!/MIT License/.test(lic) || !/Copyright \(c\) 2026 Lauren Tan/.test(lic)) fail("skills/interrogate/LICENSE is not the MIT license of Lauren Tan");
if (/\barena\b|in-your-own-words/i.test(text)) fail("the skill still needs the arena or in-your-own-words skill");
const n = text.trimEnd().split("\n").length;
if (n > 75) fail(`${SKILL} has ${n} lines; about 70 is the limit`);
console.log("The interrogate skill is model-invocable, says when to use it, has the pstack notice and license, and is short.");
