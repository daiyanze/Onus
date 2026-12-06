// level: surface
// Real surface: in a fixture, s1 is done with its evidence committed, and its work adds loose-unit.txt, a file that
// no check depends on, so `onus probe s1` has a report. The examine step, `onus examine s1 --base main` with
// ONUS_EXAMINER a shell script, gives the examiner a prompt that holds that report (the line of `onus probe` on
// files with no check, or `onus probe` by name). The file skills/onus/workflows/examine.md names `onus probe` in its
// part "## Steps" before the examiner looks at the code.
import { check, fail, fixture, part, repo, wantStarted, workflow } from "./lib.mjs";

check(() => {
  const f = repo();
  f.put("loose-unit.txt", "loose\n");
  f.request("s1", "hello", "app.txt");
  const p = f.onus(["probe", "s1"]);
  if (p.code !== 0 || !/no check that depends on them/.test(p.all)) fixture(`onus probe s1 has no report on a file with no check: ${p.all}`);

  const e = f.examine("s1", "main");
  wantStarted(e, "--base main, with a report of onus probe");
  if (!/no check that depends on them|onus probe/i.test(e.prompt)) fail("the examiner's prompt holds no report of onus probe (neither its line on files with no check nor the command onus probe)");

  const text = part(workflow("examine"), "Steps").join("\n");
  const probe = text.search(/onus probe/);
  if (probe < 0) fail("examine.md does not name onus probe in its part ## Steps");
  const code = text.search(/\bcode\b/);
  if (code >= 0 && code < probe) fail("in examine.md, the examiner looks at the code before the report of onus probe");
  return "onus examine gives the examiner the report of onus probe, and examine.md has the examiner read it first, before the code";
});
