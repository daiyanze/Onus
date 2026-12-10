// level: structure
// Criterion: revision 13 says where the writer records each choice and its
// reason, in a file in the repository that a script can read, and the form of
// one line there, so that `onus brief` makes "Decided for you" from it.
import { fail, find, ok, part, sections } from "./lib.mjs";

const p = part();
const path = /`[^`\s]*\/[^`\s]*`|`[^`\s]+\.(md|json|jsonl|txt|ya?ml|tsv|csv)`/;
const r = find(sections(p).concat(p.split(/\n\s*\n/)), [
  ["the writer", /\bwriter\b/i],
  ["each choice", /\bchoices?\b|\bchose\b|\bdecision/i],
  ["its reason", /\breasons?\b|\bbecause\b|\bwhy\b/i],
  ["\"Decided for you\"", /decided for you/i],
  ["`onus brief` or a script reads it", /onus brief|\bscript\b/i],
  ["one line", /\b(one|each|a|per) line\b|\bline form\b|\bform of (a|one|each) line\b/i],
]);
if (r.missing.length) fail(`no item of revision 13 says where the writer records a choice for "Decided for you"; it lacks: ${r.missing.join("; ")}`);
// The file: a path in code marks, not the PR body; the form: a code example
// that is not the path, nor a name of the page or the command.
const spans = [...r.unit.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);
const files = spans.filter((x) => path.test(`\`${x}\``) && !/^onus\b/.test(x));
if (!files.length) fail("the item that gives \"Decided for you\" names no file path (in code marks) where the choice is written");
const fenced = /```[\s\S]*?```/.test(r.unit);
const form = spans.filter((x) => !files.includes(x) && !/^(onus\b|decided for you$|scripts?\/|skills?\/)/i.test(x) && /\s|:|—|\||</.test(x));
if (!fenced && !form.length) fail(`the item names ${files[0]} but shows no form of one line there (a code example)`);
ok(`Revision 13 says the writer records each choice and its reason in ${files[0]}, one line in a shown form, and onus brief makes Decided for you from it.`);
