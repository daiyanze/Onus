// level: surface
// `onus probe s1 --timeout 1` on a fixture whose work changes a.txt, b.txt and adds lib.mjs:
// - a.txt: its only check (1-slow.sh) ends by the timeout when a.txt is back at the plan commit;
// - lib.mjs: check 2 imports it; with it removed, node ends with exit 1 (a check that depends);
// - b.txt: no check needs it.
// a.txt is under "not known" with 1-slow.sh and "timeout", and not in the list of files that no check depends on;
// b.txt is in that list; lib.mjs is in neither. The exit is 0.
import { SLEEPS, TIMEOUT, check, fail, repo, shCheck } from "./lib.mjs";

const word = (p) => new RegExp(`(^|[\\s\`'"(\\[,:])${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[\\s\`'")\\],:;.])`);
/** The block of the report that starts at the first line that matches `head`: that line and the indented lines under it. */
function block(lines, head) {
  const i = lines.findIndex((l) => head.test(l));
  if (i < 0) return null;
  const out = [lines[i]];
  for (const l of lines.slice(i + 1)) { if (!/^\s/.test(l) || !l.trim()) break; out.push(l); }
  return out;
}

check(() => {
  const f = repo();
  f.plan("s1", {
    "1-slow.sh": shCheck(SLEEPS),
    "2-lib.mjs": 'import { word } from "../../lib.mjs";\nconsole.log(`lib.mjs says ${word}`);\n',
  });
  f.work("s1", { "a.txt": "hello\n", "b.txt": "b, new\n", "lib.mjs": 'export const word = "hi";\n' });
  const r = f.run("probe", "s1", "--timeout", TIMEOUT);
  const show = `\n${r.all.trim()}`;
  if (r.code !== 0) fail(`onus probe: exit ${r.code}, wanted 0${show}`);
  const lines = r.out.split("\n");
  const free = block(lines, /no check that depends on them/);
  if (!free) fail(`onus probe: no list of the files that no check depends on${show}`);
  const freeText = free.slice(1).join("\n");
  if (!word("b.txt").test(freeText)) fail(`onus probe: b.txt is not in the list of files that no check depends on${show}`);
  for (const p of ["a.txt", "lib.mjs"]) if (word(p).test(freeText)) fail(`onus probe: ${p} is in the list of files that no check depends on${show}`);
  const unknown = block(lines, /not known/i);
  if (!unknown) fail(`onus probe: no part "not known"${show}`);
  const unknownText = unknown.join("\n");
  if (!word("a.txt").test(unknownText)) fail(`onus probe: a.txt is not under "not known"${show}`);
  if (!unknownText.includes("1-slow.sh") || !/timeout|timed out/i.test(unknownText)) fail(`onus probe: "not known" does not give the check 1-slow.sh and the reason (timeout)${show}`);
  for (const p of ["lib.mjs", "b.txt"]) if (word(p).test(unknownText)) fail(`onus probe: ${p} is under "not known"${show}`);
  return 'onus probe: a.txt, whose only check ends by a timeout, is under "not known" with 1-slow.sh and the timeout, not in the free list; lib.mjs (a check imports it) is in neither; b.txt is free';
});
