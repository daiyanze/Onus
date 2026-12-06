// Real surface: a paragraph is a run of lines with no empty line. The work adds d.txt with three paragraphs; the check
// needs the first one ("hello"). The count of paragraphs that no check depends on is 2 (not 0, as for one block of
// the whole file); 1-hello.sh is not given as "it passes whatever these files say".
import { check, repo, wantBlocks } from "./lib.mjs";

check(() => {
  const f = repo();
  f.plan("s1", { "1-hello.sh": 'grep -q hello d.txt && echo "d.txt says hello"\n' });
  f.work("s1", { "d.txt": "hello\n\nfree one\nfree one, more\n\nfree two\n" });
  wantBlocks(f.probe({}, "s1", "--blocks"), [], ["1-hello.sh"], 2, "onus probe s1 --blocks");
  return "onus probe --blocks splits d.txt at its empty lines: 2 of its 3 paragraphs have no check that depends on them";
});
