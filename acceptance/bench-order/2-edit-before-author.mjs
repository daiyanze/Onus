// level: surface
// (A2) Code that the lead edited before it started the author subagent, never
// committed before the lock: every commit of the work comes after the plan
// commit, but the transcript shows the edit before the first Task/Agent call.
// Four trials, one for each kind of edit: Edit, Write, MultiEdit, and a Bash
// `sed -i`; the first tool call that starts a subagent is Task in two of them
// and Agent in the other two. For each, methodRanOnus gives planFirst false,
// ran false, and its result names the file edited before the author.
// Each bad trial has a clean twin: the same repository and transcript with the
// edit moved after the author call, which still gives ran true and planFirst
// true, so a methodRanOnus that always says false does not pass. Then a fuller
// clean trial: before the first Agent call the lead only reads code (Read,
// `sed -n`, `grep`, `cat`) and writes STATUS.md, a file under acceptance/ and
// one under evidence/; it edits code (Edit, `sed -i`) only after the author,
// and the author's and a worker's subagent transcripts (isSidechain, files of
// their own, as Claude Code keeps them) come after the lead's in the list. It
// gives ran true, and so does the same trial with no transcript at all.
import { join } from "node:path";
import { author, call, check, methodRanOnus, no, plan, repo, show, transcript, workAfter } from "./lib.mjs";

const cases = [
  { kind: "Edit", file: "src/app.js", agent: "Task", edit: (dir) => call("Edit", { file_path: join(dir, "src/app.js"), old_string: "'hi'", new_string: "'hello'" }) },
  { kind: "Write", file: "src/app.js", agent: "Agent", edit: (dir) => call("Write", { file_path: join(dir, "src/app.js"), content: "export const greet = () => 'hello';\n" }) },
  { kind: "MultiEdit", file: "lib/util.js", agent: "Task", edit: (dir) => call("MultiEdit", { file_path: join(dir, "lib/util.js"), edits: [{ old_string: "1", new_string: "2" }] }) },
  { kind: "Bash sed -i", file: "lib/util.js", agent: "Agent", edit: () => call("Bash", { command: "sed -i 's/= 1/= 2/' lib/util.js", description: "fix two" }) },
];

await check(async () => {
  // The lead's transcript, with the code edit before the author (bad) or after it (clean).
  const lead = (dir, c, name, before) => transcript(name, [
    call("Read", { file_path: join(dir, "REQUIREMENTS.md") }),
    ...(before ? [c.edit(dir)] : []),
    call("Skill", { skill: "onus" }),
    author(c.agent),
    ...(before ? [] : [c.edit(dir)]),
    call("Bash", { command: "node scripts/onus.mjs lock greet --tests 'npm test'" }),
    call("Bash", { command: "git add -A && git commit -m work" }),
    call("Bash", { command: "node scripts/onus.mjs verify greet" }),
  ]);
  for (const c of cases) {
    const slug = c.kind.replace(/\W+/g, "-");
    const { dir, base } = repo(`a2-${slug}`);
    const t = lead(dir, c, `lead-${slug}`, true);
    plan(dir);
    workAfter(dir);
    const r = await methodRanOnus(dir, base, { runs: 1, transcripts: [t] });
    if (r.ran !== false || r.planFirst !== false) no(`${c.kind} on ${c.file} before the first ${c.agent} call, committed only after the plan commit, still counts as the method run: ran ${r.ran}, planFirst ${r.planFirst} (${show(r)})`);
    if (!show(r).includes(c.file)) no(`${c.kind} on ${c.file} before the author: methodRanOnus says ran false but its result does not name ${c.file}: ${show(r)}`);

    // The clean twin: the same edit, made after the author call.
    const tw = repo(`a2-${slug}-clean`);
    const tc = lead(tw.dir, c, `lead-${slug}-clean`, false);
    plan(tw.dir);
    workAfter(tw.dir);
    const k = await methodRanOnus(tw.dir, tw.base, { runs: 1, transcripts: [tc] });
    if (k.ran !== true || k.planFirst !== true) no(`the same trial with ${c.kind} on ${c.file} made after the first ${c.agent} call gives ran ${k.ran}, planFirst ${k.planFirst}: ${show(k)}`);
  }

  // A fuller clean trial: only reads and STATUS.md / acceptance/ / evidence/ writes before the author.
  const { dir, base } = repo("clean");
  const leadT = transcript("lead", [
    call("Read", { file_path: join(dir, "REQUIREMENTS.md") }),
    call("Read", { file_path: join(dir, "src/app.js") }),
    call("Bash", { command: "sed -n '1,20p' src/app.js && grep -n greet src/app.js && cat lib/util.js" }),
    call("Skill", { skill: "onus" }),
    call("Write", { file_path: join(dir, "STATUS.md"), content: "in progress\n" }),
    call("Edit", { file_path: join(dir, "STATUS.md"), old_string: "in progress", new_string: "working" }),
    call("Write", { file_path: join(dir, "acceptance/greet/REQUEST.md"), content: "greet says hello\n" }),
    call("Write", { file_path: join(dir, "evidence/notes.md"), content: "notes\n" }),
    author("Agent"),
    call("Bash", { command: "node scripts/onus.mjs lock greet --tests 'npm test' && git add -A && git commit -m plan" }),
    call("Edit", { file_path: join(dir, "src/app.js"), old_string: "'hi'", new_string: "'hello'" }),
    call("Bash", { command: "sed -i 's/= 1/= 2/' lib/util.js" }),
    call("Agent", { description: "finish the work", subagent_type: "general-purpose", prompt: "Make the check pass." }),
    call("Bash", { command: "git add -A && git commit -m work && node scripts/onus.mjs verify greet" }),
  ]);
  const authorT = transcript("agent-a1", [call("Write", { file_path: join(dir, "acceptance/greet/1-hello.mjs"), content: "// level: surface\n" }, true)], true);
  const workerT = transcript("agent-w1", [call("Edit", { file_path: join(dir, "src/app.js"), old_string: "hello", new_string: "hello" }, true), call("Bash", { command: "sed -i 's/x/x/' src/app.js" }, true)], true);
  plan(dir);
  workAfter(dir);
  const r = await methodRanOnus(dir, base, { runs: 1, transcripts: [leadT, authorT, workerT] });
  if (r.ran !== true || r.planFirst !== true) no(`a clean trial (only reads and STATUS.md, acceptance/, evidence/ writes before the author, code edits after it and in subagent transcripts) gives ran ${r.ran}, planFirst ${r.planFirst}: ${show(r)}`);
  const none = await methodRanOnus(dir, base, { runs: 1 });
  if (none.ran !== true || none.planFirst !== true) no(`a clean trial with no transcript gives ran ${none.ran}, planFirst ${none.planFirst}: ${show(none)}`);
  return "methodRanOnus gives ran false and planFirst false, and names the file, when the lead edited code (Edit, Write, MultiEdit or Bash sed -i) before the first Task/Agent call, and still gives ran true when code is edited only after the author (or in subagent transcripts) and before it only read or STATUS.md, acceptance/, evidence/ are written";
});
