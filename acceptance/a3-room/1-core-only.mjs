// Done when: `scripts/onus.mjs` has no `ci` code and is 360 lines at most.
// It still holds `lock`, `verify` and `run` (true before the work; it must stay).
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { CORE, ROOT, broken, check, fail, read } from "./lib.mjs";

const LIMIT = 360;

check(async () => {
  const text = read(CORE);
  const core = await import(pathToFileURL(join(ROOT, CORE)).href).catch((e) => broken(`${CORE} does not load: ${e.message}`));
  for (const name of ["lock", "verify", "run"]) if (typeof core[name] !== "function") broken(`${CORE} does not export the function ${name}: it holds lock, verify and run`);

  if ("ci" in core) fail(`${CORE} exports \`ci\`: the gate is not in this file`);
  const code = text.split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
  const made = /\bfunction\s*\*?\s*ci\s*\(|\b(?:const|let|var)\s+ci\s*=|(?:^|[\s,{])ci\s*[:=]\s*(?:async\s*)?(?:function\b|\([^)]*\)\s*=>|\w+\s*=>)|^\s*(?:async\s+)?ci\s*\([^)]*\)\s*\{/m.exec(code);
  if (made) fail(`${CORE} makes a function \`ci\` ("${made[0].trim()}"): the gate is not in this file`);
  const count = text.replace(/\n$/, "").split("\n").length;
  if (count > LIMIT) fail(`${CORE} is ${count} lines: ${LIMIT} at most`);

  return `${CORE} exports lock, verify and run, makes no function \`ci\`, and is ${count} lines (${LIMIT} at most)`;
});
