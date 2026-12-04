// `onus spec` fails a spec whose scene names a check file that does not exist.
import { CHECKS, check, fails, good, spec } from "./lib.mjs";

check(() => {
  const { run } = good();
  const gone = "acceptance/s01/2-no-such-check.sh";
  fails(run(spec({ checks: [CHECKS[0], gone, CHECKS[2]] })), /2-no-such-check\.sh/, `a scene with the check ${gone}, which is not there`);
  return `ok: \`onus spec\` passes the good spec, and fails a scene whose check file does not exist with a line that names the path`;
});
