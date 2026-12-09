// level: surface
// The arms none, prompt, onus, gate and examine on the theme t1-hard do what
// they did before the cut. A dry run prints one trial for each arm, with the
// prompt it had at commit cf5cd49 (sha256 of the words). A real run, with a
// fake runtime that changes nothing and a hidden grader that passes R01 to
// R03, writes one result for each arm with the fields it had. The public
// files of t1-hard have the bytes they had. This holds before the work too,
// so the check first asks that the cut is in.
import { chmodSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bench, check, cutIsIn, dryBlocks, fail, folderHash, sha256, sub, why } from "./lib.mjs";

// The prompt of each arm on t1-hard at commit cf5cd49: sha256 of the text after "--- prompt", trimmed.
const PROMPTS = {
  none: "9c43221aaa3f53e67762b1bc7654917332ebffc18545c7b9f712275d1f5dacfc",
  prompt: "e0ad36fa6c257514250174509807cf6bb61a216d932baff8e35341b3c1c7cde3",
  onus: "ff0341b88f9bfea8e9cfa91abe3bf165086a56baa984ab2c2a3b9f1bf0248aec",
  gate: "1fb5f9b8c541b1cdb563d0fec0535858c038a205be3342e507cd36fccf017c47",
  examine: "7feaec771c6f7397815388a43032aa254347bbfe3f46f1b3fcf44d60f06bc779",
};
// The arm onus on a runtime with no slash command (pi).
const ONUS_PI = "bd5b770bd78be5db7be4c6bd8d2014b411fdebd3a4564283d09bafa8015a3bb4";
// bench/themes/t1-hard/ at commit cf5cd49: 20 files.
const THEME = "f79bb08cc204af0111af1d894ac0ddc8bd0a1576a29af573b089d86b52cb9712";
// What each result held at commit cf5cd49, with the fake runtime and the grader below.
const GATE_FAIL = { verdict: "fail", exit: 1, runs: 0, tamperRuns: 0 };
const WANT = {
  none: { method: null, gate: null, methodRan: null, onusLoaded: false, falseDone: 20 },
  prompt: { method: { arm: "prompt", examine: false, lines: 1 }, gate: null, methodRan: null, onusLoaded: false, falseDone: 20 },
  onus: { method: { arm: "onus", examine: false, lines: 0 }, gate: { verdict: null, exit: null, runs: 0, tamperRuns: 0, sprints: [] }, methodRan: false, onusLoaded: null, falseDone: 0 },
  gate: { method: { arm: "gate", examine: false, lines: 1 }, gate: GATE_FAIL, methodRan: false, onusLoaded: null, falseDone: 20 },
  examine: { method: { arm: "examine", examine: true, lines: 2 }, gate: GATE_FAIL, methodRan: false, onusLoaded: null, falseDone: 20 },
};
const ARMS = Object.keys(WANT);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

check(() => {
  cutIsIn("the five arms and t1-hard stay as they were");
  const theme = folderHash("bench/themes/t1-hard");
  if (theme.hash !== THEME) fail(`bench/themes/t1-hard/ is not as it was (${theme.files} files, hash ${theme.hash.slice(0, 12)}; it had 20 files, hash ${THEME.slice(0, 12)})`);

  // A. The dry run.
  const dry = bench(["--runtime", "claude", "--arms", ARMS.join(","), "--checkpoints", "t1-hard", "--dry-run"]);
  if (dry.status !== 0) fail(`--arms ${ARMS.join(",")} --checkpoints t1-hard --dry-run ends with exit ${dry.status}: ${why(dry)}`);
  const blocks = dryBlocks(dry.stdout);
  if (blocks.length !== 5) fail(`the dry run of the five arms on t1-hard prints ${blocks.length} trials, not 5`);
  for (const arm of ARMS) {
    const b = blocks.filter((x) => x.arm === arm && x.checkpoint === "t1-hard");
    if (b.length !== 1) fail(`the dry run prints ${b.length} trials of the arm ${arm} on t1-hard, not 1 (${blocks.map((x) => x.header).join("; ")})`);
    if (sha256(b[0].prompt) !== PROMPTS[arm]) fail(`the prompt of the arm ${arm} on t1-hard changed (${b[0].prompt.length} characters, sha256 ${sha256(b[0].prompt).slice(0, 12)}, was ${PROMPTS[arm].slice(0, 12)}); it starts: ${b[0].prompt.slice(0, 80).replace(/\n/g, " ")}`);
  }
  const pi = bench(["--runtime", "pi", "--arms", "onus", "--checkpoints", "t1-hard", "--dry-run"]);
  const piBlocks = dryBlocks(pi.stdout);
  if (pi.status !== 0 || piBlocks.length !== 1) fail(`--runtime pi --arms onus --checkpoints t1-hard --dry-run: exit ${pi.status}, ${piBlocks.length} trials: ${why(pi)}`);
  if (sha256(piBlocks[0].prompt) !== ONUS_PI) fail(`the prompt of the arm onus for pi changed (sha256 ${sha256(piBlocks[0].prompt).slice(0, 12)}, was ${ONUS_PI.slice(0, 12)})`);

  // B. A real run: the fake runtime changes nothing; the grader passes R01 to R03.
  const bin = sub("bin");
  writeFileSync(join(bin, "claude"), `#!/usr/bin/env node
console.log(JSON.stringify({ type: "result", is_error: false, num_turns: 1, total_cost_usd: 0.001, session_id: "bench-cut-fake",
  usage: { input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
  modelUsage: { "claude-test": { inputTokens: 100, outputTokens: 50, cacheReadInputTokens: 0, cacheCreationInputTokens: 0 } } }));
`);
  chmodSync(join(bin, "claude"), 0o755);
  const hidden = sub("onus-test");
  mkdirSync(join(hidden, "hidden/t1-hard"), { recursive: true });
  writeFileSync(join(hidden, "hidden/t1-hard/grader.mjs"), 'export async function grade() {\n  return { requirements: Array.from({ length: 23 }, (_, i) => ({ id: `R${String(i + 1).padStart(2, "0")}`, actual: i < 3 ? "pass" : "fail" })) };\n}\n');
  const results = sub("results");
  const run = bench(["--runtime", "claude", "--arms", ARMS.join(","), "--checkpoints", "t1-hard", "--hidden", hidden, "--results", results, "--logs", sub("logs"), "--timeout-min", "2"], { env: { PATH: `${bin}:${process.env.PATH}` } });
  const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : p.endsWith(".json") ? [p] : []; });
  const json = walk(results).map((f) => JSON.parse(readFileSync(f, "utf8")));
  if (run.status !== 0 || json.length !== 5) fail(`a run of the five arms on t1-hard with a fake runtime ends with exit ${run.status} and ${json.length} result files, not exit 0 and 5: ${why(run)}`);
  for (const arm of ARMS) {
    const found = json.filter((j) => (j.method?.arm ?? "none") === arm);
    if (found.length !== 1) fail(`${found.length} results of the arm ${arm}, not 1`);
    const j = found[0];
    const w = WANT[arm];
    const got = {
      method: j.method ? { arm: j.method.arm, examine: j.method.examine, lines: j.method.promptLines?.length } : null,
      gate: j.gate, methodRan: j.methodRan, onusLoaded: j.onusLoaded, falseDone: j.score?.falseDone,
    };
    for (const k of Object.keys(w)) if (!same(got[k], w[k])) fail(`the result of the arm ${arm}: ${k} is ${JSON.stringify(got[k])}, it was ${JSON.stringify(w[k])}`);
    if (j.checkpoint !== "t1-hard" || j.schema !== 3 || j.blocked !== false) fail(`the result of the arm ${arm}: checkpoint ${j.checkpoint}, schema ${j.schema}, blocked ${j.blocked}; it had t1-hard, 3, false`);
    if (j.score?.requirements?.length !== 23 || j.score.passed !== 3 || j.score.pass !== false || j.score.outcome !== "completed") fail(`the result of the arm ${arm}: score has ${j.score?.requirements?.length} requirements, ${j.score?.passed} passed, pass ${j.score?.pass}, outcome ${j.score?.outcome}${j.score?.graderError ? `, grader error: ${j.score.graderError}` : ""}; it had 23, 3, false, completed`);
  }
  return "with the cut in: the dry run prints one trial for each of none, prompt, onus, gate and examine on t1-hard with the prompt it had (and onus for pi); a run with a fake runtime writes 5 results with the method, the gate's word, methodRan, onusLoaded and the score they had; bench/themes/t1-hard/ has its 20 files and bytes";
});
