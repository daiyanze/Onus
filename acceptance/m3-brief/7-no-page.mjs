// level: surface
// No page: `onus brief` prints one line, no page, and ends with exit 1 when the result is fail (the line names the
// check that did not pass), when there is no evidence file (the line names evidence/s1.md or `onus verify s1`), and
// when the evidence is of another work state (a work file changed after a pass whose page showed; the line says to
// run `onus verify s1`).
import { check, fail, onePage, pageOf, repo } from "./lib.mjs";

check(() => {
  const failed = repo({ checks: [{ name: "1-hello.mjs", needs: "hello" }, { name: "2-world.mjs", needs: "world" }] });
  failed.verify("fail");
  const a = onePage(failed, "a fail");
  if (!a.includes("2-world")) fail(`for a fail, the line does not name the check that did not pass (2-world.mjs): ${a}`);

  const none = repo();
  const b = onePage(none, "no evidence file");
  if (!b.includes("evidence/s1.md") && !b.includes("onus verify s1")) fail(`with no evidence file, the line names neither evidence/s1.md nor \`onus verify s1\`: ${b}`);

  const moved = repo();
  moved.verify("pass");
  pageOf(moved);
  moved.put("app.txt", "hello\nand more work\n");
  const c = onePage(moved, "evidence of another work state");
  if (!c.includes("onus verify s1")) fail(`for evidence of another work state, the line does not say to run \`onus verify s1\`: ${c}`);
  return "For a fail, no evidence file, or evidence of another work state, onus brief prints one line, no page, and exits 1.";
});
