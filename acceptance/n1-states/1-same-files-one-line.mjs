// 5 calls of `onus verify` on the same files: each gives `fail`, never `blocked`, and the run log gets one line, with the field `state`.
import { check, fail, planned } from "./lib.mjs";

check(() => {
  const f = planned();
  const results = [];
  for (let i = 0; i < 5; i++) {
    const r = f.verify();
    results.push(`${r.code} ${r.result.split(",")[0]}`);
    if (r.code !== 1 || !/^verify: fail\b/.test(r.result) || /blocked/.test(r.result)) fail(`run ${i + 1} of 5 on the same files: wanted exit 1 and "verify: fail", never blocked; got ${results.join(" / ")}`);
  }
  const log = f.log();
  if (log.length !== 1 || typeof log[0].state !== "string" || !log[0].state) fail(`wanted 1 log line with a field "state" after 5 runs on the same files; got ${log.length} lines, state ${JSON.stringify(log.map((l) => l.state))}`);
  return `5 x onus verify on the same files: fail each time, never blocked, 1 log line (state ${log[0].state.slice(0, 12)})`;
});
