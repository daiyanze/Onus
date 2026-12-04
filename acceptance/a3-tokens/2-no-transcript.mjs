// Criterion 2: with no transcript, `onus tokens <sprint>` says so and exits
// non-zero. The same sprint with its transcripts exits 0, so the refusal is
// about the transcript and nothing else.
import { check, fail, rows, sprint } from "./lib.mjs";

check(() => {
  const s = sprint();
  const none = s.onus(["tokens", "s1"]);
  const said = `${none.stdout}\n${none.stderr}`;
  if (none.code === 0) fail("onus tokens s1 with no transcript: wanted a non-zero exit, got 0");
  if (!/transcript|\.jsonl/i.test(said)) fail(`onus tokens s1 with no transcript: wanted a message that names the transcript, got exit ${none.code} and "${none.err || none.stdout.trim()}"`);
  if (Object.keys(rows(none.stdout)).length) fail("onus tokens s1 with no transcript: it printed rows of the table");
  const some = s.onus(["tokens", "s1", ...s.files]);
  if (some.code !== 0) fail(`onus tokens s1 with its transcripts: wanted exit 0, got exit ${some.code} (${some.err})`);
  return `onus tokens with no transcript exits ${none.code} and says that a transcript is missing; with the transcripts it exits 0`;
});
