// Real surface: a check is given as "it passes whatever these files say" only when no paragraph changes it, even when
// an earlier check already fails for that paragraph. 1-hello.sh (quick) and 2-hello-too.sh (slow) both need the
// a.txt paragraph; 3-free.sh needs only that the work removed gone.txt. Only 3-free.sh is given; 1 paragraph (extra.txt) is free.
import { rmSync } from "node:fs";
import { join } from "node:path";
import { GONE, HELLO, check, repo, wantBlocks } from "./lib.mjs";

check(() => {
  const f = repo({ base: { "gone.txt": "old\n" } });
  f.plan("s1", {
    "1-hello.sh": HELLO,
    "2-hello-too.sh": 'sleep 0.3; grep -q hello a.txt && echo "a.txt says hello, too"\n',
    "3-free.sh": GONE,
  });
  rmSync(join(f.root, "gone.txt"));
  f.work("s1", { "a.txt": "hello\n", "extra.txt": "more\n" });
  wantBlocks(f.probe({}, "s1", "--blocks"), ["3-free.sh"], ["1-hello.sh", "2-hello-too.sh"], 1, "onus probe s1 --blocks");
  return "onus probe --blocks gives only 3-free.sh; 2-hello-too.sh is not given though 1-hello.sh fails first for the same paragraph";
});
