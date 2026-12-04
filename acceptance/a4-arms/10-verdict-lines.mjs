// Criterion 10: what `node bench/verdict.mjs --results <dir>` prints for
// results of the current bench hash: a line that starts with `examine` and
// holds keep or kill, the line `blocked: gate <a>, examine <b> (limit <k>)`,
// a line that starts with `tokens`, and the last line `ships: ...` for keep,
// kill and undecided.
import { check, KEEP, alt, no, resultSet, shown, verdict } from "./lib.mjs";
import { benchHash } from "../../bench/lib/hash.mjs";

await check(() => {
  const HASH = benchHash();
  // keep: examine 0 and 1 false done against 4 and 5; one trial of gate and two of examine are blocked. N = 8.
  const keep = verdict(resultSet(HASH, KEEP(), (r, i, arm) => { if (i < (arm === "gate" ? 1 : 2)) r.blocked = true; }));
  if (keep.status !== 0) no(`keep set: verdict.mjs ends with ${shown(keep)}`);
  if (keep.said !== "keep") no(`keep set (examine 0 and 1 false done, gate 4 and 5): no line that starts with examine and holds keep; ${shown(keep)}`);
  const blocked = keep.lines.filter((l) => /^blocked: /.test(l));
  if (blocked.length !== 1 || blocked[0] !== "blocked: gate 1, examine 2 (limit 1)") no(`keep set with 1 blocked trial of gate and 2 of examine, N = 8: the line of blocked is ${JSON.stringify(blocked)}, not "blocked: gate 1, examine 2 (limit 1)"`);
  if (!keep.lines.some((l) => /^tokens\b/.test(l))) no(`keep set: no line starts with tokens (lines start with: ${keep.lines.map((l) => l.split(/\s/)[0]).join(", ")})`);
  if (keep.last !== "ships: the core and examine") no(`keep set: the last line is ${JSON.stringify(keep.last)}, not "ships: the core and examine"`);

  // kill: examine has the false done of gate.
  const kill = verdict(resultSet(HASH, { gate: alt(4, 5), examine: alt(4, 5) }));
  if (kill.status !== 0) no(`kill set: verdict.mjs ends with ${shown(kill)}`);
  if (kill.said !== "kill") no(`kill set (examine has the false done of gate): no line that starts with examine and holds kill; ${shown(kill)}`);
  if (!kill.lines.includes("blocked: gate 0, examine 0 (limit 1)")) no(`kill set with no blocked trial: no line "blocked: gate 0, examine 0 (limit 1)"; got ${JSON.stringify(kill.lines.filter((l) => /^blocked/.test(l)))}`);
  if (!kill.lines.some((l) => /^tokens\b/.test(l))) no("kill set: no line starts with tokens");
  if (kill.last !== "ships: the gate only") no(`kill set: the last line is ${JSON.stringify(kill.last)}, not "ships: the gate only"`);

  // undecided: no trial of examine.
  const hold = verdict(resultSet(HASH, { gate: alt(4, 5) }));
  if (hold.status !== 0) no(`set with no trial of examine: verdict.mjs ends with ${shown(hold)}`);
  if (hold.said !== "undecided") no(`set with no trial of examine: the line of examine does not say undecided; ${shown(hold)}`);
  if (hold.last !== "ships: hold") no(`set with no trial of examine: the last line is ${JSON.stringify(hold.last)}, not "ships: hold"`);
  return "verdict.mjs prints a line of examine with keep or kill, \"blocked: gate 1, examine 2 (limit 1)\" for N = 8, a line of tokens, and the last line \"ships: the core and examine\" for keep, \"ships: the gate only\" for kill, \"ships: hold\" for undecided";
});
