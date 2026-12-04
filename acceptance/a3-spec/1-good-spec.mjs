// `onus spec` passes a good acceptance/SPEC.md: the five parts, 10 areas with
// the three states in use, three scenes whose check files exist, 38 lines.
import { check, passes, repo, spec } from "./lib.mjs";

check(() => {
  const { run } = repo();
  const text = spec();
  passes(run(text), "a good acceptance/SPEC.md");
  return `ok: \`onus spec\` gives exit 0 for a good acceptance/SPEC.md (${text.trimEnd().split("\n").length} lines, five parts, 10 areas, 3 scenes)`;
});
