// `verify` returns the state, for `onus run`: the value verify() gives is the state of the log line.
import { rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { CLI, check, fail, planned } from "./lib.mjs";

check(async () => {
  const f = planned();
  f.put("app.txt", "work\n");
  const { verify } = await import(pathToFileURL(CLI).href);
  const cwd = process.cwd();
  let r;
  try { process.chdir(f.root); r = verify(f.root, "s1", {}); } finally { process.chdir(cwd); rmSync(join(f.root, "evidence"), { recursive: true, force: true }); }
  const want = f.tree();
  if (r?.state !== want) fail(`wanted verify() to return state ${want}; got ${JSON.stringify(r?.state)} (keys: ${Object.keys(r ?? {}).join(", ")})`);
  return `verify() returns the state (${want.slice(0, 12)}), the tree id of the work tree`;
});
