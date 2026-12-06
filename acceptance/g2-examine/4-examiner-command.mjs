// level: surface
// Real surface: in a fixture, s1 is done with its evidence. `onus examine s1 --base main` with ONUS_EXAMINER set to
// `sh <path>/examiner.sh` starts that command one time, with a prompt in $ONUS_PROMPT. Then `onus verify s1` runs
// with no ONUS_ variable. A file of evidence/ (just after the examine run, or after that verify) names the command,
// word for word: the evidence of the examine run says how the examiner was started. examine.md and sprint.md name
// no model (Onus names no model).
import { check, fail, repo, wantStarted, workflow } from "./lib.mjs";

const MODEL = /\b(claude|opus|sonnet|haiku|gpt-?\d|gemini|codex|llama|mistral)\b/i;

check(() => {
  const f = repo();
  f.request("s1", "hello", "app.txt");
  const e = f.examine("s1", "main");
  wantStarted(e, "--base main");
  const v = f.onus(["verify", "s1", "--base", "main"]);
  const after = f.evidence();
  const files = [...Object.entries(e.evidence), ...Object.entries(after)];
  const named = files.filter(([, text]) => text.includes(e.command)).map(([p]) => `evidence/${p}`);
  if (!named.length) fail(`no file of evidence/ names the examiner command "${e.command}" (after the examine run: ${Object.keys(e.evidence).join(", ") || "none"}; after onus verify, exit ${v.code}: ${Object.keys(after).join(", ") || "none"})`);
  for (const name of ["examine", "sprint"]) {
    const m = MODEL.exec(workflow(name));
    if (m) fail(`${name}.md names a model: ${m[0]}`);
  }
  return `onus examine started the ONUS_EXAMINER command one time with $ONUS_PROMPT, and ${[...new Set(named)].join(", ")} names that command; the workflows name no model`;
});
