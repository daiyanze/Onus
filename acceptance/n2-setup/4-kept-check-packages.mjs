// Test: a kept check (`--keep`) that needs a package in node_modules (not in git):
// `onus ci` with a --setup that links node_modules passes; with no --setup it is tamper.
import { check, fail, repo, wantCi } from "./lib.mjs";

check(() => {
  const f = repo({ base: { ".gitignore": "node_modules/\n", "old.txt": "dead\n", ".onus/approaches/refactor.md": "# Approach: refactor\n" } });
  // The installed package: in the repository's node_modules, which git does not hold.
  f.put("node_modules/foo/package.json", '{ "name": "foo", "type": "module", "main": "index.js" }\n');
  f.put("node_modules/foo/index.js", 'export const word = () => "hello";\n');
  f.plan("s1", {
    "1-uses-foo.mjs": 'import { word } from "foo";\nif (word() !== "hello") process.exit(1);\nconsole.log("foo says hello");\n',
    "2-old-gone.sh": 'test ! -e old.txt && echo "old.txt is gone"\n',
  }, "--approach", "refactor", "--keep", "1-uses-foo.mjs");
  f.git("rm", "-q", "old.txt");
  f.commit("work");
  f.prove("s1");
  const none = f.ci({});
  if (!(none.code === 2 && none.last.startsWith("ci: tamper") && none.all.includes("a kept check fails at the plan commit: 1-uses-foo.mjs")))
    fail(`with no --setup: wanted exit 2, "ci: tamper" and "a kept check fails at the plan commit: 1-uses-foo.mjs"; got exit ${none.code}, "${none.last}"`);
  const linked = f.ci({}, "--setup", 'ln -s "$ONUS_ROOT/node_modules" node_modules');
  wantCi(linked, 0, "pass", `with --setup that links node_modules (${linked.all.trim().split("\n").join(" | ")})`);
  return "a kept check that needs node_modules: onus ci with a --setup that links node_modules passes (exit 0); with no --setup it is tamper (exit 2)";
});
