// At `onus lock --add`, a check that ends by a timeout is refused with its reason, is not added, and is not counted in `dropped`.
import { HELLO, LOCK, check, fail, fixture, repo } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("acceptance/s1/1-hello.sh", HELLO);
  const r0 = f.onus("lock", "s1");
  if (r0.code !== 0) fixture(`onus lock s1 gave exit ${r0.code}: ${r0.short}`);
  f.commit("plan: s1", "acceptance");
  const before = f.read(LOCK);
  f.put("acceptance/s1/2-slow.sh", "sleep 5\necho late\nexit 1\n");
  const r = f.onus("lock", "s1", "--add", "2-slow.sh", "--timeout", "1");
  const now = f.lock();
  const named = r.lines.some((l) => l.includes("2-slow.sh") && l.includes("timeout"));
  const added = (now.added ?? []).some((a) => a.file === "2-slow.sh") || Boolean(now.files?.["2-slow.sh"]);
  if (r.code === 0 || !named || added || (now.dropped ?? 0) !== 0 || f.read(LOCK) !== before)
    fail(`wanted a refusal at --add (exit not 0, a line with "2-slow.sh" and "timeout", the lock not changed, dropped 0); got exit ${r.code}, added ${added}, dropped ${now.dropped ?? 0}, lock ${f.read(LOCK) === before ? "the same" : "changed"}, output: ${r.short || "(none)"}`);
  return "onus lock --add refuses a check that ends by a timeout: exit not 0, a line names the file and \"timeout\", the lock is the same and dropped stays 0";
});
