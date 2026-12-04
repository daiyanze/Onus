// R23: balance --at.
import { check, want } from "./ledger.mjs";
check("R23: balance --at 2026-01-04 is the sum of the entries on or before that date", (l) => {
  l.add("2026-01-03", "1.5", "coffee"); l.add("2026-01-04", "-4", "books"); l.add("2026-01-05", "2.25", "coffee");
  return want("balance --at", l.run("balance", "--at", "2026-01-04").out, "-2.50\n");
});
