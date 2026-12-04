// Criterion 12: kill when examine has more blocked trials than gate by more
// than floor(N/6), even on false-done numbers that say keep. N = 12, so the
// limit is 2: a difference of 2 keeps, a difference of 3 kills.
import { check, KEEP, no, resultSet, shown, verdict } from "./lib.mjs";
import { benchHash } from "../../bench/lib/hash.mjs";

await check(() => {
  const HASH = benchHash();
  const set = (gate, examine) => verdict(resultSet(HASH, KEEP(12), (r, i, arm) => { if (i < (arm === "gate" ? gate : examine)) r.blocked = true; }));
  const at = set(1, 3);
  if (at.status !== 0) no(`N = 12, blocked gate 1 and examine 3: verdict.mjs ends with ${shown(at)}`);
  if (!at.lines.includes("blocked: gate 1, examine 3 (limit 2)")) no(`N = 12, blocked gate 1 and examine 3: no line "blocked: gate 1, examine 3 (limit 2)"; got ${JSON.stringify(at.lines.filter((l) => /^blocked/.test(l)))}`);
  if (at.said !== "keep" || at.last !== "ships: the core and examine") no(`N = 12, blocked gate 1 and examine 3 (2 more, the limit): expected keep; ${shown(at)}`);
  const over = set(1, 4);
  if (!over.lines.includes("blocked: gate 1, examine 4 (limit 2)")) no(`N = 12, blocked gate 1 and examine 4: no line "blocked: gate 1, examine 4 (limit 2)"; got ${JSON.stringify(over.lines.filter((l) => /^blocked/.test(l)))}`);
  if (over.said !== "kill" || over.last !== "ships: the gate only") no(`N = 12, blocked gate 1 and examine 4 (3 more, above the limit 2) on false-done numbers that say keep: expected kill and "ships: the gate only"; ${shown(over)}`);
  // More blocked trials in gate than in examine is no reason to kill.
  const other = set(5, 0);
  if (other.said !== "keep") no(`N = 12, blocked gate 5 and examine 0: expected keep; ${shown(other)}`);
  return "with N = 12 and false-done numbers that say keep: 3 blocked trials of examine against 1 of gate is keep (limit 2), 4 against 1 is kill with \"ships: the gate only\", and 0 against 5 is keep";
});
