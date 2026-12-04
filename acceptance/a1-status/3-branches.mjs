// The "Setup" section names the branches the setting covers: the sprint branches and main.
// Both must be named in one paragraph (or one list) of the text outside the code blocks.
import { fail, setupSection } from "./setup-section.mjs";

const { prose } = setupSection();
const both = prose.split(/\n\s*\n/).some((p) => /sprint/i.test(p) && /(?<![@\w])main\b/.test(p));
if (!both) fail('the "Setup" section does not name, in one paragraph or list, the branches covered: the sprint branches and main');
console.log('PASS: the README "Setup" section names the branches covered: the sprint branches and main');
