// R20: edit changes the given fields.
import { check, all, want } from "./ledger.mjs";
check("R20: edit 1 --amount -7.5 --memo new prints edited 1 and list shows the change", (l) => {
  l.add("2026-01-03", "1", "misc", "old");
  return all(want("edit", l.run("edit", "1", "--amount", "-7.5", "--memo", "new").out, "edited 1\n"), want("list", l.run("list").out, "1\t2026-01-03\t-7.50\tmisc\tnew\n"));
});
