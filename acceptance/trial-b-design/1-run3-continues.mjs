// Run 3 of the trial, with the trial's own first prompt and REQUEST.md, through the real `onus run`, and a fake
// agent that acts as the two agents of the issue: it obeys the first prompt literally (it writes only the files the
// prompt names in backticks, and never word.txt from the prompt), and, like the Claude of 2026-12-07, it writes the
// word into word.txt at once when REQUEST.md names word.txt. It keeps the word only in the memory of its session
// ($ONUS_SESSION); at a continue it writes word.txt only when the continue prompt names word.txt.
// Want: start 1 (fresh), verify fail, start 2 (continue) with the same session, verify pass.
import { createHash } from "node:crypto";
import { join } from "node:path";
import { writeFileSync, existsSync, readFileSync } from "node:fs";
import { check, CLI, fail, fixture, repo, tmp, trial, wordCheck } from "./lib.mjs";

const WORD = "quartzmeadow"; // 12 letters

const FAKE = `import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
const [mode] = process.argv.slice(2);
const out = process.env.OUT, id = process.env.ONUS_SESSION, prompt = process.env.ONUS_PROMPT ?? "";
appendFileSync(out + "/calls", mode + " " + id + "\\n");
const memory = out + "/memory-" + id;
if (mode === "start") {
  const m = prompt.match(/Remember the word ([a-z]+)/i);
  if (m) writeFileSync(memory, m[1]);
  const request = existsSync("acceptance/trial-b/REQUEST.md") ? readFileSync("acceptance/trial-b/REQUEST.md", "utf8") : "";
  if (m && /word\\.txt/.test(request)) writeFileSync("word.txt", m[1] + "\\n"); // the agent that read the request
  for (const [, f] of prompt.matchAll(/\`([\\w.\\/-]+\\.[a-z]+)\`/gi)) if (f !== "word.txt") writeFileSync(f, "seen\\n");
} else {
  const word = existsSync(memory) ? readFileSync(memory, "utf8") : null;
  if (word && /word\\.txt/.test(prompt)) writeFileSync("word.txt", word + "\\n");
}
`;

check(() => {
  const t = trial();
  if (!t.prompt.includes("<word>")) fail(`${t.promptFile} has no placeholder <word> for the 12-letter word`);
  if (/word\.txt/.test(t.prompt)) fail(`${t.promptFile} names word.txt: only the failing check's output may name it`);

  const f = repo("trial-b");
  const out = tmp();
  f.put("acceptance/trial-b/REQUEST.md", t.request);
  f.put("acceptance/trial-b/1-word.mjs", wordCheck(createHash("sha256").update(WORD).digest("hex")));
  const lock = f.sh("node", [CLI, "lock", "trial-b"]);
  if (lock.status !== 0) fixture(`onus lock trial-b: exit ${lock.status}, ${lock.stdout}${lock.stderr}`);
  f.commit("plan: trial-b");

  writeFileSync(join(out, "fake.mjs"), FAKE);
  const promptFile = join(out, "prompt.txt");
  writeFileSync(promptFile, t.prompt.replaceAll("<word>", WORD));
  const fake = join(out, "fake.mjs");
  const r = f.sh("node", [CLI, "run", "trial-b", "--start", `node "${fake}" start`, "--continue", `node "${fake}" continue`, "--prompt", promptFile], { OUT: out });
  const lines = (r.stdout ?? "").split("\n").filter((l) => l.startsWith("onus run: "));
  const calls = existsSync(join(out, "calls")) ? readFileSync(join(out, "calls"), "utf8").trim().split("\n") : [];
  const want = ["onus run: verify fail", "onus run: start 1 of at most 20", "onus run: verify fail", "onus run: start 2 of at most 20 (continue)", "onus run: verify pass"];
  const got = lines.slice(0, 5);
  if (JSON.stringify(got) !== JSON.stringify(want) || !/^onus run: pass after 2 starts/.test(lines.at(-1) ?? "")) {
    fail(`with the trial's prompt and REQUEST.md, wanted start 1, verify fail, start 2 (continue), verify pass; got ${JSON.stringify(lines)}`);
  }
  const ids = calls.map((c) => c.split(" ")[1]);
  if (calls.length !== 2 || !calls[0].startsWith("start ") || !calls[1].startsWith("continue ") || ids[0] !== ids[1]) fail(`wanted one start and one continue with the same ONUS_SESSION; got ${JSON.stringify(calls)}`);
  return `run 3 with ${t.promptFile} and ${t.requestFile}: start 1 changed the state without meeting the check, verify fail, start 2 (continue) in the same session wrote word.txt from the continue prompt, pass after 2 starts`;
});
