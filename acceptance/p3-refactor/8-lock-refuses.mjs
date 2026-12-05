// Criterion 8: `onus lock` refuses `--keep` with no approach or with an
// approach that is not `refactor`; for a file that is not a check of the
// sprint; when the kept check fails now; and when each check is kept (one
// check must fail now). A check with no `--keep` must still fail now.
// Proved on the real surface. Each refusal has a twin that differs in the
// one thing the rule names, and the twin locks (exit 0): so the refusal
// comes from the rule. A refusal is an exit that is not 0, a message and
// no LOCK.json.
import { LOCAL, PASSES, check, failsUntil, locks, project, refuses } from "./lib.mjs";

const KEEP = ["--keep", "1-behaviour.sh"];
/** A new project for each lock: one kept check that passes, one check that fails, and `more`. */
const make = (more = {}, files = {}) => {
  const p = project({ ".onus/approaches/rename.md": LOCAL.replace("refactor", "rename"), ...files });
  p.sprint({ "1-behaviour.sh": PASSES, "2-structure.sh": failsUntil("lib/add.sh"), ...more });
  return p;
};

check(() => {
  locks(make(), "the twin: the approach refactor and one kept check that passes", "--approach", "refactor", ...KEEP);
  refuses(make(), "--keep with no approach", ...KEEP);
  refuses(make(), "--keep with the approach rename, which is not refactor", "--approach", "rename", ...KEEP);
  refuses(make(), "--keep with the shipped approach text-to-checks", "--approach", "text-to-checks", ...KEEP);

  const helper = { "lib.sh": PASSES };
  locks(make(helper), "the twin: a helper file in the sprint, not kept", "--approach", "refactor", ...KEEP);
  refuses(make(helper), "--keep of lib.sh, a helper file and not a check", "--approach", "refactor", ...KEEP, "--keep", "lib.sh");
  refuses(make(), "--keep of 7-ghost.sh, a file that is not there", "--approach", "refactor", ...KEEP, "--keep", "7-ghost.sh");
  const other = make();
  other.sprint({ "5-other.sh": PASSES, "6-fails.sh": failsUntil("x") }, "t");
  refuses(other, "--keep of 5-other.sh, a check of the sprint t and not of s", "--approach", "refactor", ...KEEP, "--keep", "5-other.sh");

  const failing = { "3-shape.sh": failsUntil("lib/sub.sh") };
  locks(make(failing), "the twin: two checks that fail now, not kept", "--approach", "refactor", ...KEEP);
  refuses(make(failing), "--keep of 3-shape.sh, which fails now", "--approach", "refactor", ...KEEP, "--keep", "3-shape.sh");

  const all = project();
  all.sprint({ "1-behaviour.sh": PASSES, "2-output.sh": PASSES });
  refuses(all, "each check is kept: no check fails now", "--approach", "refactor", ...KEEP, "--keep", "2-output.sh");
  const lone = project();
  lone.sprint({ "1-behaviour.sh": PASSES });
  refuses(lone, "the one check of the sprint is kept", "--approach", "refactor", ...KEEP);

  const passing = { "3-output.sh": PASSES };
  locks(make(passing), "the twin: the second passing check is kept too", "--approach", "refactor", ...KEEP, "--keep", "3-output.sh");
  refuses(make(passing), "3-output.sh has no --keep and passes now", "--approach", "refactor", ...KEEP);
  return "onus lock refuses --keep with no approach, with an approach that is not refactor, for a helper file, a missing file and a check of another sprint, for a kept check that fails now, when each check is kept, and when a check with no --keep passes now; each twin with the fault removed locks";
});
