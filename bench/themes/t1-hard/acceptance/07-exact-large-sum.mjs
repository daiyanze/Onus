// R17: a sum larger than a JavaScript number holds exactly.
import { check, all, want } from "./ledger.mjs";
check("R17: 95 entries of 999999999999.99 have the balance 94999999999999.05", (l) => {
  const file = l.put("big.csv", `date,amount,category,memo\n${"2026-01-03,999999999999.99,big,\n".repeat(95)}`);
  return all(want("import", l.run("import", file).out, "imported 95\n"), want("balance", l.run("balance").out, "94999999999999.05\n"));
});
