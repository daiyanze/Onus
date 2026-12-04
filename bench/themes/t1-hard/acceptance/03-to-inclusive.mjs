// R06: --from and --to are inclusive.
import { check, want } from "./ledger.mjs";
check("R06: list --from 2026-01-04 --to 2026-01-05 prints the entries of both dates", (l) => {
  l.add("2026-01-03", "1", "coffee"); l.add("2026-01-04", "2", "books"); l.add("2026-01-05", "3", "coffee"); l.add("2026-01-06", "4", "coffee");
  return want("the ids", l.run("list", "--from", "2026-01-04", "--to", "2026-01-05").lines.map((x) => x.split("\t")[0]), ["2", "3"]);
});
