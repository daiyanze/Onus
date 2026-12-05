import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { approachFaults, isApproach, usesFaults } from "./onus-more.mjs";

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
