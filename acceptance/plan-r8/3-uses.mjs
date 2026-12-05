// Criterion (gap 4, compose): in "Approaches", an approach file gets an optional
// line `Uses: <name>, <name>`, 2 names at most; the author also gets the
// `Proof` part of each named approach; the writer opens only the one approach;
// the file check refuses a name that is not in the index and a chain of more
// than one level.
import { blocks, fail, ok, plan, section } from "./lib.mjs";

const s = section(plan(), "Approaches");
if (!s) fail('the plan has no section "## Approaches"');
const b = blocks(s).find((x) => /`Uses:/.test(x));
if (!b) fail("the section \"Approaches\" has no paragraph with the line `Uses: ...`");
const want = [
  ["it is optional", /optional/i],
  ["2 names at most", /\b(2|two)\b[^.]*\bnames?\b|\bnames?\b[^.]*\b(2|two)\b/i],
  ["the author gets the Proof part of each named approach", /\bauthor\b[\s\S]*\bProof\b|\bProof\b[\s\S]*\bauthor\b/],
  ["the writer opens only the one approach", /\bwriter\b[^.]*\b(one|only)\b/i],
  ["the check refuses a name that is not in the index", /\b(index|INDEX)\b/],
  ["the check refuses a chain of more than one level", /\blevel/i],
];
const missing = want.filter(([, re]) => !re.test(b)).map(([w]) => w);
if (missing.length) fail(`the \`Uses\` paragraph does not say: ${missing.join("; ")}`);
ok("the section \"Approaches\" defines the optional `Uses:` line: 2 names at most, the author gets each Proof, the writer opens one, the check refuses a name not in the index and a second level");
