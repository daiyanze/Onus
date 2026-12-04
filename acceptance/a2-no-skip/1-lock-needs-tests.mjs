// Done when: on a fixture with a test file, `onus lock <sprint>` with no
// --tests is refused and names the two options; with --tests or --no-tests it
// locks. On a fixture with no test file, `onus lock <sprint>` locks as before.
import { TEST_PATH, TEST_TEXT, broken, check, fail, repo } from "./lib.mjs";

const LOCK = "acceptance/s1/LOCK.json";
const withTest = () => { const f = repo({ [TEST_PATH]: TEST_TEXT }); f.sprint("s1"); return f; };

check(() => {
  // Today's behaviour, which must stay: no test file, and a file under acceptance/ is not a project test.
  const none = repo();
  none.sprint("s1");
  none.put("acceptance/s1/helper.test.sh", "echo helper\n");
  let r = none.onus("lock", "s1");
  if (r.code !== 0 || !none.has(LOCK)) broken(`no test file: onus lock s1 gave exit ${r.code}, wanted a lock: ${r.err}`);

  // Today's behaviour, which must stay: --tests locks.
  const named = withTest();
  r = named.onus("lock", "s1", "--tests", `sh ${TEST_PATH}`);
  if (r.code !== 0 || !named.has(LOCK)) broken(`a test file and --tests: onus lock gave exit ${r.code}, wanted a lock: ${r.err}`);

  // New: no silent skip.
  const bare = withTest();
  r = bare.onus("lock", "s1");
  if (r.code === 0 || bare.has(LOCK)) fail(`${TEST_PATH} is committed and onus lock s1 has no --tests: wanted a refusal and no LOCK.json, got exit ${r.code}${bare.has(LOCK) ? " and a LOCK.json" : ""}`);
  if (typeof r.code !== "number") fail(`onus lock s1 did not end with an exit code: ${r.err}`);
  for (const option of ["--tests", "--no-tests"]) if (!r.all.includes(option)) fail(`the refusal does not name ${option}: ${r.err || r.last}`);

  const said = withTest();
  r = said.onus("lock", "s1", "--no-tests");
  if (r.code !== 0 || !said.has(LOCK)) fail(`a test file and --no-tests: wanted a lock, got exit ${r.code}: ${r.err}`);

  return "onus lock refuses a repository with a test file and no --tests, names --tests and --no-tests, locks with either one, and locks as before with no test file";
});
