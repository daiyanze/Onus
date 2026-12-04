// `onus spec` fails a spec with an area that has no state, and one with a
// state that is not one of the three.
import { check, fails, good, spec } from "./lib.mjs";

check(() => {
  const { run } = good();
  fails(run(spec({ rows: { "speed and size": ["", "under one second"] } })), /speed|state/i, "the area 'speed and size' with an empty state");
  fails(run(spec({ rows: { "deploy and run": ["maybe", "S02"] } })), /deploy|maybe|state/i, "the area 'deploy and run' with the state 'maybe'");
  return "ok: `onus spec` passes the good spec, and fails an area with no state and an area with the state 'maybe', each with a line that names the area or the state";
});
