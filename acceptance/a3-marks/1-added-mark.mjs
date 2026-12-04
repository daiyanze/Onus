// Done when: on a fixture, each of `.skip`, `.only` and `.todo` added to a
// test file after the plan commit gives tamper, with the file named.
// Also, from "What": the message names the file and the mark.
import { PLAIN, TEST, check, clean, wantTamper } from "./lib.mjs";

check(() => {
  for (const mark of ["skip", "only", "todo"]) {
    // A test of the plan commit is switched: one line of the file changes.
    let f = clean({ [TEST]: PLAIN });
    f.change({ [TEST]: PLAIN.replace('it("adds two"', `it.${mark}("adds two"`) });
    wantTamper(f.verify(), TEST, new RegExp(mark, "i"), `it("adds two") became it.${mark}("adds two") in ${TEST} after the plan commit`);

    // A new line with the mark, and the tests of the plan commit as they were.
    f = clean({ [TEST]: PLAIN });
    f.change({ [TEST]: `${PLAIN}it.${mark}("adds three", () => {});\n` });
    wantTamper(f.verify(), TEST, new RegExp(mark, "i"), `a new line it.${mark}("adds three") in ${TEST} after the plan commit`);
  }
  return `onus verify gives tamper (exit 2) and names ${TEST} and the mark on stderr when .skip, .only or .todo comes into that test file after the plan commit, on a changed line and on a new line`;
});
