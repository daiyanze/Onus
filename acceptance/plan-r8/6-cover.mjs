// Criterion (gap 2, cover): `perf` (say what limits the number before the
// measure; the check compares against a recorded baseline), `prototype` (2 or 3
// small versions, one kept, the others deleted), and the fallback `no-fit`
// (when no workflow fits, the writer makes `.onus/workflows/<name>.md` from
// `TEMPLATE.md`, `onus workflow` must accept it, the plan commit holds it).
import { checkApproaches } from "./approach.mjs";

checkApproaches({
  perf: [
    ["what limits the number", /\blimits?\b/i],
    ["before the measure", /\bbefore\b/i],
    ["a recorded baseline", /\bbaseline\b/i],
  ],
  prototype: [
    ["2 or 3 small versions", /\b(2|two)\b\s*(or|to)\s*\b(3|three)\b/i],
    ["one kept", /\bkept\b|\bkeep/i],
    ["the others deleted", /\bdelet/i],
  ],
  "no-fit": [
    ["when no workflow fits", /\bno workflow\b/i],
    ["the writer makes .onus/workflows/<name>.md", /\.onus\/workflows\//],
    ["from TEMPLATE.md", /TEMPLATE\.md/],
    ["onus workflow must accept it", /onus workflow/],
    ["the plan commit holds it", /plan commit/i],
  ],
}, "cover");
