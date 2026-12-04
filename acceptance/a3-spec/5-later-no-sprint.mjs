// `onus spec` fails a spec where an area is `later` and names no sprint.
import { check, fails, good, spec } from "./lib.mjs";

check(() => {
  const { run } = good();
  fails(run(spec({ rows: { "outside services": ["later", ""] } })), /outside|later|sprint/i, "the area 'outside services' with `later` and an empty third cell");
  return "ok: `onus spec` passes the good spec, and fails a `later` with no sprint with a line that names the area, the state or the sprint";
});
