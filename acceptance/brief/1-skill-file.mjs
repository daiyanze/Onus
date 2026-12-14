// The brief skill exists: name brief, manual only (disable-model-invocation: true), a description that says /brief,
// the pstack notice (in-your-own-words, reframe, sharpen; MIT, Lauren Tan), its LICENSE, and at most 100 lines.
import { read, fail, SKILL } from "./doc.mjs";

const text = read(SKILL);
const fm = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? fail(`${SKILL} has no frontmatter`);
if (!/^name: brief$/m.test(fm)) fail("the frontmatter has no line name: brief");
if (!/^disable-model-invocation:\s*true$/m.test(fm)) fail("the frontmatter has no disable-model-invocation: true (the person starts /brief)");
const d = /^description: (.+)$/m.exec(fm)?.[1] ?? fail("the frontmatter has no description");
if (!/\/brief/.test(d)) fail(`the description does not say /brief: ${d}`);
if (!/pstack[^\n]*in-your-own-words[^\n]*reframe[^\n]*sharpen[^\n]*MIT[^\n]*Lauren Tan/i.test(text)) fail("no notice on one line: adapted from pstack's in-your-own-words, reframe and sharpen (MIT, Lauren Tan)");
if (!/Copyright \(c\) 2026 Lauren Tan/.test(read("skills/brief/LICENSE"))) fail("skills/brief/LICENSE is not the MIT license of Lauren Tan");
const n = text.trimEnd().split("\n").length;
if (n > 100) fail(`${SKILL} has ${n} lines; 100 is the limit`);
console.log("The brief skill is manual (/brief), has the pstack notice and license, and is at most 100 lines.");
