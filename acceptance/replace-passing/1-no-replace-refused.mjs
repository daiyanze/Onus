// level: surface
// A locked check that passes now, with --void and no --replace: refused, the lock does not change, and the message
// names --replace.
import { fixture, fail } from "./lib.mjs";
const f = fixture();
try {
  const before = f.lockText();
  const r = f.onus("lock", "s1", "--void", "2-hello.mjs", "--reason", "it depends on the clock");
  if (r.exit === 0) fail("onus lock --void of a check that passes, with no --replace, is taken");
  if (f.lockText() !== before) fail("the refused void changed LOCK.json");
  if (!/--replace/.test(r.all)) fail(`the message does not name --replace: ${r.all.trim()}`);
} finally { f.clean(); }
console.log("A check that passes is not voided with no replacement, and the message names --replace.");
