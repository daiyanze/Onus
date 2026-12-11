// level: structure
// The page of the core: skills/onus/SKILL.md has 80 lines at most, names `onus lock`, the plan commit, `onus verify`
// and `--void`, tells no step to an author or a writer and names no file `writer.md`, and names the skill `lead` one
// time or more as the option.
import { fail, read } from "./lib.mjs";
const text = read("skills/onus/SKILL.md") ?? fail("no skills/onus/SKILL.md");
const n = text.trimEnd().split("\n").length;
if (n > 80) fail(`skills/onus/SKILL.md has ${n} lines; 80 at most`);
for (const [name, re] of [["onus lock", /onus lock/], ["the plan commit", /plan commit/], ["onus verify", /onus verify/], ["--void", /--void/], ["COVERAGE.md", /COVERAGE\.md/], ["the skill lead", /`\/?lead`/]]) if (!re.test(text)) fail(`skills/onus/SKILL.md does not name ${name}`);
const body = text.replace(/^---[\s\S]*?---\n/, "");
if (/writer\.md/.test(body)) fail("skills/onus/SKILL.md names writer.md");
if (/^\d+\. \*\*(Author|Writer)\.?\*\*/m.test(body)) fail("skills/onus/SKILL.md has a step Author or Writer");
if (/Start a subagent/i.test(body)) fail("skills/onus/SKILL.md tells the session to start a subagent");
console.log(`skills/onus/SKILL.md is the page of the core: ${n} lines, lock, plan commit, verify and --void, no author or writer step.`);
