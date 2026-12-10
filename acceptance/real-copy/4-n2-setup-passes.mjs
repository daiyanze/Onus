// level: surface
// The locked check acceptance/n2-setup/3-setup-fails.mjs stays as it is (the work changes no
// file of acceptance/n2-setup/) and passes: exit 0. On macOS it fails before the work.
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { ROOT, changedFiles, check, env, fail, range } from "./lib.mjs";

check(() => {
  const touched = changedFiles(range()).filter((f) => f.startsWith("acceptance/n2-setup/"));
  if (touched.length) fail(`the work changes files of acceptance/n2-setup/: ${touched.join(", ")}`);
  const r = spawnSync("node", [join("acceptance", "n2-setup", "3-setup-fails.mjs")], { cwd: ROOT, encoding: "utf8", env, timeout: 300_000 });
  if (r.status !== 0) fail(`node acceptance/n2-setup/3-setup-fails.mjs gave exit ${r.status}: ${((r.stderr || r.stdout) ?? "").trim().split("\n")[0].slice(0, 400)}`);
  const said = (r.stdout ?? "").trim().split("\n").pop();
  return `acceptance/n2-setup/3-setup-fails.mjs is unchanged and passes (exit 0): ${said}`;
});
