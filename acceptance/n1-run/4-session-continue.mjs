// A start that does part of the work (one start allowed), then a second `onus run`: the first call gives the start
// command a UUID in $ONUS_SESSION and the prompt; the id is kept in onus-session-s1 of the git folder; the second
// call uses the continue command with the same $ONUS_SESSION.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { check, fail, planned, UUID } from "./lib.mjs";

check(() => {
  const f = planned();
  const prompt = join(f.out, "prompt.txt");
  writeFileSync(prompt, "Say hello in app.txt.\n");
  const start = 'echo "start $ONUS_SESSION" >> "$OUT/calls"; printf %s "$ONUS_PROMPT" > "$OUT/start-prompt"; echo half > app.txt';
  const resume = 'echo "continue $ONUS_SESSION" >> "$OUT/calls"; echo hello > app.txt';
  const first = f.run(start, resume, "--prompt", prompt, "--max", "1");
  const id = f.session();
  const calls1 = f.seen("calls");
  const given = calls1[0]?.slice("start ".length) ?? "";
  if (calls1.length !== 1 || !calls1[0].startsWith("start ") || !UUID.test(given)) fail(`first call: wanted one start with a UUID in $ONUS_SESSION; got ${JSON.stringify(calls1)} (${first.short})`);
  if (id !== given) fail(`first call: wanted onus-session-s1 in the git folder to hold ${given}; got ${JSON.stringify(id)}`);
  const told = f.seen("start-prompt").join("\n");
  if (told !== "Say hello in app.txt.") fail(`first call: the start command got $ONUS_PROMPT ${JSON.stringify(told)}, not the --prompt file`);
  const second = f.run(start, resume, "--max", "1");
  const calls2 = f.seen("calls").slice(1);
  if (calls2.length !== 1 || calls2[0] !== `continue ${id}`) fail(`second call: wanted one call of the continue command with ONUS_SESSION=${id}; got ${JSON.stringify(calls2)} (${second.short})`);
  if (second.code !== 0) fail(`second call: wanted pass (exit 0) after the continue; got exit ${second.code}, "${second.last}"`);
  return `start got a UUID in ONUS_SESSION and the prompt, the id was kept in onus-session-s1; the second onus run used the continue command with the same id and passed`;
});
