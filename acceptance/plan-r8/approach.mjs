// Shared by checks 5 and 6: each named approach is defined in "Approaches"
// with a `Proof` of its own and the terms of the request.
import { definition, fail, ok, plan, section } from "./lib.mjs";

export function checkApproaches(spec, label) {
  const s = section(plan(), "Approaches");
  if (!s) fail('the plan has no section "## Approaches"');
  const faults = [];
  for (const [name, terms] of Object.entries(spec)) {
    const d = definition(s, name);
    if (!d) { faults.push(`\`${name}\` is not defined (no bold, heading or table line starts it)`); continue; }
    if (!/\bProof\b/.test(d)) { faults.push(`\`${name}\` has no Proof part`); continue; }
    const missing = terms.filter(([, re]) => !re.test(d)).map(([w]) => w);
    if (missing.length) faults.push(`\`${name}\` does not say: ${missing.join("; ")}`);
  }
  if (faults.length) fail(faults.join(" | "));
  ok(`${label}: ${Object.keys(spec).map((n) => `\`${n}\``).join(", ")} are defined in "Approaches", each with its Proof`);
}
