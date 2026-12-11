// level: surface
// A check that states `// env: APP_MODE=test` and `// env: LIB_DIR=$ONUS_ROOT/lib`
// runs with the two variables, and `$ONUS_ROOT` is the root that the check
// has as ONUS_ROOT. A second check of the sprint, with no env line, does not
// have APP_MODE. Lock, verify and the gate take both.
import { fail, fixture, flow } from "./lib.mjs";
const f = fixture();
let msg;
try {
  f.put("acceptance/s1/1-with-env.mjs", `// level: surface\n// env: APP_MODE=test\n// env: LIB_DIR=$ONUS_ROOT/lib\nimport { readFileSync } from "node:fs";\nimport { join } from "node:path";\nconst e = process.env;\nif (!readFileSync("app.txt", "utf8").includes("hello")) { console.log("app.txt lacks hello"); process.exit(1); }\nif (e.APP_MODE !== "test") { console.log("APP_MODE is " + e.APP_MODE); process.exit(1); }\nif (e.LIB_DIR !== join(e.ONUS_ROOT, "lib")) { console.log("LIB_DIR is " + e.LIB_DIR + ", ONUS_ROOT is " + e.ONUS_ROOT); process.exit(1); }\nconsole.log("hello, with APP_MODE and LIB_DIR");\n`);
  f.put("acceptance/s1/2-no-env.mjs", `// level: surface\nimport { readFileSync } from "node:fs";\nif (!readFileSync("app.txt", "utf8").includes("hello")) { console.log("app.txt lacks hello"); process.exit(1); }\nif (process.env.APP_MODE !== undefined) { console.log("APP_MODE of another check is here: " + process.env.APP_MODE); process.exit(1); }\nconsole.log("hello, with no APP_MODE");\n`);
  msg = flow(f, () => f.put("app.txt", "hello\n"));
} finally { f.done(); }
if (msg) fail(`with a check that states two env lines and a check that states none, ${msg}`);
console.log("A check that states `env: NAME=value` runs with the variable; $ONUS_ROOT in the value is the root; another check does not get it.");
