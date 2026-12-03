// Run with `node --test` (needs the `yaml` package) or `bun test`.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadYaml, methodProblems, methodVersion, options, skillProblems, wiringProblems } from "./check-agent-files.mjs";

const parse = await loadYaml();
const ok = "description: Does a thing.";
const script = fileURLToPath(new URL("./check-agent-files.mjs", import.meta.url));
const run = (file, args, cwd) =>
  spawnSync(process.execPath, [file, ...args], { cwd, encoding: "utf8" });

function skill(dir, name, content) {
  mkdirSync(join(dir, name), { recursive: true });
  if (content !== null) writeFileSync(join(dir, name, "SKILL.md"), content);
}

// A check is only worth what it catches: one violation for every claim it
// makes, including frontmatter a YAML parser rejects or reads as empty.
test("each kind of broken skill is reported, and sound ones are not", () => {
  const dir = mkdtempSync(join(tmpdir(), "skills-"));
  skill(dir, "good", `---\nname: good\n${ok}\n---\n\n# Good\n`);
  skill(dir, "crlf", `---\r\nname: crlf\r\n${ok}\r\n---\r\n`);
  skill(dir, "quoted", `---\nname: "quoted"\n${ok}\n---\n`);
  symlinkSync(join(dir, "good"), join(dir, "linked"));
  symlinkSync(join(dir, "nowhere"), join(dir, "dangling"));

  const tooLong = "a".repeat(65);
  const broken = {
    "no-file": null,
    "no-frontmatter": "# Just a heading\n",
    "wrong-name": `---\nname: other\n${ok}\n---\n`,
    "no-description": "---\nname: no-description\n---\n",
    "bare-description": "---\nname: bare-description\ndescription:\n---\n",
    "empty-string": '---\nname: empty-string\ndescription: ""\n---\n',
    "folded-empty": "---\nname: folded-empty\ndescription: >\n---\n",
    "comment-only": "---\nname: comment-only\ndescription: # todo\n---\n",
    "a-list": "---\nname: a-list\ndescription: [a, b]\n---\n",
    "second-colon": "---\nname: second-colon\ndescription: Use when: asked.\n---\n",
    "twice": `---\nname: twice\n${ok}\ndescription: Does another thing.\n---\n`,
    "tab-indent": `---\nname: tab-indent\n${ok}\nmetadata:\n\tkey: value\n---\n`,
    "not-a-mapping": "---\n- name\n- description\n---\n",
    long: `---\nname: long\ndescription: ${"x".repeat(1025)}\n---\n`,
    Bad_Name: `---\nname: Bad_Name\n${ok}\n---\n`,
    run: `---\nname: run\n${ok}\n---\n`,
    review: `---\nname: review\n${ok}\n---\n`,
    "code-review": `---\nname: code-review\n${ok}\n---\n`,
    [tooLong]: `---\nname: ${tooLong}\n${ok}\n---\n`,
  };
  for (const [name, content] of Object.entries(broken)) skill(dir, name, content);

  const problems = skillProblems(dir, parse);
  const about = (name) => problems.filter((p) => p.startsWith(`${name}:`));
  assert.deepEqual(about("good"), []);
  assert.deepEqual(about("crlf"), []);
  assert.deepEqual(about("quoted"), []);
  // A linked skill is checked like any other: its name is "good", not "linked".
  assert.equal(about("linked").length, 1);
  assert.deepEqual(about("dangling"), ["dangling: broken link"]);
  for (const name of Object.keys(broken)) {
    assert.equal(about(name).length, 1, `${name}: ${JSON.stringify(about(name))}`);
  }
  // The repeated key is named by this check, whichever parser is in use.
  assert.deepEqual(about("twice"), ['twice: frontmatter repeats the key "description"']);
  for (const name of ["run", "review", "code-review"]) {
    assert.match(about(name)[0], /already ships/);
  }
});

test("the yaml package is the parser when it is installed", async (t) => {
  const installed = await import("yaml").then(
    () => true,
    () => false,
  );
  if (!installed) return t.skip("the yaml package is not installed");
  // Bun's own parser accepts a repeated quoted key; `yaml`, which Pi uses, refuses it.
  assert.throws(() => parse('"a": 1\n"a": 2\n'));
});

function repository() {
  const root = mkdtempSync(join(tmpdir(), "wiring-"));
  writeFileSync(join(root, "AGENTS.md"), "# Rules\n");
  writeFileSync(join(root, "CLAUDE.md"), "@AGENTS.md\n\nThe rules are in AGENTS.md.\n");
  return root;
}

test("the rules: one file, imported, nothing outranking it", () => {
  const empty = mkdtempSync(join(tmpdir(), "wiring-"));
  assert.ok(wiringProblems(empty).includes("AGENTS.md is missing"));
  assert.ok(wiringProblems(empty).includes("CLAUDE.md must start with the line @AGENTS.md"));

  const root = repository();
  const onlyImport = "CLAUDE.md must only import AGENTS.md: put rules in AGENTS.md";
  assert.ok(!wiringProblems(root).includes(onlyImport));
  writeFileSync(join(root, "CLAUDE.md"), "# Rules, copied instead of imported\n");
  assert.ok(wiringProblems(root).includes("CLAUDE.md must start with the line @AGENTS.md"));
  writeFileSync(join(root, "CLAUDE.md"), "@AGENTS.md\n\n# Rules\n\nA second copy.\n");
  assert.ok(wiringProblems(root).includes(onlyImport));
  for (const more of [
    "A rule.\n".repeat(4),
    "@docs/more-rules.md\n",
    "For Claude Code, also follow @docs/claude-only-rules.md when you edit.\n",
    "# More rules\n",
    "- Always do this.\n",
    "1. Always do this.\n",
  ]) {
    writeFileSync(join(root, "CLAUDE.md"), `@AGENTS.md\n\n${more}`);
    assert.ok(wiringProblems(root).includes(onlyImport), JSON.stringify(more));
  }
  writeFileSync(join(root, "CLAUDE.md"), "@AGENTS.md\n\nThe rules are in AGENTS.md.\n");

  mkdirSync(join(root, ".claude", "rules"), { recursive: true });
  assert.ok(!wiringProblems(root).some((p) => p.startsWith(".claude/rules")));
  const inRules = () => wiringProblems(root).some((p) => p.startsWith(".claude/rules"));
  writeFileSync(join(root, ".claude", "rules", "style.md"), "Use tabs.\n");
  assert.ok(inRules(), "a rules file");
  rmSync(join(root, ".claude", "rules", "style.md"));
  assert.ok(!inRules());
  mkdirSync(join(root, ".claude", "rules", "frontend"));
  writeFileSync(join(root, ".claude", "rules", "frontend", "style.md"), "Use tabs.\n");
  assert.ok(inRules(), "a nested rules file");
  writeFileSync(join(root, ".claude", "CLAUDE.md"), "Use tabs.\n");
  assert.ok(wiringProblems(root).some((p) => p.startsWith(".claude/CLAUDE.md")));

  writeFileSync(join(root, "AGENTS.override.md"), "# Other rules\n");
  assert.ok(
    wiringProblems(root).includes(
      "AGENTS.override.md outranks AGENTS.md in Pi and Codex: remove it",
    ),
  );
});

test("the skills: every runtime finds the same ones", { skip: process.platform === "win32" }, () => {
  const text = `---\nname: next\n${ok}\n---\n`;

  // Real files in .claude/skills, .agents/skills links to the folder.
  const a = repository();
  skill(join(a, ".claude", "skills"), "next", text);
  assert.ok(wiringProblems(a).includes(".agents/skills is missing or a broken link"));
  mkdirSync(join(a, ".agents"));
  symlinkSync(join(a, ".claude", "skills"), join(a, ".agents", "skills"));
  assert.deepEqual(wiringProblems(a), []);

  // Real files in .agents/skills, .claude/skills links to each skill.
  const b = repository();
  skill(join(b, ".agents", "skills"), "next", text);
  skill(join(b, ".agents", "skills"), "review", text.replace("next", "review"));
  mkdirSync(join(b, ".claude", "skills"), { recursive: true });
  symlinkSync(join(b, ".agents", "skills", "next"), join(b, ".claude", "skills", "next"));
  assert.deepEqual(wiringProblems(b), [
    "review: in .agents/skills only, so Claude Code will not find it",
  ]);

  // Two copies of the same skill can drift.
  const c = repository();
  skill(join(c, ".claude", "skills"), "next", text);
  skill(join(c, ".agents", "skills"), "next", text);
  assert.deepEqual(wiringProblems(c), [
    "next: .claude/skills and .agents/skills hold two copies; link one",
  ]);

  // Skills for Pi and Codex only: Claude Code has no skills folder at all.
  const e = repository();
  skill(join(e, ".agents", "skills"), "next", text);
  assert.ok(wiringProblems(e).includes(".claude/skills is missing or a broken link"));

  // A link left behind that leads nowhere, in either folder.
  const f = repository();
  skill(join(f, ".claude", "skills"), "next", text);
  skill(join(f, ".agents", "skills"), "next", text);
  symlinkSync("../.claude/skills", join(f, ".agents", "skills", "skills"));
  symlinkSync(join(f, "gone"), join(f, ".claude", "skills", "old"));
  const found = wiringProblems(f);
  assert.ok(found.includes(".agents/skills/skills: broken link"), JSON.stringify(found));
  assert.ok(found.includes(".claude/skills/old: broken link"), JSON.stringify(found));

  // One folder linking to the other: a broken link in it is reported once.
  const g = repository();
  skill(join(g, ".claude", "skills"), "next", text);
  symlinkSync(join(g, "gone"), join(g, ".claude", "skills", "old"));
  mkdirSync(join(g, ".agents"));
  symlinkSync(join(g, ".claude", "skills"), join(g, ".agents", "skills"));
  assert.deepEqual(wiringProblems(g), [".claude/skills/old: broken link"]);
  const once = run(script, ["--root", g]);
  assert.equal(once.status, 1);
  assert.equal(once.stderr.trim().split("\n").length, 1, once.stderr);

  // A link that points somewhere else.
  const d = repository();
  skill(join(d, ".claude", "skills"), "next", text);
  mkdirSync(join(d, "elsewhere"));
  mkdirSync(join(d, ".agents"));
  symlinkSync(join(d, "elsewhere"), join(d, ".agents", "skills"));
  assert.deepEqual(wiringProblems(d), [
    "next: in .claude/skills only, so Pi and Codex will not find it",
  ]);
});

// The command line is what a project's check command runs, so it is tested as
// a program: exit codes, output, and being reached through a link.

function sound() {
  const root = repository();
  skill(join(root, ".claude", "skills"), "next", `---\nname: next\n${ok}\n---\n`);
  mkdirSync(join(root, ".agents"));
  symlinkSync(join(root, ".claude", "skills"), join(root, ".agents", "skills"));
  return root;
}

test("as a program: 0 and a line when sound, 1 and the problems when not", () => {
  const good = sound();
  for (const result of [run(script, ["--root", good]), run(script, [], good)]) {
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /agent files ok/);
  }

  const empty = mkdtempSync(join(tmpdir(), "cli-"));
  const bad = run(script, ["--root", empty]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /agent files: AGENTS\.md is missing/);
  // --root is honoured: the sound folder is not what gets checked.
  assert.equal(run(script, ["--root", empty], good).status, 1);

  // Default mode also reads the skills' frontmatter.
  const noText = sound();
  skill(join(noText, ".claude", "skills"), "next", "---\nname: next\n---\n");
  const result = run(script, ["--root", noText]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /next: no description text/);

  const only = run(script, ["--skills", join(noText, ".claude", "skills")]);
  assert.equal(only.status, 1);
});

test("the method: docs/development.md is not older than the charter skill's", () => {
  const root = mkdtempSync(join(tmpdir(), "method-"));
  const templateDir = join(root, ".claude", "skills", "charter", "templates", "docs");
  mkdirSync(templateDir, { recursive: true });
  mkdirSync(join(root, "docs"));
  const line = (n) => `# How changes are made\n<!-- onus-method-version: ${n} -->\n`;
  const copy = (text) => writeFileSync(join(root, "docs", "development.md"), text);

  // No version line in the template: nothing to compare against.
  writeFileSync(join(templateDir, "development.md"), "# How changes are made\n");
  copy("# How changes are made\n");
  assert.deepEqual(methodProblems(root), []);

  writeFileSync(join(templateDir, "development.md"), line(2));
  copy(line(1));
  assert.match(methodProblems(root).join(), /has method version 1, the charter skill's is 2/);
  copy("# How changes are made\n");
  assert.match(methodProblems(root).join(), /has no onus-method-version line/);
  copy(line(2).replace(/\n/g, "\r\n"));
  assert.deepEqual(methodProblems(root), []);
  copy(line(3));
  assert.deepEqual(methodProblems(root), []);
  copy(line(2).replace("-->", "--> \t"));
  assert.deepEqual(methodProblems(root), []);

  // As a program, the older copy fails a project that is otherwise sound.
  const good = sound();
  skill(join(good, ".claude", "skills"), "charter", `---\nname: charter\n${ok}\n---\n`);
  const template = join(good, ".claude", "skills", "charter", "templates", "docs");
  mkdirSync(template, { recursive: true });
  writeFileSync(join(template, "development.md"), line(2));
  mkdirSync(join(good, "docs"), { recursive: true });
  writeFileSync(join(good, "docs", "development.md"), line(1));
  const result = run(script, ["--root", good]);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, /docs\/development\.md has method version 1/);
  assert.equal(result.stderr.trim().split("\n").length, 1, result.stderr);
});

// Only where this test sits in the charter skill's own templates/scripts/:
// a project's copy in scripts/ has no template beside it.
const here = dirname(fileURLToPath(import.meta.url));
const shipped = join(here, "..", "docs", "development.md");
const inCharter = basename(dirname(here)) === "templates" && existsSync(shipped);
test("the charter's template keeps its method version line", { skip: !inCharter }, () => {
  assert.equal(typeof methodVersion(shipped), "number");
});

test("as a program: reached through a link it still checks", { skip: process.platform === "win32" }, () => {
  const empty = mkdtempSync(join(tmpdir(), "cli-"));
  const links = mkdtempSync(join(tmpdir(), "cli-links-"));
  symlinkSync(script, join(links, "check.mjs"));
  symlinkSync(empty, join(links, "repo"));
  assert.equal(run(join(links, "check.mjs"), ["--root", empty]).status, 1);
  assert.equal(run(script, ["--root", join(links, "repo")]).status, 1);
});

test("as a program: an option it does not know is an error, not a pass", () => {
  const malformed = [["--root=x"], ["--rooot", "x"], ["--root"], ["--root", ""], ["--root", "a", "b"], ["x"]];
  for (const args of malformed) {
    assert.throws(() => options(args), /usage/, JSON.stringify(args));
  }
  const good = sound();
  const result = run(script, ["--root=/nowhere"], good);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /usage/);
  assert.equal(run(script, ["--root", join(good, "missing")]).status, 2);
});

test("the method: a copy at version 2, without the `## Exhibit` rule, fails against the charter's template", () => {
  const shipped = fileURLToPath(new URL("../docs/development.md", import.meta.url));
  assert.equal(methodVersion(shipped), 3);
  const text = readFileSync(shipped, "utf8");
  assert.match(text, /`## Exhibit`/);
  const root = mkdtempSync(join(tmpdir(), "method-v2-"));
  const templateDir = join(root, ".claude", "skills", "charter", "templates", "docs");
  mkdirSync(templateDir, { recursive: true });
  mkdirSync(join(root, "docs"));
  writeFileSync(join(templateDir, "development.md"), text);
  const older = text.replace("onus-method-version: 3", "onus-method-version: 2").replace(/ A change a user can see adds `## Exhibit`,\n.*\n/, "\n");
  assert.doesNotMatch(older, /## Exhibit/);
  writeFileSync(join(root, "docs", "development.md"), older);
  assert.match(methodProblems(root).join(), /has method version 2, the charter skill's is 3/);
  writeFileSync(join(root, "docs", "development.md"), text);
  assert.deepEqual(methodProblems(root), []);
});
