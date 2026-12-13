// The split skill exists, is model-invocable, has name: split, a description that says when to use it (a requirement
// or issue larger than one sprint, or a person asks to split work), and is at most 100 lines (replaces 1-skill-file.mjs).
import { text, fail, FILE } from "./skill.mjs";

const fm = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? fail(`${FILE} has no frontmatter`);
if (!/^name: split$/m.test(fm)) fail("the frontmatter has no line name: split");
if (/disable-model-invocation:\s*true/.test(fm)) fail("the skill is not model-invocable: disable-model-invocation is true");
const d = /^description: (.+)$/m.exec(fm)?.[1] ?? fail("the frontmatter has no description");
if (!/larger than one sprint|more than one sprint/i.test(d)) fail(`the description does not say "larger than one sprint": ${d}`);
if (!/\bissue\b/i.test(d) || !/\brequirement\b/i.test(d)) fail(`the description does not name a requirement and an issue: ${d}`);
if (!/asks? to split/i.test(d)) fail(`the description does not say when a person asks to split work: ${d}`);
const n = text.trimEnd().split("\n").length;
if (n > 100) fail(`${FILE} has ${n} lines; 100 is the limit`);
console.log(`The split skill is model-invocable, named split, says when to use it, and has ${n} lines.`);
