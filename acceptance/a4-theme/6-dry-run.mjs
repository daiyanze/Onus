// Criterion 6: the dry run of the request exits 0, prints a prompt, and does
// not print `unknown checkpoint`. TMPDIR is a folder of the check's own, so a
// workspace the run leaves is removed with it.
import { check, no, root, sh, temp } from "./lib.mjs";

await check(() => {
  const own = temp("dry");
  const args = ["bench/run.mjs", "--runtime", "claude", "--arms", "none", "--checkpoints", "t1-hard", "--dry-run"];
  const r = sh(process.execPath, args, { cwd: root, env: { ...process.env, TMPDIR: own }, timeout: 120_000 });
  const all = `${r.stdout}\n${r.stderr}`;
  const last = all.trim().split("\n").filter((l) => /^\w*Error: /.test(l))[0] ?? all.trim().split("\n").slice(-1)[0] ?? "";
  if (/unknown checkpoint/i.test(all)) no(`node ${args.join(" ")} prints "unknown checkpoint"`);
  if (r.status !== 0) no(`node ${args.join(" ")} ends with exit ${r.status}: ${last.trim().slice(0, 200)}`);
  const prompt = (r.stdout.split("--- prompt\n")[1] ?? "").trim();
  if (!/t1-hard #1/.test(r.stdout) || prompt.length < 40) no(`the dry run prints no prompt for t1-hard (${prompt.length} characters after "--- prompt")`);
  return `node ${args.join(" ")} exits 0 and prints a prompt of ${prompt.length} characters for t1-hard, with no "unknown checkpoint"`;
});
