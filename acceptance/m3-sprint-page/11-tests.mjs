// level: test
// Each new rule has a test: the test files under scripts/ that are new or changed since the base hold at least 3 new
// tests; together they name `--sprint`, the forms "tamper, do not merge" and "blocked, the owner decides" (the order
// of the worst), and " more: " (the limits); and the new tests pass when node runs them alone (by their names, not
// the whole test command).
import { spawnSync } from "node:child_process";
import { ROOT, check, esc, fail, span } from "./lib.mjs";

const names = (src) => [...(src ?? "").matchAll(/(?:^|[^\w.])(?:test|it)\s*\(\s*(["'`])((?:\\.|(?!\1).)*)\1/gm)].map((m) => m[2]);

check(() => {
  const s = span();
  const files = s.files("scripts").filter((f) => /\.test\.mjs$/.test(f) && s.at(f) !== s.was(f));
  if (!files.length) fail(`no test file under scripts/ is new or changed since ${s.base}`);
  const fresh = files.flatMap((f) => { const old = new Set(names(s.was(f))); return names(s.at(f)).filter((n) => !old.has(n)); });
  if (fresh.length < 3) fail(`${files.join(", ")}: ${fresh.length} new tests; the new rules of onus brief --sprint (the requests against the base, the worst form, the joined lines, no page, the limits) need at least 3`);
  const text = files.map((f) => s.at(f)).join("\n");
  const lack = ["--sprint", "tamper, do not merge", "blocked, the owner decides", " more: "].filter((w) => !text.includes(w));
  if (lack.length) fail(`the new tests do not show: ${lack.map((w) => JSON.stringify(w)).join(", ")}`);
  const r = spawnSync(process.execPath, ["--test", "--test-reporter=tap", ...fresh.flatMap((n) => ["--test-name-pattern", `^${esc(n)}$`]), ...files], { cwd: ROOT, encoding: "utf8", timeout: 60_000 });
  const pass = Number(/^# pass (\d+)/m.exec(r.stdout)?.[1] ?? 0);
  if (r.status !== 0) fail(`the new tests fail (exit ${r.status}): ${r.stdout.split("\n").filter((l) => /^\s*not ok/.test(l)).join("; ") || r.stderr.trim()}`);
  if (pass < fresh.length) fail(`${pass} of the ${fresh.length} new tests ran and passed`);
  return `${fresh.length} new tests in ${files.join(", ")} show onus brief --sprint, the order of the worst form and the limits, and pass when run alone.`;
});
