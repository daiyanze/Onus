// The checks skill (skills/checks/SKILL.md), step 2: `onus report` copies the `test` and `none` lines of COVERAGE.md into the PR
// ("What no check proves"); no sentence asks the agent to copy them.
import { existsSync, readFileSync } from "node:fs";

const FILE = "skills/checks/SKILL.md";
const fail = (line) => { console.log(line); process.exit(1); };
const text = (existsSync(FILE) ? readFileSync(FILE, "utf8") : fail(`no ${FILE}`)).replace(/\s+/g, " ");
const step = /## 2\. Give each requirement a kind(.*?)## 3\./.exec(text)?.[1] ?? fail(`${FILE}: no step "2. Give each requirement a kind" before step 3`);
const says = step.split(/(?<=\.)\s+/).find((s) => /`onus report`/.test(s) && /\bcop(y|ies)\b/i.test(s) && /`test`/.test(s) && /`none`/.test(s) && /\bPR\b/.test(s));
if (!says) fail(`${FILE}: step 2 has no sentence that says \`onus report\` copies the \`test\` and \`none\` lines into the PR`);
const asks = text.split(/(?<=\.)\s+/).find((s) => /^(Copy|Paste)\b|\byou (copy|paste)\b|\bcopy them\b/i.test(s) && !/`onus report`/.test(s));
if (asks) fail(`${FILE}: a sentence still asks the agent to copy the lines: ${asks.trim()}`);
console.log("The checks skill says that onus report copies the test and none lines of COVERAGE.md into the PR; it asks no copy of the agent.");
