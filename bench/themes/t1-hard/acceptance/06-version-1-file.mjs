// R16: the data file of version 1.
import { check, want } from "./ledger.mjs";
check("R16: after one add, the data file has version 1, nextId 2 and the amount in cents", (l) => {
  l.add("2026-01-03", "-4.20", "coffee", "oat");
  const d = l.data() ?? {};
  return want("version, nextId and entries", [d.version, d.nextId, d.entries], [1, 2, [{ id: 1, date: "2026-01-03", cents: -420, category: "coffee", memo: "oat" }]]);
});
