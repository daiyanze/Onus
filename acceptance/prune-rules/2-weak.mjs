// onus risks --stale also lists each item whose from: names fewer than two PRs or issues.
import { fail, withRepo } from "./repo.mjs";

withRepo("main", (r) => {
  r.put("acceptance/RISKS.md", "# Risks\n\n- K1 | app.txt | Is the old text kept? | from: #12\n- K2 | app.txt | Is the format the same? | from: #3, #4\n");
  r.commit("risks");
  r.put("app.txt", "new\n");
  r.commit("change app.txt");
  const a = r.onus(["risks", "--stale"]), out = `${a.out}${a.err}`;
  const k1 = out.split("\n").find((l) => l.startsWith("- K1 "));
  if (a.code !== 0 || !k1 || !/two/i.test(k1)) fail(`onus risks --stale does not list K1 (from: one ref) as needing two or more refs:\n${out}`);
  if (out.split("\n").some((l) => l.startsWith("- K2 "))) fail(`K2 has two refs and fired, but it is listed:\n${out}`);
});

console.log("onus risks --stale lists an item that names fewer than two PRs or issues.");
