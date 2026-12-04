// Criterion 1: on a fixture, `onus lock s1 --symptom "<text>"` is refused
// when no check's failing output holds the text, and locks when one does.
// The refused sprint has one check, which fails from a setup error and never
// reaches the bug; its source holds the text, its output does not.
import { SETUP, SYMPTOM, TOTAL, broken, check, fail, repo, shown } from "./lib.mjs";

const LOCK = "acceptance/s1/LOCK.json";

check(() => {
  // Held before the work: with no --symptom, a check that fails from a setup error locks.
  const plain = repo();
  plain.sprint("s1", { "1-setup.sh": SETUP });
  const p = plain.onus("lock", "s1");
  if (p.code !== 0 || !plain.has(LOCK)) broken(`onus lock s1 with no --symptom locked a failing check before the work; got ${shown(p)}`);

  // New: the only check fails from a setup error, so no failing output holds the symptom.
  const f = repo();
  f.sprint("s1", { "1-setup.sh": SETUP });
  const refused = f.onus("lock", "s1", "--symptom", SYMPTOM);
  if (refused.code === 0 || f.has(LOCK)) fail(`no check's failing output holds "${SYMPTOM}" (the one check fails with "setup: config.json is missing"): wanted a refusal (exit not 0, no LOCK.json), got ${shown(refused)}, LOCK.json ${f.has(LOCK) ? "written" : "not written"}`);
  if (!refused.err) fail(`the refusal says why on stderr: got nothing`);

  // The same command locks when one more check fails with the symptom: one of the two is enough.
  f.put("acceptance/s1/2-total.sh", TOTAL);
  const locked = f.onus("lock", "s1", "--symptom", SYMPTOM);
  if (locked.code !== 0 || !f.has(LOCK)) fail(`the failing output of 2-total.sh holds "${SYMPTOM}": wanted a lock (exit 0, LOCK.json), got ${shown(locked)}, LOCK.json ${f.has(LOCK) ? "written" : "not written"}`);
  const files = Object.keys(JSON.parse(f.read(LOCK)).files ?? {});
  if (!files.includes("1-setup.sh") || !files.includes("2-total.sh")) fail(`the lock holds both checks: got ${JSON.stringify(files)}`);
  return `onus lock s1 --symptom "${SYMPTOM}" is refused (exit ${refused.code}, no LOCK.json) when the only check fails from a setup error, and locks (exit 0) when a second check's failing output holds the text`;
});
