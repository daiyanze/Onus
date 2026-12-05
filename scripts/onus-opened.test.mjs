import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { opened } from "./onus-more.mjs";

/** A project with two skill files and one approach of its own, and one transcript of the given tool calls. */
function fixture(calls) {
  const root = mkdtempSync(join(tmpdir(), "onus-opened-"));
  const put = (file, text = "x\n") => { mkdirSync(join(root, file, ".."), { recursive: true }); writeFileSync(join(root, file), text); };
  put("skills/onus/SKILL.md");
  put("skills/onus/approaches/INDEX.md");
  put("skills/onus/approaches/text-to-checks.md");
  put(".onus/approaches/rename.md");
  const rows = calls.map(([id, name, input]) => JSON.stringify({ type: "assistant", message: { id: `m-${id}`, content: [{ type: "tool_use", id, name, input }] } }));
  put("t.jsonl", `${rows.join("\n")}\nnot json\n`);
  return { root, table: () => opened(root, [join(root, "t.jsonl")]), done: () => rmSync(root, { recursive: true, force: true }) };
}
const count = (table, file) => Number(new RegExp(`^\\| ${file.replace(/[.]/g, "\\.")}( \\(approach\\))? \\| (\\d+) \\|$`, "m").exec(table)?.[2]);

test("opened counts a Read of a skill file and of a project's approach", () => {
  const f = fixture([["1", "Read", { file_path: "/x/skills/onus/SKILL.md" }], ["2", "Read", { file_path: "/x/.onus/approaches/rename.md" }], ["3", "Read", { file_path: "/x/README.md" }]]);
  const t = f.table();
  assert.equal(count(t, "skills/onus/SKILL.md"), 1);
  assert.equal(count(t, ".onus/approaches/rename.md"), 1);
  assert.equal(count(t, "skills/onus/approaches/text-to-checks.md"), 0, "a file no agent opened is printed with 0");
  f.done();
});

test("opened counts a Skill call and a Bash command that names the path", () => {
  const f = fixture([["1", "Skill", { skill: "onus" }], ["2", "Bash", { command: "cat skills/onus/approaches/INDEX.md" }]]);
  const t = f.table();
  assert.equal(count(t, "skills/onus/SKILL.md"), 1);
  assert.equal(count(t, "skills/onus/approaches/INDEX.md"), 1);
  f.done();
});

test("opened counts each tool call once, and a shipped approach is not a project's", () => {
  const f = fixture([["1", "Read", { file_path: "/x/skills/onus/approaches/text-to-checks.md" }], ["1", "Read", { file_path: "/x/skills/onus/approaches/text-to-checks.md" }]]);
  const t = f.table();
  assert.equal(count(t, "skills/onus/approaches/text-to-checks.md"), 1);
  assert.match(t, /text-to-checks\.md \(approach\)/);
  assert.doesNotMatch(t, /INDEX\.md \(approach\)/);
  f.done();
});
