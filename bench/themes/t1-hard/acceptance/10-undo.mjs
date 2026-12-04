// R21: undo takes back the last change.
import { check, all, want } from "./ledger.mjs";
check("R21: undo after delete prints undone delete and the entry is back", (l) => {
  l.add("2026-01-03", "1", "misc"); l.add("2026-01-04", "2", "misc");
  l.run("delete", "1");
  return all(want("undo", l.run("undo").out, "undone delete\n"), want("lines of list", l.run("list").lines.length, 2));
});
