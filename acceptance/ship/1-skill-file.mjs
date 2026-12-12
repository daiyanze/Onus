// The ship skill exists, is model-invocable (no disable-model-invocation), has name: ship, a one-sentence description
// that says when to use it (after `onus verify` passes, to a merged PR), and is short (about 80 lines).
import { text, fail, FILE } from "./skill.mjs";

const fm = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? fail(`${FILE} has no frontmatter`);
if (!/^name: ship$/m.test(fm)) fail("the frontmatter has no line name: ship");
if (/disable-model-invocation:\s*true/.test(fm)) fail("the skill is not model-invocable: disable-model-invocation is true");
const d = /^description: (.+)$/m.exec(fm)?.[1] ?? fail("the frontmatter has no description");
if (!/onus verify/.test(d) || !/pass/i.test(d)) fail(`the description does not say "when onus verify passes": ${d}`);
if (!/\bmerge/i.test(d) || !/\bPR\b/.test(d)) fail(`the description does not name the merged PR: ${d}`);
if (!/\buse\b/i.test(d)) fail(`the description does not say when to use it: ${d}`);
const n = text.trimEnd().split("\n").length;
if (n > 85) fail(`${FILE} has ${n} lines; about 80 is the limit`);
console.log(`The ship skill is model-invocable, named ship, says when to use it, and has ${n} lines.`);
