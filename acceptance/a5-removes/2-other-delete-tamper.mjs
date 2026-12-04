// Criterion 2: in the sprint locked with `--removes old/`, the delete of a
// test file outside old/ is tamper. The proof is by the exit code alone:
// pass with old/ gone, tamper when test/b.test.sh goes too, pass again when
// it is back.
import { IN, OUT, TAMPER, check, fail, held, repo, want } from "./lib.mjs";

check(() => {
  const r = repo("--removes", "old/");
  held(r.verify(), 0, "nothing deleted yet");
  r.remove("old");
  want(r.verify(), 0, `locked with --removes old/, all of old/ deleted (${IN} with it)`);
  r.remove(OUT);
  const gone = r.verify();
  want(gone, TAMPER, `${OUT} deleted too`);
  if (!gone.out.includes(OUT) && !r.evidence().includes(OUT)) fail(`the tamper result does not name ${OUT}`);
  r.git("revert", "--no-edit", "HEAD");
  want(r.verify(), 0, `${OUT} back, old/ still deleted`);
  return `locked with --removes old/: with old/ deleted verify passes, the delete of ${OUT} makes it tamper and names the file, and it passes again when the file is back`;
});
