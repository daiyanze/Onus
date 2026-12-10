// level: surface
// The cut of item 1, step 7, holds on the sprint page: a line of more than 100 characters is cut to 99, and the mark
// "…" is the 100th; the cut is the last step, after `<sprint>: ` is put before the line. Fixture: a request whose
// "Look at these" has a line of 150 characters, and a line of 99 characters that its own page shows whole but that is
// more than 100 with the sprint name before it. No line of the sprint page is longer than 100 characters.
import { check, fail, fixture, len, sprintRepo } from "./lib.mjs";

check(() => {
  const long = `- not covered: ${Array.from({ length: 40 }, (_, i) => `w${i}`).join(" ")} and the end`;
  const edge = `- not verified: ${"edge ".repeat(30)}`.slice(0, 99).trimEnd().padEnd(99, "x");
  const f = sprintRepo({ requests: [{ name: "c1-long", kind: "look", coverage: [long, edge] }, { name: "c2-safe", kind: "safe" }] });
  const q = f.request("c1-long");
  if (!q.look.includes(edge)) fixture(`the page of c1-long does not show the line of 99 characters whole: ${q.look.join(" / ")}`);
  const sp = f.sprint();
  const over = sp.lines.filter((l) => len(l) > 100);
  if (over.length) fail(`the sprint page has a line of ${len(over[0])} characters: ${over[0]}`);
  for (const [src, name] of [[long, "line of 150 characters"], [edge, "line of 99 characters, with c1-long: before it"]]) {
    const body = src.replace(/^- /, "");
    const head = body.slice(0, 30);
    const line = sp.lines.find((l) => l.includes("c1-long: ") && l.includes(head));
    if (!line) fail(`the sprint page has no line "c1-long: ${head}…"\n${sp.text}`);
    if (len(line) !== 100 || !line.endsWith("…")) fail(`the ${name} is shown as ${len(line)} characters, not cut to 99 with "…" as the 100th: ${line}`);
    const i = line.indexOf(head);
    if (line.slice(i, 99) !== body.slice(0, 99 - i)) fail(`the cut ${name} is not the start of the line: ${line}`);
  }
  return "On the sprint page a line of more than 100 characters, with its sprint name before it, is cut to 99 with … as the 100th.";
});
