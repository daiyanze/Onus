// Real surface: the exit of `onus probe --blocks` is 0. In the form `--base main` on a sprint that passes: exit 0 and
// the blocks report. On a sprint that fails at the head (a later commit breaks a.txt): exit 0, and no check is given
// as "it passes whatever these files say".
import { BOUND, FREE, FREE_PARAGRAPHS, blocksRepo, check, fail, whatever, wantBlocks } from "./lib.mjs";

check(() => {
  const good = blocksRepo();
  wantBlocks(good.probe({}, "--base", "main", "--blocks"), FREE, BOUND, FREE_PARAGRAPHS, "onus probe --base main --blocks");
  const f = blocksRepo();
  f.put("a.txt", "goodbye\n");
  f.commit("break a.txt");
  const r = f.probe({}, "s1", "--blocks");
  if (r.code !== 0) fail(`onus probe s1 --blocks on a sprint that fails gave exit ${r.code}, wanted 0: ${r.short}`);
  const given = whatever(r, [...FREE, ...BOUND]);
  if (given.length) fail(`onus probe --blocks on a sprint that fails gives ${given.join(", ")}:\n${r.all.trim()}`);
  return "onus probe --blocks gives exit 0 with its report (form --base main), and exit 0 with no blocks report for a sprint that fails";
});
