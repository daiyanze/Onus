// level: structure
// Criterion 2, in README.md and README.zh-CN.md. The pitch is the text a reader sees next: the lines after the
// centered top and before the first heading or fenced block. Lines of only links (a language switch, a table of
// contents), HTML tags and empty lines do not count. It has 1 to 6 lines; in README.md each line has 100
// characters at most, and in README.zh-CN.md the pitch has 300 characters at most. It speaks of the problem and
// the answer: README.md has "done", "check" and "evidence"; README.zh-CN.md has 完成 (or "done"), 检查 and 证据.
import { FILES, EN, centered, fail, ok, read, top } from "./lib.mjs";

const WORDS = { "README.md": [/\bdone\b/i, /\bcheck/i, /\bevidence\b/i], "README.zh-CN.md": [/完成|\bdone\b/i, /检查/, /证据/] };
const problems = [];
const seen = [];
for (const file of FILES) {
  const text = read(file);
  const head = top(text);
  const blocks = centered(head);
  if (!blocks.length) { problems.push(`${file}: no centered top, so no pitch after it`); continue; }
  let after = head.slice(Math.max(...blocks.map((b) => b.end)));
  const fence = after.search(/^\s{0,3}(```|~~~)/m);
  if (fence >= 0) after = after.slice(0, fence);
  const onlyLinks = (l) => !l.replace(/\[[^\]]*\]\([^)]*\)/g, "").replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, "").replace(/<[^>]+>/g, "").replace(/[\s|·•,\-–—*>]/g, "").trim();
  const lines = after.split("\n").map((l) => l.trim()).filter((l) => l && !/^<\/?[a-z][^>]*>$/i.test(l) && !/^-{3,}$/.test(l) && !onlyLinks(l));
  const words = WORDS[file];
  const p = (m) => problems.push(`${file}: ${m}`);
  if (!lines.length) { p("no pitch after the centered top"); continue; }
  if (lines.length > 6) p(`the pitch has ${lines.length} lines; 6 at most`);
  if (file === EN) { const long = lines.filter((l) => l.length > 100); if (long.length) p(`${long.length} line${long.length > 1 ? "s" : ""} of the pitch with more than 100 characters`); }
  else { const n = lines.join("").length; if (n > 300) p(`the pitch has ${n} characters; 300 at most`); }
  const body = lines.join(" ");
  const missing = words.filter((re) => !re.test(body));
  if (missing.length) p(`the pitch does not have ${missing.map((re) => re.source).join(", ")} (the problem: "done" when it is not; the answer: a script runs the checks and writes the evidence)`);
  seen.push(`${file} ${lines.length} lines`);
}
if (problems.length) fail(problems.join("; "));
ok(`after the centered top, each README has a pitch of 6 lines at most with the problem ("done") and the answer (checks, evidence): ${seen.join(", ")}`);
