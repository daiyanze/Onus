// level: surface
// A row "Other subagents" holds the subagent whose role is not known (weighted 2000, raw 1600, 2 calls), and
// the total holds that row: a Total row is the sum of the rows (weighted, raw and calls), and when the table
// has a share, each share is of that total (Writer 17200 of 34900 is 49%).
import { WANT, fail, holds, row, run, show } from "./lib.mjs";

const { table } = run();
const other = row(table, "Other subagents");
if (!other) fail(`the table has no row "Other subagents"; its rows: ${table.slice(2).map((r) => r[0]).join(", ")}`);
if (!holds(other, WANT["Other subagents"])) fail(`row Other subagents: wanted ${WANT["Other subagents"].join(", ")} (weighted, raw, calls); got ${show(other)}`);
const total = row(table, "Total");
if (!total) fail("the table has no Total row");
if (!holds(total, WANT.total)) fail(`row Total: wanted the sums of the rows ${WANT.total.join(", ")} (weighted, raw, calls); got ${show(total)}`);
const writer = row(table, "Writer");
const share = writer?.slice(1).find((c) => /^\d+(\.\d+)?\s*%$/.test(c));
if (share !== undefined && parseFloat(share) !== Math.round((WANT.Writer[0] / WANT.total[0]) * 100)) fail(`row Writer: its share is ${share}; of a total of ${WANT.total[0]} that holds Other subagents it is 49%`);
console.log(`onus tokens: Other subagents ${WANT["Other subagents"].join("/")}, Total ${WANT.total.join("/")} (weighted/raw/calls) is the sum of the rows${share ? `; Writer share ${share}` : ""}`);
