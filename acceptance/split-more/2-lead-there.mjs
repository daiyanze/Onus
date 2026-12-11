// level: surface
// With onus-lead.mjs there, the moved commands answer as before: `onus brief s1` with no evidence says so,
// `onus examine` with no sprint gives its usage, `onus tokens` with no file gives its usage.
import { fixture, fail } from "./lib.mjs";
const f = fixture(["onus.mjs", "onus-more.mjs", "onus-probe.mjs", "onus-lead.mjs"]);
try {
  const want = [[["brief", "s1"], "brief: no evidence/s1.md. Run onus verify s1."], [["examine"], "usage: onus examine <sprint> --base <ref>"], [["tokens", "s1"], "usage: onus tokens <sprint> <transcript.jsonl>..."], [["examine", "s1", "--drop", "x", "--why", "no"], "--why no: the word is one of not-true, no-check, out-of-request"]];
  for (const [args, text] of want) {
    const r = f.run(...args);
    if (r.exit !== 1 || !r.all.includes(text)) fail(`onus ${args.join(" ")}: wanted exit 1 and "${text}", got exit ${r.exit}: ${r.all.trim()}`);
  }
} finally { f.clean(); }
console.log("With onus-lead.mjs there, onus brief, onus examine and onus tokens answer as before the move.");
