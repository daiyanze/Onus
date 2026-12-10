// level: surface
// A line of more than 100 characters is cut to 99 and the mark "…" is the 100th; the cut is the last step, after the
// line is put in its form (a long choice of decided.md still starts with `<path>:<line>: <choice>`). A short line is
// shown whole. No line of the page is longer than 100 characters.
import { check, fail, len, pageOf, repo } from "./lib.mjs";

check(() => {
  const long = `- not covered: ${Array.from({ length: 30 }, (_, i) => `w${i}`).join(" ")} and the end of a long sentence`;
  const short = "- not verified: a short sentence";
  const f = repo({ coverage: [long, short] });
  f.verify("pass");
  const choice = `the cut keeps ${Array.from({ length: 25 }, (_, i) => `c${i}`).join(" ")} to the end`;
  f.put("evidence/s1/decided.md", `- app.txt:1 | ${choice} | a reason\n`);
  const p = pageOf(f);
  const over = p.lines.filter((l) => len(l) > 100);
  if (over.length) fail(`the page has a line of ${len(over[0])} characters: ${over[0]}`);
  const cut = (src, name) => {
    const head = src.slice(0, 30);
    const line = p.lines.find((l) => l.includes(head));
    if (!line) fail(`the page does not show the ${name}: ${head}…\n${p.text}`);
    if (len(line) !== 100 || !line.endsWith("…")) fail(`the ${name} is shown as ${len(line)} characters, not cut to 99 with "…" as the 100th: ${line}`);
    const i = line.indexOf(head);
    if (line.slice(i, 99) !== src.slice(0, 99 - i)) fail(`the cut ${name} is not the start of the line: ${line}`);
  };
  cut(long, "long line of Look at these");
  cut(`app.txt:1: ${choice}`, "long choice of Decided for you, in its form");
  if (!p.lines.some((l) => l.includes(short) && !l.includes("…"))) fail(`the short line is not shown whole: ${short}`);
  return "A line of more than 100 characters is cut to 99 with … as the 100th, after it is put in its form; a short line is whole.";
});
