// Criterion 2: the table "Status of each part" of VALIDATION.md marks each
// part that no longer ships.
// A part no longer ships when its first cell names, in backticks, a skill
// of the old method (in bench/legacy/skills/, not in skills/) or a file
// that git now holds only under bench/legacy/. Such a row is marked when it
// says so in words (no longer ships, not shipped, removed, retired, legacy,
// gone, ...) more times than the same row did at the base, or when the table has a column that it did not have at the
// base and the row's cell there differs from the cell of the `petition`
// row, which still ships. The `petition` row must not carry the mark.
import { BASE, fail, ok, read, readBase, tableUnder, tracked, goneSkills, fixture } from "./lib.mjs";

const V = "VALIDATION.md";
const H = "Status of each part";
const table = tableUnder(read(V), H);
if (!table) fail(`${V} has no table under "## ${H}"`);
const baseTable = tableUnder(readBase(V), H);
if (!baseTable) fixture(`${V} at ${BASE.slice(0, 7)} has no table under "## ${H}"`);

const gone = new Set(goneSkills());
const files = tracked();
const goneName = (name) => {
  if (gone.has(name)) return true;
  if (!/[./]/.test(name)) return false;
  const base = name.split("/").pop();
  const hits = files.filter((f) => f === name || f.endsWith(`/${base}`) || f === base);
  return hits.length > 0 && hits.every((f) => f.startsWith("bench/legacy/"));
};
const names = (cell) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
const isGone = (row) => names(row[0]).some(goneName);

const WORDS = /no longer ship|not shipp?ed|does not ship|doesn't ship|not in the plugin|removed|retired|legacy|\bgone\b|dropped|withdrawn/gi;
const count = (row) => (row.join(" | ").match(WORDS) || []).length;
// The same row at the base: same first cell, else the first row with the same names in backticks.
const baseRow = (row) => baseTable.rows.find((b) => b[0] === row[0]) || baseTable.rows.find((b) => names(b[0]).join() === names(row[0]).join());
// A row says it in words when it has more of the words than at the base ("a `!` dropped" was there before).
const words = (row) => count(row) > count(baseRow(row) || []);
const newCols = table.header.map((h, i) => (baseTable.header.includes(h) ? -1 : i)).filter((i) => i >= 0);
const petition = table.rows.find((r) => names(r[0]).includes("petition"));
if (!petition) fail(`the table "${H}" has no \`petition\` row`);
const marked = (row) => words(row) || newCols.some((i) => (row[i] ?? "") !== (petition[i] ?? ""));

const goneRows = table.rows.filter(isGone);
if (goneRows.length < 6) fail(`the table "${H}" has ${goneRows.length} rows of parts that no longer ship; the base had more, so rows went missing`);
const unmarked = goneRows.filter((r) => !marked(r)).map((r) => r[0].slice(0, 50));
const problems = [];
if (unmarked.length) problems.push(`${unmarked.length} of ${goneRows.length} rows of parts that no longer ship have no mark: ${unmarked.join("; ")}`);
if (words(petition)) problems.push("the `petition` row, a part that still ships, carries the mark");
if (problems.length) fail(problems.join("; "));
ok(`each of the ${goneRows.length} rows of "${H}" whose part no longer ships is marked, and the \`petition\` row is not`);
