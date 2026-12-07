// The trial runs Claude Code with no user plugins or hooks: a file of the trial folder holds a `claude` command
// with `--setting-sources` or a `CLAUDE_CONFIG_DIR=` setting, for both the start and the continue command.
import { check, fail, trial } from "./lib.mjs";

const CLEAN = /(--setting-sources[ =]\S+|CLAUDE_CONFIG_DIR=\S+)/;

check(() => {
  const t = trial();
  const lines = t.text.split("\n").filter((l) => /\bclaude\b[^\n]*-p\b/.test(l));
  const start = lines.find((l) => /--session-id/.test(l) && CLEAN.test(l));
  const resume = lines.find((l) => /--resume/.test(l) && CLEAN.test(l));
  if (!start || !resume) fail(`no Claude Code ${!start ? "start (--session-id)" : "continue (--resume)"} command in ${t.dir}/ that runs with no user plugins or hooks (--setting-sources or CLAUDE_CONFIG_DIR=); claude lines: ${JSON.stringify(lines)}`);
  return `the trial in ${t.dir}/ starts and continues Claude Code with ${start.match(CLEAN)[1]} / ${resume.match(CLEAN)[1]}, so no user plugin or hook is in its context`;
});
