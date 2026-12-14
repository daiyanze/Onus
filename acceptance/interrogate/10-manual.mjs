// The interrogate skill is manual only: name interrogate, disable-model-invocation: true, a description that says the person runs /interrogate, the pstack notice and MIT license, short.
import { read, fail, SKILL } from "./doc.mjs";

const text = read(SKILL);
const fm = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? fail(`${SKILL} has no frontmatter`);
if (!/^name: interrogate$/m.test(fm)) fail("the frontmatter has no line name: interrogate");
if (!/^disable-model-invocation:\s*true$/m.test(fm)) fail("the frontmatter has no disable-model-invocation: true (the person starts interrogate)");
const d = /^description: (.+)$/m.exec(fm)?.[1] ?? fail("the frontmatter has no description");
if (!/\/interrogate/.test(d)) fail(`the description does not say the person runs /interrogate: ${d}`);
if (!/Adapted from pstack's interrogate skill[^>]*MIT[^>]*Lauren Tan/.test(text)) fail("no notice: Adapted from pstack's interrogate skill (MIT, Lauren Tan)");
if (!/Copyright \(c\) 2026 Lauren Tan/.test(read("skills/interrogate/LICENSE"))) fail("skills/interrogate/LICENSE is not the MIT license of Lauren Tan");
const n = text.trimEnd().split("\n").length;
if (n > 75) fail(`${SKILL} has ${n} lines; about 70 is the limit`);
console.log("The interrogate skill is manual only (disable-model-invocation: true), says /interrogate, has the notice and license.");
