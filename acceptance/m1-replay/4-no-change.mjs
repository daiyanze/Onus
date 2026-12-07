// level: structure
// The note is there, and the commits of this work change no script, skill, workflow or rule: from the base (origin/sprint/M1) they touch only notes/M1-replay.md, findings/, evidence/ and acceptance/m1-replay/, so the replay script is not committed.
import { BASE, NOTE, SPRINT, fail, fixture, git, note } from "./lib.mjs";

note();
const base = (git("merge-base", BASE, "HEAD") ?? "").trim();
if (!base) fixture(`no merge base of ${BASE} and HEAD`);
const changed = (git("diff", "--name-only", base, "HEAD") ?? fixture("git diff failed")).split("\n").filter(Boolean);
const ok = (f) => f === NOTE || f.startsWith("findings/") || f.startsWith("evidence/") || f.startsWith(`acceptance/${SPRINT}/`);
const out = changed.filter((f) => !ok(f));
if (out.length) fail(`the work changes ${out.length} paths outside ${NOTE}, findings/, evidence/ and acceptance/${SPRINT}/: ${out.slice(0, 8).join(", ")}`);
if (!changed.includes(NOTE)) fail(`${NOTE} is there, and no commit since ${BASE} holds it`);
console.log(`the work since ${BASE} changes ${changed.length} paths, each in ${NOTE}, findings/, evidence/ or acceptance/${SPRINT}/; no script, skill, workflow or rule`);
