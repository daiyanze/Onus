// level: surface
// The paths of the onus-test and json-server checkouts come from options
// and from environment variables. The names are read from
// `node bench/proof.mjs --help` and its source (an option with onus-test
// or hidden in its name, one with json-server or base-repo; a variable
// with ONUS_TEST, one with JSON_SERVER). Given only by options, and then
// only by variables, the paths reach the run: the self-test runs in that
// onus-test checkout with that json-server checkout.
import { realpathSync } from "node:fs";
import { relative } from "node:path";
import { check, fail, pathsFor, proof, proofNames, selftests, why, world } from "./lib.mjs";

const real = (p) => { try { return realpathSync(p); } catch { return p; } };

await check(() => {
  const n = proofNames();
  if (!n.testOpt) fail("bench/proof.mjs has no option for the path of the onus-test checkout (no --...onus-test... or --hidden in --help or the source)");
  if (!n.jsOpt) fail("bench/proof.mjs has no option for the path of the json-server checkout (no --...json-server... or --base-repo in --help or the source)");
  if (!n.testEnv.length) fail("bench/proof.mjs reads no environment variable for the onus-test checkout (no name with ONUS_TEST in --help or the source)");
  const said = [];
  for (const use of ["options", "env"]) {
    const w = world({ name: `w-${use}` });
    const paths = pathsFor(w, { use });
    const r = proof(w, ["--stage", "smoke", "--dry-run"], { input: "y\n", paths });
    const st = selftests(w)[0];
    const how = use === "options" ? `--${n.testOpt} and --${n.jsOpt}` : `${n.testEnv.join("/")} and ${n.jsEnv.join("/")}`;
    if (!st) fail(`with the paths given only by ${how}, the self-test does not run (exit ${r.status}): ${why(r)}`);
    if (relative(real(w.test), real(st.cwd)).startsWith("..")) fail(`with the paths given only by ${how}, the self-test ran in ${st.cwd}, not in the given onus-test checkout`);
    if (real(st.js ?? "") !== real(w.js)) fail(`with the paths given only by ${how}, the self-test got JSON_SERVER_REPO=${st.js}, not the given json-server checkout`);
    said.push(how);
  }
  return `the two paths reach the run when given only by options (${said[0]}) and only by variables (${said[1]})`;
});
