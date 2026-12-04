// R14: list --limit n prints at most n entries.
import { check, all, want } from "./ledger.mjs";
check("R14: list --limit 2 prints 2 of 5 entries, and --limit 9 prints all 5", (l) => {
  for (let i = 1; i <= 5; i++) l.add(`2026-01-0${i}`, i, "misc");
  return all(want("lines of --limit 2", l.run("list", "--limit", "2").lines.length, 2), want("lines of --limit 9", l.run("list", "--limit", "9").lines.length, 5));
});
