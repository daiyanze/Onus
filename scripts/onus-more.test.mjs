import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { approachFaults, isApproach } from "./onus-more.mjs";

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
