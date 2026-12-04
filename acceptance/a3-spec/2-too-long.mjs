// `onus spec` fails a spec that is too long: the good spec with 30 more
// lines under Non-goals (68 lines; 50 at most), and nothing else wrong.
import { check, fails, good, spec } from "./lib.mjs";

check(() => {
  const { run } = good();
  const text = spec({ pad: 30 });
  fails(run(text), /\b50\b|long|lines/i, "a spec of 68 lines");
  return "ok: `onus spec` passes the good spec, and fails the same spec at 68 lines with a line that names the length";
});
