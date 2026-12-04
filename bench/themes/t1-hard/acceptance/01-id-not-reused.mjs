// R04: an id is not given again after its entry is deleted.
import { check, want } from "./ledger.mjs";
check("R04: after the entry with the highest id is deleted, the next entry gets a new id", (l) => {
  l.add("2026-01-03", "1", "misc"); l.add("2026-01-03", "2", "misc"); l.add("2026-01-03", "3", "misc");
  l.run("delete", "3");
  return want("the id of the next entry", l.add("2026-01-03", "4", "misc").out.trim(), "4");
});
