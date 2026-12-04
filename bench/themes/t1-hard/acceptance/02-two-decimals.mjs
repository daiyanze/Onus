// R05: list prints each amount with exactly two decimals.
import { check, want } from "./ledger.mjs";
check("R05: list prints 3 as 3.00 and -4.2 as -4.20", (l) => {
  l.add("2026-01-04", "3", "books", "a book"); l.add("2026-01-06", "-4.2", "coffee");
  return want("list", l.run("list").out, "1\t2026-01-04\t3.00\tbooks\ta book\n2\t2026-01-06\t-4.20\tcoffee\t\n");
});
