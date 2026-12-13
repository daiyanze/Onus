// The auto skill exists, has name: auto, is model-invocable, has a one-sentence description that says when to use it
// (a person gives a requirement for auto development, or asks to run the whole flow), and is short (about 110 lines, with the interrogate step).
import { text, fail, FILE } from "./skill.mjs";

const fm = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? fail(`${FILE} has no frontmatter`);
if (!/^name: auto$/m.test(fm)) fail("the frontmatter has no line name: auto");
if (/disable-model-invocation:\s*true/.test(fm)) fail("the skill is not model-invocable: disable-model-invocation is true");
const d = /^description: (.+)$/m.exec(fm)?.[1] ?? fail("the frontmatter has no description");
if (!/requirement/i.test(d) || !/auto/i.test(d)) fail(`the description does not name a requirement for auto development: ${d}`);
if (!/whole flow/i.test(d)) fail(`the description does not say when a person asks to run the whole flow: ${d}`);
const n = text.trimEnd().split("\n").length;
if (n > 110) fail(`${FILE} has ${n} lines; about 110 is the limit`);
console.log("The auto skill is named auto, is model-invocable, says when to use it, and is short.");
