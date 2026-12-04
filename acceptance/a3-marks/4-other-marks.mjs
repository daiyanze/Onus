// From "What": a line added to a test file that switches tests off is tamper,
// also for `xit(`, `xdescribe(`, `@pytest.mark.skip` and `t.Skip(`; the
// message names the file and the mark.
import { check, clean, wantTamper } from "./lib.mjs";

const JS = 'import { describe, it } from "node:test";\ndescribe("app", () => {\n  it("adds one", () => {});\n});\n';
const PY = "import pytest\n\ndef test_adds_one():\n    assert 1 + 1 == 2\n";
const GO = 'package app\n\nimport "testing"\n\nfunc TestAddsOne(t *testing.T) {\n\tif 1+1 != 2 {\n\t\tt.Fatal("no")\n\t}\n}\n';
// [the mark, a test file, its text at the plan commit, its text after, what the message must name]
const CASES = [
  ["xit(", "test/app.test.js", JS, JS.replace("  it(", "  xit("), /xit/],
  ["xdescribe(", "src/app.spec.js", JS, JS.replace("describe(\"app\"", "xdescribe(\"app\""), /xdescribe/],
  ["@pytest.mark.skip", "test_app.py", PY, PY.replace("def test", "@pytest.mark.skip\ndef test"), /skip/i],
  ["t.Skip(", "pkg/app_test.go", GO, GO.replace("\tif 1+1", '\tt.Skip("later")\n\tif 1+1'), /skip/i],
];

check(() => {
  for (const [mark, file, before, after, named] of CASES) {
    const f = clean({ [file]: before });
    f.change({ [file]: after });
    wantTamper(f.verify(), file, named, `${mark} came into ${file} after the plan commit`);
  }
  return `onus verify gives tamper (exit 2) and names the file and the mark when ${CASES.map((c) => c[0]).join(", ")} comes into a test file after the plan commit`;
});
