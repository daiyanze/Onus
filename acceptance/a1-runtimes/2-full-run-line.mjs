// The runtimes section shows one full `onus run` line with --start and --continue.
import { fail, runtimeSection } from "./lib.mjs";

const joined = runtimeSection().replace(/\\\r?\n/g, " "); // a line continued with a backslash is one line
const line = joined.split("\n").find((l) => /onus(\.mjs)?\s+run\s+\S/.test(l) && l.includes("--start") && l.includes("--continue"));
if (!line) fail("the runtimes section shows no `onus run <sprint>` line with both --start and --continue");
if (!/ONUS_PROMPT/.test(line)) fail("the `onus run` line is not a full one: its commands do not use $ONUS_PROMPT");

console.log("ok: the runtimes section shows a full `onus run` line with --start and --continue");
