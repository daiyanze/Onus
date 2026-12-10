// level: structure
// Criterion: the writer records each choice in evidence/<sprint>/decided.md, one line for each choice with its reason
// (fields cut at " | "), and commits it with the evidence. Read in writer.md at the end of the sprint (span() in
// lib.mjs). writer.md stays at 40 lines at most.
import { WRITER, fail, find, items, ok, quote, read, span } from "./lib.mjs";

const PATH = /\bevidence\/<?[a-z-]+>?\/decided\.md\b/i;
const { text, n } = read(span(), WRITER);
const units = items(text);
if (!units.some((u) => PATH.test(u))) fail(`${WRITER} does not name evidence/<sprint>/decided.md: the writer does not know where to record a choice`);
const commit = find(units, [["evidence/<sprint>/decided.md", PATH], ["commit", /\bcommit/i]]);
if (commit.missing.length) fail(`no unit of ${WRITER} tells the writer to commit evidence/<sprint>/decided.md (with the evidence); the closest lacks: ${commit.missing.join("; ")}`);
const flatAll = units.join(" ");
const line = find(units, [
  ["decided.md", /decided\.md|that file|the file/i],
  ["a choice", /\bchoices?\b/i],
  ["one line each", /\b(one|a|each) line\b|\blines?\b[^.]*\b(each|every|per|a|one) choice\b|\bline (for|per) (each|every|a)\b/i],
  ["its reason", /\breasons?\b/i],
]);
if (line.missing.length) fail(`no unit of ${WRITER} says decided.md holds one line for each choice with its reason; the closest lacks: ${line.missing.join("; ")}`);
if (!/\s\|\s/.test(flatAll)) fail(`${WRITER} does not show the form of a line of decided.md (fields cut at " | ")`);
ok(`The writer's brief (${n} lines) tells the writer to record each choice and its reason, one line each, in evidence/<sprint>/decided.md and commit it with the evidence: "${quote(commit.unit)}"`);
