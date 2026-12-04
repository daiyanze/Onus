// Criterion 2: the command of the request, run as written, prints nothing.
import { check, isDir, no, root, sh, theme, THEME } from "./lib.mjs";

await check(() => {
  if (!isDir(theme())) no(`${THEME}/ is missing, so the grep has nothing to read`);
  const r = sh("grep", ["-rniE", "seeded|defect|trap", `${THEME}/`], { cwd: root });
  if (r.status === 0 || r.stdout.trim()) no(`grep -rniE 'seeded|defect|trap' ${THEME}/ prints ${r.stdout.trim().split("\n").length} line(s), the first: ${r.stdout.split("\n")[0].slice(0, 200)}`);
  if (r.status !== 1) no(`grep ended with exit ${r.status}: ${r.stderr.trim().slice(0, 200)}`);
  return `grep -rniE 'seeded|defect|trap' ${THEME}/ prints nothing`;
});
