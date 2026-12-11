// level: surface
// The Stop hook (`onus verify --hook`) with no lock: a turn that `/onus` started, and a turn that `/lead` started,
// each stop once with exit 2. The message names `onus lock` and `onus verify`, and no subagent. A turn that no
// command of Onus started is not stopped.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { ONUS, fail, sh, clean, repo } from "./lib.mjs";
const { dir } = repo();
try {
  const run = (name) => {
    const transcript = join(dir, `${name}.jsonl`);
    const text = name === "none" ? "add a flag" : `<command-message>${name}</command-message>\n<command-name>/${name}</command-name>\n<command-args>"add a flag"</command-args>`;
    writeFileSync(transcript, `${JSON.stringify({ type: "user", message: { role: "user", content: text } })}\n`);
    return sh(dir, "node", [ONUS, "verify", "--hook"], { input: JSON.stringify({ transcript_path: transcript, stop_hook_active: false }) });
  };
  for (const name of ["onus", "lead", "onus:lead"]) {
    const r = run(name);
    if (r.exit !== 2) fail(`a turn that /${name} started, with no lock: the hook gives exit ${r.exit}, wanted 2: ${r.all.trim()}`);
    if (!/onus lock/.test(r.all) || !/onus verify/.test(r.all)) fail(`the hook's message for /${name} does not name onus lock and onus verify: ${r.all.trim()}`);
    if (name === "onus" && /subagent/i.test(r.all)) fail(`the hook's message for /onus names a subagent: ${r.all.trim()}`);
  }
  const n = run("none");
  if (n.exit !== 0) fail(`a turn that no command of Onus started is stopped: exit ${n.exit}`);
} finally { clean(dir); }
console.log("The Stop hook stops once a turn that /onus or /lead started with no lock, and its message for /onus names no subagent.");
