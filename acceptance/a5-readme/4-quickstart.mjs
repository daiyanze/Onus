// Criterion: README.md has a quickstart that shows `/onus`. The quickstart
// is the section whose heading has "Quickstart" or "Quick start" (any
// level, to the next heading of the same or a higher level). `/onus` is the
// command itself: `/onus:charter` and a path such as "daiyanze/onus" do not
// count. Folded in, true before the work: the section speaks of the install.
import { EN, fail, fixture, ok, read } from "./lib.mjs";

const out = [];
let level = 0, fenced = false;
for (const line of read(EN).split("\n")) {
  const fence = /^\s*(```|~~~)/.test(line);
  const h = !fenced && !fence && line.match(/^(#{1,6})\s+(.*)$/);
  if (fence) fenced = !fenced;
  if (h && !level) { if (/quick\s?-?start/i.test(h[2])) level = h[1].length; continue; }
  if (!level) continue;
  if (h && h[1].length <= level) break;
  out.push(line);
}
if (!level) fixture(`${EN} has no heading with "Quickstart", which it has before this sprint`);
const text = out.join("\n");
if (!/install/i.test(text)) fail(`the quickstart of ${EN} does not speak of the install`);
if (!/(?<![\w/.:-])\/onus(?![\w:/.-])/.test(text)) fail(`the quickstart of ${EN} does not show \`/onus\` (the command itself, not \`/onus:<skill>\`)`);
ok(`${EN} has a quickstart that speaks of the install and shows \`/onus\``);
