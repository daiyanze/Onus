// Criterion 15: the verdict refuses results of two bench hashes, of a hash
// that is not the current one, of two models, and of two method commits in
// one arm. First the same set with none of these: it gets a verdict.
import { check, KEEP, no, resultSet, shown, verdict, why } from "./lib.mjs";
import { benchHash } from "../../bench/lib/hash.mjs";

await check(() => {
  const HASH = benchHash();
  const ok = verdict(resultSet(HASH, KEEP()));
  if (ok.status !== 0 || !/^ships: /.test(ok.last)) no(`results of gate and examine with one hash, one model and one method commit get no verdict: ${shown(ok)}`);
  const cases = [
    ["results of two bench hashes", (r, i) => { if (i % 2) r.bench = "000000000000"; }],
    ["results of a hash that is not the current one", (r) => { r.bench = "000000000000"; }],
    ["results of two models", (r, i, arm) => { if (arm === "examine" && i === 0) { r.model = "other-model"; r.modelReported = "other-model"; } }],
    ["results of two method commits in the arm examine", (r, i, arm) => { if (arm === "examine" && i === 0) { r.method.sha = "def5678"; r.method.label = "0.0.0+def5678"; r.arm = "examine-0.0.0+def5678"; } }],
    ["results of two method commits in the arm gate", (r, i, arm) => { if (arm === "gate" && i === 0) { r.method.sha = "def5678"; r.method.label = "0.0.0+def5678"; r.arm = "gate-0.0.0+def5678"; } }],
  ];
  for (const [what, tweak] of cases) {
    const v = verdict(resultSet(HASH, KEEP(), tweak));
    if (v.status === 0) no(`${what} are not refused: ${shown(v)}`);
    if (v.lines.some((l) => /^ships: /.test(l))) no(`${what}: exit ${v.status}, and a line of ships is still printed: ${JSON.stringify(v.last)}`);
    if (!(v.stderr ?? "").trim() || /^(Type|Reference|Syntax|Range)Error\b/m.test(v.all)) no(`${what}: exit ${v.status} with ${JSON.stringify(why(v))}: a crash or silence, not a refusal`);
  }
  return "a set of gate and examine results with one hash, one model and one method commit gets a verdict; two bench hashes, a hash that is not the current one, two models, and two method commits in gate or in examine are each refused with an exit that is not 0 and no line of ships";
});
