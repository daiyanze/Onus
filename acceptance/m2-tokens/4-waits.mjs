// level: surface
// The waits, below the table: the count of the lead's calls that follow a `sleep` or a wait for CI (3; the
// sleep of the other subagent is not the lead's), and the count of calls after a wait longer than the cache
// keeps (2: a lead call and a writer call, each 6 minutes after the one before) with their cache-write
// tokens (4000 + 2000 = 6000).
import { WANT, fail, numbers, run } from "./lib.mjs";

const { below } = run();
const ci = below.find((l) => /sleep|\bCI\b/i.test(l) && numbers(l).includes(WANT.leadWaits));
if (!ci) fail(`no line below the table gives the ${WANT.leadWaits} lead calls after a sleep or a wait for CI; lines below: ${JSON.stringify(below.map((l) => l.trim()))}`);
const cache = below.find((l) => /cache/i.test(l) && numbers(l).includes(WANT.longWaits) && numbers(l).includes(WANT.longWaitCacheWrite));
if (!cache) fail(`no line below the table gives the ${WANT.longWaits} calls after a wait longer than the cache keeps with their ${WANT.longWaitCacheWrite} cache-write tokens; lines below: ${JSON.stringify(below.map((l) => l.trim()))}`);
console.log(`onus tokens: below the table, "${ci.trim()}"${cache === ci ? "" : ` and "${cache.trim()}"`}`);
