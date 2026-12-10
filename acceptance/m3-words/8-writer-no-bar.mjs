// level: structure
// Finding: revision 13, "Where the writer records a choice", says "The fields are cut at ` | `. A field holds no ` | `."
// writer.md shows the form of a line but does not tell the writer that a field holds no " | ". A writer who quotes the
// form in a choice (as evidence/m3-plan/decided.md line 4 does) makes a line that `onus brief` cannot read.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(process.env.ONUS_ROOT || process.cwd());
const text = readFileSync(join(ROOT, "skills/onus/writer.md"), "utf8").replace(/\s+/g, " ");
const sentences = text.split(/(?<=[.:;])\s/);
const rule = sentences.find((s) => /\|/.test(s) && /\b(no|not|never|without)\b/i.test(s) && /\b(field|choice|reason)s?\b/i.test(s) && !/<the choice> \| <the reason>/.test(s));
if (!rule) { console.error('not met: skills/onus/writer.md does not tell the writer that a field of a decided.md line holds no " | "'); process.exit(1); }
console.log(`The writer's brief says a field of a decided.md line holds no " | ": "${rule.trim().slice(0, 120)}"`);
