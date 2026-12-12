// The tokens cap, only in the Stop hook: input_tokens + cache_creation_input_tokens + output_tokens of each assistant message of the
// transcript (no cache reads). At the cap the hook exits 0 (capped: tokens <used> of <cap>) and BLOCKED.md says "tried: ..., <n> tokens".
// Under the cap, with no tokens cap, and in onus verify (no transcript), the run is not capped. The runs cap also lets the hook stop.
import { fail, hook, lockSprint, said, withRepo } from "./repo.mjs";

const U = (input_tokens, cache_creation_input_tokens, output_tokens, cache_read_input_tokens) => ({ input_tokens, cache_creation_input_tokens, output_tokens, cache_read_input_tokens });
const M1 = said("msg_a1", U(310, 205, 120, 90000)), M2 = said("msg_b2", U(41, 300, 77, 50000)), USER = { type: "user", message: { role: "user", content: "go", usage: U(9000, 9000, 9000, 0) } };

withRepo("onus/t1", (r) => {
  lockSprint(r, "t1", ["--max-tokens", "1000", "--max-runs", "40"]);
  r.commit("plan: t1");
  r.put("app.txt", "hello\n");
  const v = r.onus(["verify", "t1"]);
  if (v.code !== 1) fail(`onus verify with no transcript is not fail (exit ${v.code})\n${v.out}`);
  const under = hook(r, [USER, M1]); // 635 tokens
  if (under.code !== 2) fail(`the hook under the tokens cap does not keep the session (exit ${under.code})\n${under.err}`);
  r.put("app.txt", "hello again\n");
  const over = hook(r, [USER, M1, USER, M2]); // 635 + 418 = 1053
  if (over.code !== 0) fail(`the hook at the tokens cap does not let the session stop (exit ${over.code})\n${over.err}`);
  if (!/capped: tokens 1053 of 1000/.test(`${over.out}${over.err}`)) fail(`the hook does not say "capped: tokens 1053 of 1000":\n${over.out}${over.err}`);
  const b = r.get("acceptance/t1/BLOCKED.md") ?? fail("no BLOCKED.md after the tokens cap");
  if (!/^criterion: the cap tokens$/m.test(b) || !/^tried: 2 runs, [01] minutes, 1053 tokens$/m.test(b) || !/^missing: .*2-world\.sh/m.test(b)) fail(`BLOCKED.md after the tokens cap:\n${b}`);
});

withRepo("onus/t2", (r) => {
  lockSprint(r, "t2", ["--max-runs", "40"]);
  r.commit("plan: t2");
  r.put("app.txt", "hello\n");
  const big = hook(r, [said("msg_c3", U(900000, 900000, 900000, 0))]);
  if (big.code !== 2 || r.get("acceptance/t2/BLOCKED.md") !== null) fail(`with no tokens cap the hook is capped (exit ${big.code})\n${big.err}`);
});

withRepo("onus/t3", (r) => {
  lockSprint(r, "t3", ["--max-runs", "2"]);
  r.commit("plan: t3");
  r.put("app.txt", "hello\n");
  if (hook(r).code !== 2) fail("the hook does not keep the session at run 1 of 2");
  r.put("app.txt", "hello 2\n");
  const h = hook(r);
  if (h.code !== 0 || !/capped: runs 2 of 2/.test(`${h.out}${h.err}`)) fail(`the hook at the runs cap: exit ${h.code}\n${h.out}${h.err}`);
});

console.log("The Stop hook counts the transcript's tokens with no cache reads, and lets the session stop at --max-tokens or another cap, with BLOCKED.md.");
