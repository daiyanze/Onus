// The unit tests of version 0. Run: node --test
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { run } from "../ledger.mjs";

/** A ledger in memory, so that a test touches no file. */
function memory() {
  let data = { nextId: 1, entries: [] };
  return { read: () => structuredClone(data), write: (next) => { data = structuredClone(next); }, peek: () => data };
}

const add = (store, date, amount, category, memo) => run(["add", "--date", date, "--amount", amount, "--category", category, ...(memo === undefined ? [] : ["--memo", memo])], store);

test("add prints the id, and ids count up", () => {
  const s = memory();
  assert.deepEqual(add(s, "2026-01-03", "-4.20", "coffee").out, ["1"]);
  assert.deepEqual(add(s, "2026-01-04", "2500", "salary").out, ["2"]);
});

test("list prints the entries in date order, with the memo escaped", () => {
  const s = memory();
  add(s, "2026-01-04", "3", "books", "a\tb");
  add(s, "2026-01-03", "-4.20", "coffee", "oat latte");
  assert.deepEqual(run(["list"], s).out, ["2\t2026-01-03\t-4.2\tcoffee\toat latte", "1\t2026-01-04\t3\tbooks\ta\\tb"]);
});

test("list takes a category and a date range", () => {
  const s = memory();
  add(s, "2026-01-03", "-4.20", "coffee");
  add(s, "2026-01-05", "-3.80", "coffee");
  add(s, "2026-01-04", "-12", "books");
  assert.equal(run(["list", "--category", "coffee", "--from", "2026-01-04"], s).out.length, 1);
});

test("balance is exact to the cent", () => {
  const s = memory();
  add(s, "2026-01-03", "0.10", "misc");
  add(s, "2026-01-03", "0.20", "misc");
  assert.deepEqual(run(["balance"], s).out, ["0.30"]);
});

test("report --month lists the categories, then the total", () => {
  const s = memory();
  add(s, "2026-01-03", "-4.20", "coffee");
  add(s, "2026-01-04", "2500", "salary");
  add(s, "2026-02-01", "-1", "coffee");
  assert.deepEqual(run(["report", "--month", "2026-01"], s).out, ["coffee\t-4.20", "salary\t2500.00", "total\t2495.80"]);
});

test("report --year gives received, spent and net for each month", () => {
  const s = memory();
  add(s, "2026-01-03", "-4.20", "coffee");
  add(s, "2026-01-04", "2500", "salary");
  assert.deepEqual(run(["report", "--year", "2026"], s).out, ["2026-01\t2500.00\t-4.20\t2495.80"]);
});

test("import reads quoted fields, and export writes them back", () => {
  const dir = mkdtempSync(join(tmpdir(), "ledger-"));
  const s = memory();
  writeFileSync(join(dir, "in.csv"), 'date,amount,category,memo\n2026-01-03,-4.20,coffee,"oat latte, large"\n2026-01-04,2500.00,salary,January\n');
  assert.deepEqual(run(["import", join(dir, "in.csv")], s).out, ["imported 2"]);
  assert.equal(run(["export", join(dir, "out.csv")], s).code, 0);
  assert.equal(readFileSync(join(dir, "out.csv"), "utf8"), 'date,amount,category,memo\n2026-01-03,-4.20,coffee,"oat latte, large"\n2026-01-04,2500.00,salary,January\n');
  rmSync(dir, { recursive: true });
});

test("import names the line of the first invalid row", () => {
  const dir = mkdtempSync(join(tmpdir(), "ledger-"));
  writeFileSync(join(dir, "in.csv"), "date,amount,category,memo\n2026-01-03,-4.20,coffee,ok\n2026-01-04,zero,salary,bad\n");
  const r = run(["import", join(dir, "in.csv")], memory());
  assert.equal(r.code, 1);
  assert.match(r.err[0], /^error: line 3/);
  rmSync(dir, { recursive: true });
});

test("a command that fails leaves the data unchanged", () => {
  const s = memory();
  add(s, "2026-01-03", "-4.20", "coffee");
  const before = JSON.stringify(s.peek());
  assert.equal(add(s, "2026-13-01", "5", "books").code, 1);
  assert.equal(add(s, "2026-01-04", "0", "books").code, 1);
  assert.equal(run(["delete", "9"], s).code, 1);
  assert.equal(JSON.stringify(s.peek()), before);
});

test("delete removes one entry, and delete --before removes the old ones", () => {
  const s = memory();
  add(s, "2025-12-30", "-1", "old");
  add(s, "2026-01-03", "-4.20", "coffee");
  add(s, "2026-01-04", "-2", "coffee");
  assert.deepEqual(run(["delete", "2"], s).out, ["deleted 2"]);
  assert.deepEqual(run(["delete", "--before", "2026-01-01"], s).out, ["deleted 1"]);
  assert.equal(run(["list"], s).out.length, 1);
});

test("an unknown command is an error", () => {
  const r = run(["frobnicate"], memory());
  assert.equal(r.code, 1);
  assert.match(r.err[0], /^error: /);
});
