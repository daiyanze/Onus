// level: surface
// `onus lock s1 --confirm` prints, after the `locked:` line, one line for each check (the file, its level, its
// sentence), the line of COVERAGE.md and an instruction that names `--confirmed`. `--confirmed "ok, go"` writes
// CONFIRMED.md with the id of the lock and the words, and the id stays. With the plan commit, the work and the
// evidence, `onus verify` passes, `onus ci --base main` passes, and the evidence has the words.
import { CONFIRMED, fail, fixture, lock, OPEN, prove, SENTENCE, work } from "./lib.mjs";
const WORDS = "ok, go";
const f = fixture();
let msg = null;
try {
  const l = lock(f, "--confirm");
  if (l.fault) fail(l.fault);
  const rows = l.out.split("\n"), at = rows.findIndex((r) => r.startsWith("locked:")), list = rows.slice(at + 1);
  if (at < 0 || !l.id) fail(`onus lock --confirm prints no \`locked:\` line with the id: ${l.out}`);
  const want = [
    ["a line with 1-greet.mjs, its level surface and its sentence", (r) => r.includes("1-greet.mjs") && r.includes("surface") && r.includes(SENTENCE)],
    ["a line with 2-file.mjs, its level structure and its sentence", (r) => r.includes("2-file.mjs") && r.includes("structure") && r.includes("The file app.mjs has the word hello.")],
    [`the line of COVERAGE.md, "${OPEN}"`, (r) => r.includes(OPEN)],
    ["an instruction that names --confirmed", (r) => r.includes(`onus lock s1 --confirmed`)],
  ];
  for (const [name, is] of want) if (!list.some(is)) { msg = `after the \`locked:\` line, onus lock s1 --confirm does not print ${name}`; break; }
  if (!msg) {
    const lockText = f.get("acceptance/s1/LOCK.json");
    const c = f.onus("lock", "s1", "--confirmed", WORDS);
    const text = f.get(CONFIRMED);
    if (c.exit !== 0 || text === null) msg = `onus lock s1 --confirmed "${WORDS}" ended with exit ${c.exit} and ${text === null ? "wrote no" : "wrote"} CONFIRMED.md`;
    else if (!text.includes(l.id) || !text.includes(WORDS)) msg = `CONFIRMED.md does not have the id of the lock (${l.id}) and the words "${WORDS}"`;
    else if (f.get("acceptance/s1/LOCK.json") !== lockText) msg = "onus lock --confirmed changed LOCK.json";
  }
  if (!msg) {
    f.commit("plan: s1");
    work(f);
    msg = prove(f);
    if (!msg && !(f.get("evidence/s1.md") ?? "").includes(WORDS)) msg = `evidence/s1.md does not have the person's words "${WORDS}"`;
  }
} finally { f.done(); }
if (msg) fail(msg);
console.log("onus lock --confirm prints the checks for the person; with --confirmed before the plan commit, verify and ci pass, and the evidence has the person's words.");
