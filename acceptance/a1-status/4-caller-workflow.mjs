// The "Setup" section shows the caller workflow a project adds: a file under .github/workflows/,
// on pull_request_target, with a job named onus that uses the reusable onus-verify.yml.
import { fail, setupSection } from "./setup-section.mjs";

const { text, blocks } = setupSection();
if (!/\.github\/workflows\/[\w.-]+\.ya?ml/.test(text.replace(/daiyanze\/Onus\/\.github\/workflows\/\S*/g, "")))
  fail('the "Setup" section does not name the file under .github/workflows/ that the project adds');
const block = blocks.find((b) => /uses:\s*["']?daiyanze\/Onus\/\.github\/workflows\/onus-verify\.yml@\S+/.test(b));
if (!block) fail('no code block in the "Setup" section has "uses: daiyanze/Onus/.github/workflows/onus-verify.yml@<ref>"');
if (!/\bpull_request_target\b/.test(block)) fail("the caller workflow shown does not run on pull_request_target");
if (!/^jobs:\s*\n(?:.*\n)*?\s+onus:\s*$/m.test(block)) fail('the caller workflow shown has no job named "onus" (the status would not be "onus / verify")');
console.log("PASS: the README \"Setup\" section shows the caller workflow: on pull_request_target, job onus, uses daiyanze/Onus/.github/workflows/onus-verify.yml");
