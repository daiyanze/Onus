import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { approachFaults, atLockLine, chainFaults, isApproach, refusal, usesFaults, workflowFaults } from "./onus-more.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PARTS = {
  When: ["A name in the code is wrong."],
  Steps: ["1. List each use.", "2. Rename one use at a time."],
  Proof: ["- A check that fails while the old name is in the code."],
  "Do not": ["- Do not rename the public API. Reason: users call it."],
  Source: ["Real use, 2026-12-05."],
};
/** An approach file with the parts in `order`, `over` in place of the usual text, and `lines` lines in all when given. */
function approach({ order = Object.keys(PARTS), over = {}, lines = 0 } = {}) {
  const out = ["# Approach: rename", ""];
  for (const name of order) out.push(`## ${name}`, "", ...(over[name] ?? PARTS[name]), "");
  for (let n = 1; out.length < lines; n++) out.push(`- More text, line ${n}.`);
  return `${out.join("\n")}\n`;
}

test("an approach with its five parts has no fault", () => {
  assert.deepEqual(approachFaults(approach()), []);
  assert.deepEqual(approachFaults(approach({ lines: 60 })), []);
});

test("an approach of more than 60 lines is refused", () => {
  assert.match(approachFaults(approach({ lines: 61 })).join("\n"), /61 lines: an approach is 60 lines at most/);
});

test("an approach with no When, Steps, Proof, Do not or Source is refused", () => {
  for (const part of Object.keys(PARTS)) {
    const faults = approachFaults(approach({ order: Object.keys(PARTS).filter((p) => p !== part) }));
    assert.ok(faults.includes(`no part ${part}`), `${part}: ${faults}`);
  }
});

test("an approach whose Proof names no check that can fail is refused", () => {
  assert.ok(approachFaults(approach({ over: { Proof: ["- The names read well."], Steps: ["1. A use that is left would fail the build."] } })).includes("Proof names no check that can fail"));
  assert.ok(approachFaults(approach({ over: { Proof: [] } })).includes("Proof names no check that can fail"));
});

test("an approach is known by its folder or its title; INDEX.md is not an approach", () => {
  assert.ok(isApproach(".onus/approaches/x.md", "text"));
  assert.ok(isApproach("x.md", "# Approach: x\n"));
  assert.ok(!isApproach("skills/onus/approaches/INDEX.md", "# Approaches\n"));
  assert.ok(!isApproach(".onus/workflows/x.md", "# Workflow: x\n"));
});

test("the shipped approaches pass, and INDEX.md has a line for each", () => {
  const dir = join(ROOT, "skills/onus/approaches");
  const index = readFileSync(join(dir, "INDEX.md"), "utf8");
  for (const name of ["text-to-checks"]) {
    assert.deepEqual(approachFaults(readFileSync(join(dir, `${name}.md`), "utf8")), [], name);
    assert.match(index, new RegExp(`^- \`${name}\`: `, "m"));
  }
});

/** A project with `.onus/approaches/` and a folder of shipped approaches; `files` maps a path to its text. */
function withProject(files, body) {
  const root = mkdtempSync(join(tmpdir(), "onus-uses-"));
  try {
    for (const [f, text] of Object.entries(files)) { mkdirSync(dirname(join(root, f)), { recursive: true }); writeFileSync(join(root, f), text); }
    return body(root, join(root, "shipped"));
  } finally { rmSync(root, { recursive: true, force: true }); }
}
const withUses = (uses) => approach().replace("# Approach: rename", ["# Approach: rename", "", "Uses: " + uses].join("\n"));
const index = (...names) => `# Approaches\n\n${names.map((n) => `- \`${n}\`: when ${n} fits.`).join("\n")}\n`;
const FILES = {
  ".onus/approaches/INDEX.md": index("leaf", "middle"),
  ".onus/approaches/leaf.md": approach(),
  ".onus/approaches/middle.md": withUses("leaf"),
  ".onus/approaches/hidden.md": approach(),
  "shipped/INDEX.md": index("far", "third"),
  "shipped/far.md": approach(),
};

test("an approach with no Uses line, or with 1 or 2 names of an index, has no Uses fault", () => withProject(FILES, (root, shipped) => {
  assert.deepEqual(usesFaults(root, approach(), shipped), []);
  assert.deepEqual(usesFaults(root, withUses("leaf"), shipped), []);
  assert.deepEqual(usesFaults(root, withUses("leaf, far"), shipped), [], "one name from the project's index, one from the shipped index");
  assert.deepEqual(usesFaults(root, withUses("`leaf`, `far`"), shipped), [], "names in code marks");
}));

test("Uses with more than 2 names is refused", () => withProject(FILES, (root, shipped) => {
  assert.deepEqual(usesFaults(root, withUses("leaf, far, third"), shipped), ["Uses has 3 names: 2 at most"]);
}));

test("a Uses name that is not in the index is refused, a file with no index line too", () => withProject(FILES, (root, shipped) => {
  assert.deepEqual(usesFaults(root, withUses("ghost"), shipped), ["Uses names `ghost`, which is not in the approaches index"]);
  assert.deepEqual(usesFaults(root, withUses("leaf, hidden"), shipped), ["Uses names `hidden`, which is not in the approaches index"]);
  assert.match(withProject({}, (r, s) => usesFaults(r, withUses("leaf"), s)).join(), /`leaf`, which is not in the approaches index/, "a project with no index");
}));

test("a Uses chain of more than one level is refused", () => withProject(FILES, (root, shipped) => {
  assert.deepEqual(usesFaults(root, withUses("middle"), shipped), ["Uses is one level at most: `middle` has a Uses line of its own"]);
}));

test("more than one Uses line is refused", () => withProject(FILES, (root, shipped) => {
  assert.deepEqual(usesFaults(root, withUses(["leaf", "Uses: far"].join("\n")), shipped), ["2 Uses lines: one at most"]);
}));

const WF = {
  When: ["The request reports behaviour that is wrong now."],
  Proof: ["- Each check must fail at the plan commit."],
  Steps: ["1. The author writes a check that shows the bug."],
  Note: ["The PR body says what was wrong, in one line."],
  Reply: ["- The result line of `onus verify`.", "- The link to the PR."],
};
/** A workflow file with the parts in `order` and `over` in place of the usual text. */
const workflow = ({ order = Object.keys(WF), over = {} } = {}) => `${["# Workflow: mend", "", ...order.flatMap((n) => [`## ${n}`, "", ...(over[n] ?? WF[n]), ""])].join("\n").trimEnd()}\n`;
const more = (n) => Array.from({ length: n }, (_, i) => `- More for the chat, line ${i + 1}.`);

test("a workflow with a Reply of 1 to 6 lines, the result first, has no fault", () => {
  assert.deepEqual(workflowFaults(workflow()), []);
  assert.deepEqual(workflowFaults(workflow({ over: { Reply: [WF.Reply[0]] } })), []);
  assert.deepEqual(workflowFaults(workflow({ over: { Reply: [WF.Reply[0], ...more(5)] } })), []);
});

test("a workflow with no Reply is refused, and Reply before Note too", () => {
  assert.deepEqual(workflowFaults(workflow({ order: ["When", "Proof", "Steps", "Note"] })), ["no part Reply"]);
  assert.deepEqual(workflowFaults(workflow({ order: ["When", "Proof", "Steps", "Reply", "Note"] })), ["the parts are not in order: Reply is before Note"]);
});

test("a Reply of more than 6 lines is refused; a wrapped line counts", () => {
  assert.deepEqual(workflowFaults(workflow({ over: { Reply: [WF.Reply[0], ...more(6)] } })), ["Reply has 7 lines: 6 at most"]);
  assert.deepEqual(workflowFaults(workflow({ over: { Reply: [WF.Reply[0], ...more(5), "  the rest of line 5."] } })), ["Reply has 7 lines: 6 at most"]);
});

test("a Reply that does not start with the result is refused", () => {
  const fault = "Reply does not start with the result: its first line names the result line of `onus verify`";
  assert.deepEqual(workflowFaults(workflow({ over: { Reply: ["- The link to the PR.", WF.Reply[0]] } })), [fault]);
  assert.deepEqual(workflowFaults(workflow({ over: { Reply: ["- The link to the PR."] } })), [fault]);
  assert.deepEqual(workflowFaults(workflow({ over: { Reply: [] } })), [fault]);
});

test("each shipped workflow has its Reply and passes", () => {
  for (const name of ["TEMPLATE", "feature", "bugfix", "examine", "sprint"]) assert.deepEqual(workflowFaults(readFileSync(join(ROOT, "skills/onus/workflows", `${name}.md`), "utf8")), [], name);
});

test("each lock of this repository gives no fault of the lock chain", (t) => {
  const git = (...args) => { try { return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return null; } };
  // A copy with no git history (a locked check copies the work tree), or a shallow clone, has no plan commits.
  if (git("rev-parse", "--is-shallow-repository") !== "false" || git("rev-parse", "--show-toplevel") !== ROOT) return t.diagnostic("no full git history here: no lock chain to read");
  for (const sprint of readdirSync(join(ROOT, "acceptance"))) {
    const path = join(ROOT, "acceptance", sprint, "LOCK.json");
    if (!existsSync(path) || !git("log", "--format=%H", "-1", "--", `acceptance/${sprint}/LOCK.json`)) continue;
    assert.deepEqual(chainFaults(ROOT, sprint, JSON.parse(readFileSync(path, "utf8"))).found, [], sprint);
  }
});

test("refusal: a timeout, a check that cannot start, a signal and exit 0 with no output; an exit code is no refusal", () => {
  assert.deepEqual(["timeout", "error", "SIGKILL", "SIGTERM", "no result", 1, 2, 0].map((exit) => refusal({ exit })),
    ["timeout", "cannot start", "signal", "signal", "no output", null, null, null]);
});

test("atLockLine: only for tests that fail now and failed at the lock; it says if the output is the same", () => {
  const now = { pass: false, output: "broken" };
  assert.equal(atLockLine({ exit: 1, output: "broken" }, now), "The tests failed at the lock too (1); the output is the same.");
  assert.equal(atLockLine({ exit: 1, output: "other" }, now), "The tests failed at the lock too (1); the output is not the same.");
  assert.equal(atLockLine({ exit: 0, output: "" }, now), null);
  assert.equal(atLockLine(undefined, now), null); // a lock with no testsAtLock: its tests passed
  assert.equal(atLockLine({ exit: 1, output: "broken" }, { pass: true, output: "" }), null);
});
