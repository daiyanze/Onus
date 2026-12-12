// The --confirm message tells the agent to use `onus lock <sprint> --redo` for a change the person asks for, not to delete LOCK.json.
import { fail, withRepo } from "./repo.mjs";

for (const flags of [["--no-tests"], ["--tests", "node -e 0"]]) withRepo((r) => {
  const out = r.ok("lock", "s1", ...flags, "--confirm").out;
  const line = out.split("\n").find((l) => l.startsWith("Show this list to the person")) ?? fail(`no "Show this list" line: ${out.trim()}`);
  if (/delete/i.test(line)) fail(`the --confirm message still says to delete: ${line}`);
  if (!line.includes("onus lock s1 --redo")) fail(`the --confirm message does not name \`onus lock s1 --redo\`: ${line}`);
});

console.log("The --confirm message says to lock again with onus lock <sprint> --redo, not to delete LOCK.json.");
