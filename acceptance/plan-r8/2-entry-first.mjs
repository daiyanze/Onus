// Criterion (gap 1, entry): addition 9 is built first, as it is written now.
// Proved on the "Not in the core" table: the row of addition 9 keeps its
// number and the text of its "Addition" cell from the base, and it is the
// first data row of the table, or its own cells say that it is built first.
import { basePlan, fail, fixture, notInCore, ok, plan } from "./lib.mjs";

const base = notInCore(basePlan());
const baseRow = base.rows.find((r) => r[0] === "9");
if (!baseRow) fixture("the base table has no addition 9");
const head = notInCore(plan());
const idx = head.rows.findIndex((r) => r[0] === "9");
if (idx < 0) fail("the table has no row with the order 9");
const row = head.rows[idx];
if (!row[1].includes(baseRow[1])) fail(`addition 9 is not as it is written now: its cell was "${baseRow[1]}", it is "${row[1]}"`);
const saysFirst = /\b(built|build|builds|comes?|goes|is)\s+first\b|\bfirst to (be )?buil/i.test(row.join(" | "));
if (idx !== 0 && !saysFirst) fail(`addition 9 is row ${idx + 1} of the table and its row does not say that it is built first`);
ok(`addition 9 keeps its text and is built first (${idx === 0 ? "first row of the table" : "its row says so"})`);
