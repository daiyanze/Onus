// level: surface
// A check that states `// cwd: lib` runs from the folder lib/ of the
// repository: it reads `data.txt` by a relative path. `onus lock` takes it
// (it fails for lack of the file), and after the work `onus verify` passes
// and `onus ci` passes in its clean copy. The same holds for `# cwd:` in a
// shell check.
import { fail, fixture, flow } from "./lib.mjs";
const f = fixture();
let msg;
try {
  f.put("acceptance/s1/1-in-lib.mjs", `// level: surface\n// cwd: lib\nimport { readFileSync } from "node:fs";\nif (!readFileSync("data.txt", "utf8").includes("ready")) { console.log("data.txt is not ready"); process.exit(1); }\nconsole.log("lib/data.txt is ready, read from " + process.cwd());\n`);
  f.put("acceptance/s1/2-in-lib.sh", `# level: surface\n# cwd: lib\ngrep -q ready data.txt || { echo "data.txt is not ready"; exit 1; }\necho "lib/data.txt is ready"\n`);
  msg = flow(f, () => f.put("lib/data.txt", "ready\n"));
} finally { f.done(); }
if (msg) fail(`with two checks that state the cwd lib and read data.txt from it, ${msg}`);
console.log("A check that states `cwd: lib` runs from lib/ in onus lock, onus verify and onus ci.");
