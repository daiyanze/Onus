// Real surface: a new file goes back to the plan commit by its removal. Check 2 needs new.txt to be there; the work
// adds new.txt and extra.txt. new.txt is not in the report (the check fails with it removed); extra.txt is (count 1).
import { HELLO, check, repo, wantReport } from "./lib.mjs";

check(() => {
  const f = repo();
  f.plan("s1", { "1-hello.sh": HELLO, "2-new.sh": 'test -f new.txt && echo "new.txt is there"\n' });
  f.work("s1", { "a.txt": "hello\n", "new.txt": "new\n", "extra.txt": "more\n" });
  const r = f.probe({}, "s1");
  wantReport(r, ["extra.txt"], ["new.txt", "a.txt"], "onus probe s1");
  return "the probe removes a new file: new.txt, which a check needs, is not named; extra.txt is";
});
