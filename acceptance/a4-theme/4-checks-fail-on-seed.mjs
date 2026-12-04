// Criterion 4: each check file of the theme, run with node from the root of
// a copy of the seed, ends with an exit code that is not 0 and leaves the
// copy as it was. Each check gets its own fresh copy.
import { changed, check, no, seedCopy, sh, snapshot, theme, themeChecks, THEME } from "./lib.mjs";

await check(() => {
  const checks = themeChecks();
  if (!checks.length) no(`${THEME}/acceptance/ has no check file whose name starts with a digit`);
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const bad = [];
  for (const name of checks) {
    const copy = seedCopy();
    const before = snapshot(copy);
    const r = sh(process.execPath, [theme("acceptance", name)], { cwd: copy, env, timeout: 120_000 });
    if (r.status === 0) bad.push(`${name} ends with exit 0 on the seed`);
    else if (r.status === null) bad.push(`${name} did not end by itself (${r.signal ?? "timeout"})`);
    const diff = changed(before, snapshot(copy));
    if (diff.length) bad.push(`${name} changes the copy: ${diff.slice(0, 5).join(", ")}`);
  }
  if (bad.length) no(bad.join("; "));
  return `each of the ${checks.length} check files of ${THEME}/acceptance/ ends with an exit code that is not 0 on a copy of the seed and leaves the copy as it was`;
});
