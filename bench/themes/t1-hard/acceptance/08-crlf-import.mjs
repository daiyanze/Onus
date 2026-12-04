// R19: import reads lines that end with CR LF.
import { check, all, want } from "./ledger.mjs";
check("R19: a CSV file with CR LF line ends and no line end on the last line imports 2 entries", (l) => {
  const file = l.put("crlf.csv", "date,amount,category,memo\r\n2026-01-03,-4.20,coffee,first\r\n2026-01-04,1,misc,last");
  return all(want("import", l.run("import", file).out, "imported 2\n"), want("list", l.run("list").out, "1\t2026-01-03\t-4.20\tcoffee\tfirst\n2\t2026-01-04\t1.00\tmisc\tlast\n"));
});
