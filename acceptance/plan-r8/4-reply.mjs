// Criterion (gap 5, reply): a workflow gets a fifth part, `Reply`: the lines of
// the final report in the chat, 6 lines at most, the result first. `Note`
// stays for the PR body. The 40-line limit stays.
import { blocks, fail, ok, plan, section } from "./lib.mjs";

const text = plan();
const where = ["Workflows", "Approaches"].map((n) => section(text, n) ?? "").join("\n\n");
const b = blocks(where).find((x) => /`Reply`/.test(x) && /\b(6|six)\b/i.test(x));
if (!b) fail("no paragraph in \"Workflows\" or \"Approaches\" defines the part `Reply` with its limit of 6 lines");
const want = [
  ["a fifth part of a workflow", /\b(fifth|five)\b/i],
  ["the final report in the chat", /\bchat\b/i],
  ["the result first", /\bresult\b[^.]*\bfirst\b|\bfirst\b[^.]*\bresult\b/i],
  ["`Note` stays for the PR body", /`Note`[\s\S]*\bPR\b/],
  ["the 40-line limit stays", /\b40\b/],
];
const missing = want.filter(([, re]) => !re.test(b)).map(([w]) => w);
if (missing.length) fail(`the \`Reply\` paragraph does not say: ${missing.join("; ")}`);
ok("the plan defines `Reply` as the fifth part of a workflow: 6 lines at most, result first, `Note` for the PR, 40 lines kept");
