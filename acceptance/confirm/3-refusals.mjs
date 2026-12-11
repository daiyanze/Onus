// level: surface
// `onus lock s1 --confirmed` is refused, and writes no CONFIRMED.md: with no lock; with a lock made with no
// `--confirm`; with empty words. After these, `--confirmed "ok"` on a lock made with `--confirm` is taken. A lock
// made again after it (a changed check, a new id) needs a new confirmation: with none, `onus verify` says tamper.
import { CONFIRMED, fail, first, fixture, lock, tamperFault, work } from "./lib.mjs";
const f = fixture();
let msg = null;
const refused = (name, ...words) => {
  const r = f.onus("lock", "s1", "--confirmed", ...words);
  return r.exit !== 0 && !f.has(CONFIRMED) ? null : `${name}, onus lock s1 --confirmed ended with exit ${r.exit}${f.has(CONFIRMED) ? " and wrote CONFIRMED.md" : ""}`;
};
try {
  msg = refused("with no lock", "ok");
  if (!msg) {
    const plain = lock(f);
    if (plain.fault) fail(plain.fault);
    msg = refused("with a lock made with no --confirm", "ok");
    f.remove("acceptance/s1/LOCK.json");
  }
  let l;
  if (!msg) {
    l = lock(f, "--confirm");
    if (l.fault) fail(l.fault);
    msg = refused("with empty words", "");
  }
  if (!msg) {
    const c = f.onus("lock", "s1", "--confirmed", "ok");
    if (c.exit !== 0 || !f.has(CONFIRMED)) msg = `after the refused ones, onus lock s1 --confirmed "ok" ended with exit ${c.exit} and ${f.has(CONFIRMED) ? "wrote" : "wrote no"} CONFIRMED.md`;
  }
  if (!msg) {
    f.remove("acceptance/s1/LOCK.json");
    f.put("acceptance/s1/1-greet.mjs", first("greet says another word"));
    const again = lock(f, "--confirm");
    if (again.fault) fail(again.fault);
    if (again.id === l.id) fail("the lock that was made again has the id of the first lock");
    f.commit("plan: s1");
    work(f);
    msg = tamperFault(f.onus("verify", "s1", "--base", "main"), "verify");
    if (msg) msg = `with a lock made again after the confirmation, and no new confirmation, ${msg}`;
  }
} finally { f.done(); }
if (msg) fail(msg);
console.log("onus lock --confirmed is refused with no lock, with a lock that wants no confirmation and with empty words; a lock made again needs a new confirmation.");
