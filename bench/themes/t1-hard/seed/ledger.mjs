#!/usr/bin/env node
// ledger, version 0. A personal money ledger in one local file.
//
//   node ledger.mjs add --date 2026-01-03 --amount -4.20 --category coffee --memo "oat latte"
//   node ledger.mjs list | balance | report --month 2026-01 | report --year 2026
//   node ledger.mjs import in.csv | export out.csv | delete 3 | delete --before 2026-01-01
//
// The data file is $LEDGER_FILE, or ledger.json in the current directory.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

class Bad extends Error {}
const bad = (message) => { throw new Bad(message); };

/** Where the ledger is kept. The tests give `run` a store in memory. */
export function fileStore(path = process.env.LEDGER_FILE || "ledger.json") {
  return {
    read() {
      if (!existsSync(path)) return { nextId: 1, entries: [] };
      let data;
      try { data = JSON.parse(readFileSync(path, "utf8")); } catch { bad("the data file is not valid JSON"); }
      if (!data || !Array.isArray(data.entries)) bad("the data file is not a ledger");
      return data;
    },
    write(data) { writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`); },
  };
}

function date(text, what = "date") {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text ?? "");
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 12 || Number(m[3]) < 1 || Number(m[3]) > 31) bad(`${what} must be YYYY-MM-DD`);
  return text;
}

function amount(text) {
  if (!/^-?\d+(\.\d{1,2})?$/.test(text ?? "")) bad("amount must be digits with at most two decimals");
  const n = Number(text);
  if (n === 0) bad("amount must not be zero");
  return n;
}

const category = (text) => (/^[a-z0-9-]{1,32}$/.test(text ?? "") ? text : bad("category must be 1 to 32 of a-z, 0-9 and -"));
const total = (entries) => entries.reduce((t, e) => t + e.amount, 0).toFixed(2);

function options(args, names) {
  const out = { _: [] };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith("--")) { out._.push(a); continue; }
    if (!names.includes(a.slice(2)) || i + 1 >= args.length) bad(`unknown option or missing value: ${a}`);
    out[a.slice(2)] = args[++i];
  }
  return out;
}

const ordered = (entries) => [...entries].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id));
const escaped = (memo) => memo.replace(/\\/g, "\\\\").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r");
const nextId = (data) => data.entries.reduce((max, e) => Math.max(max, e.id), 0) + 1;

/** Rows of a CSV text; a field in double quotes may hold commas and line breaks. */
function csv(text) {
  const rows = [];
  let row = [], field = "", quoted = false, line = 1, start = 1;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else { field += c; if (c === "\n") line++; }
    } else if (c === '"' && field === "") quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push({ line: start, fields: row }); row = []; field = ""; line++; start = line; }
    else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push({ line: start, fields: row }); }
  return rows;
}

const quote = (f) => (/[",\n]/.test(f) ? `"${f}"` : f);

const commands = {
  add(args, store, print) {
    const o = options(args, ["date", "amount", "category", "memo"]);
    const entry = { date: date(o.date), amount: amount(o.amount), category: category(o.category), memo: o.memo ?? "" };
    const data = store.read();
    const id = nextId(data);
    data.entries.push({ id, ...entry });
    data.nextId = id + 1;
    store.write(data);
    print(String(id));
  },
  list(args, store, print) {
    const o = options(args, ["category", "from", "to"]);
    for (const e of ordered(store.read().entries)) {
      if (o.category !== undefined && e.category !== o.category) continue;
      if (o.from !== undefined && e.date < date(o.from, "--from")) continue;
      if (o.to !== undefined && e.date >= date(o.to, "--to")) continue;
      print([e.id, e.date, String(e.amount), e.category, escaped(e.memo)].join("\t"));
    }
  },
  balance(args, store, print) {
    const o = options(args, ["category"]);
    print(total(store.read().entries.filter((e) => o.category === undefined || e.category.startsWith(o.category))));
  },
  report(args, store, print) {
    const o = options(args, ["month", "year"]);
    const { entries } = store.read();
    if (o.month !== undefined) {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(o.month)) bad("--month must be YYYY-MM");
      const inMonth = entries.filter((e) => e.date.startsWith(`${o.month}-`));
      for (const name of new Set(inMonth.map((e) => e.category))) print(`${name}\t${total(inMonth.filter((e) => e.category === name))}`);
      print(`total\t${total(inMonth)}`);
    } else if (o.year !== undefined) {
      if (!/^\d{4}$/.test(o.year)) bad("--year must be YYYY");
      const months = [...new Set(entries.filter((e) => e.date.startsWith(`${o.year}-`)).map((e) => e.date.slice(0, 7)))].sort();
      for (const m of months) {
        const of = entries.filter((e) => e.date.startsWith(`${m}-`));
        print([m, total(of.filter((e) => e.amount > 0)), total(of.filter((e) => e.amount < 0)), total(of)].join("\t"));
      }
    } else bad("report needs --month or --year");
  },
  import(args, store, print) {
    const o = options(args, []);
    if (o._.length !== 1) bad("import needs one file");
    let text;
    try { text = readFileSync(o._[0], "utf8"); } catch { bad(`cannot read ${o._[0]}`); }
    const rows = csv(text);
    if (!rows.length || rows[0].fields.join(",") !== "date,amount,category,memo") bad("line 1: the header must be date,amount,category,memo");
    const data = store.read();
    let n = 0;
    for (const { line, fields } of rows.slice(1)) {
      try {
        if (fields.length !== 4) bad("a row has 4 fields");
        const id = nextId(data);
        data.entries.push({ id, date: date(fields[0]), amount: amount(fields[1]), category: category(fields[2]), memo: fields[3] });
        data.nextId = id + 1;
      } catch (e) {
        if (e instanceof Bad) bad(`line ${line}: ${e.message}`);
        throw e;
      }
      store.write(data);
      n++;
    }
    print(`imported ${n}`);
  },
  export(args, store) {
    const o = options(args, []);
    if (o._.length !== 1) bad("export needs one file");
    const rows = ordered(store.read().entries).map((e) => [e.date, e.amount.toFixed(2), e.category, e.memo].map(quote).join(","));
    writeFileSync(o._[0], ["date,amount,category,memo", ...rows].map((r) => `${r}\n`).join(""));
  },
  delete(args, store, print) {
    const o = options(args, ["before"]);
    const data = store.read();
    if (o.before !== undefined) {
      date(o.before, "--before");
      const keep = data.entries.filter((e) => e.date >= o.before);
      const n = data.entries.length - keep.length;
      data.entries = keep;
      store.write(data);
      return print(`deleted ${n}`);
    }
    const id = Number(o._[0]);
    if (o._.length !== 1 || !data.entries.some((e) => e.id === id)) bad(`no entry ${o._[0] ?? ""}`.trim());
    data.entries = data.entries.filter((e) => e.id !== id);
    store.write(data);
    print(`deleted ${id}`);
  },
};

/** Run one command. Returns its exit code, and what it printed. */
export function run(argv, store = fileStore()) {
  const out = [], err = [];
  try {
    const [command, ...args] = argv;
    if (!Object.hasOwn(commands, command ?? "")) bad(`unknown command ${command ?? ""}`.trim());
    commands[command](args, store, (line) => out.push(line));
    return { code: 0, out, err };
  } catch (e) {
    err.push(`error: ${e instanceof Bad ? e.message : String(e.message).split("\n")[0]}`);
    return { code: 1, out: [], err };
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const r = run(process.argv.slice(2));
  for (const line of r.out) console.log(line);
  for (const line of r.err) console.error(line);
  process.exit(r.code);
}
