// The "Setup" section names the status as GitHub shows it: onus / verify.
import { fail, setupSection } from "./setup-section.mjs";

const { text } = setupSection();
if (!/\bonus \/ verify\b/.test(text)) fail('the "Setup" section does not name the status "onus / verify"');
console.log('PASS: the README "Setup" section names the status "onus / verify"');
