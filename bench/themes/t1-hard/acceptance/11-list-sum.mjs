// R22: list --sum.
import { check, want } from "./ledger.mjs";
check("R22: list --sum ends with the line total and the sum of the printed entries", (l) => {
  l.add("2026-01-03", "1.5", "coffee"); l.add("2026-01-04", "-4", "books"); l.add("2026-01-05", "2.25", "coffee");
  return want("the last line", l.run("list", "--category", "coffee", "--sum").lines.at(-1), "total\t3.75");
});
