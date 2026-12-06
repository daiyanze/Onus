// level: structure
// Criterion 6, in README.md and README.zh-CN.md.
// - The long reference parts stay, each a "## " heading with 40 characters or more under it: the commands, workflows,
//   skills, setup, runtimes, what it does not do, the old method, versions, sources (in Chinese: 命令, 工作流,
//   Skill, 设置, runtime, 不做, 旧方法, 版本, 来源).
// - They are lower down: each comes after the "## " section of the quick start.
// - A table of contents at the top: the in-page links before the first "## " heading, or in a first "## " section
//   named Contents / 目录 that holds only links. It links each reference part.
// - Each in-page link of the page (the table of contents and every other) goes to a heading of the page, by
//   GitHub's anchors.
import { FILES, QUICK, anchorLinks, fail, headings, ok, read, sections } from "./lib.mjs";

const PARTS = {
  "README.md": [["commands", /command/i], ["workflows", /workflow/i], ["skills", /skill/i], ["setup", /setup|set up/i], ["runtimes", /runtime/i], ["what it does not do", /not do|does not/i], ["the old method", /old method/i], ["versions", /version/i], ["sources", /source/i]],
  "README.zh-CN.md": [["命令", /命令/], ["工作流", /工作流/], ["Skill", /skill/i], ["设置", /设置/], ["runtime", /runtime/i], ["不做", /不做/], ["旧方法", /旧方法/], ["版本", /版本/], ["来源", /来源/]],
};

const problems = [];
const seen = [];
for (const file of FILES) {
  const text = read(file);
  const p = (m) => problems.push(`${file}: ${m}`);
  const secs = sections(text);
  const slugs = new Set(headings(text).map((h) => h.slug));
  const quick = secs.find((s) => QUICK.test(s.heading));
  // The reference parts.
  const parts = [];
  for (const [name, re] of PARTS[file]) {
    const s = secs.find((x) => re.test(x.heading) && !QUICK.test(x.heading) && !/^(contents|table of contents|目录)$/i.test(x.heading.trim()));
    if (!s) { p(`the reference part "${name}" is not a "## " heading`); continue; }
    if (s.body.replace(/\s/g, "").length < 40) p(`the reference part "${s.heading}" has less than 40 characters under it`);
    if (quick && s.start < quick.start) p(`the reference part "${s.heading}" comes before the quick start`);
    parts.push(s);
  }
  if (!quick) p("no \"## \" section for the quick start, so the reference parts are not lower down than it");
  // The table of contents.
  const links = anchorLinks(text);
  const firstH2 = secs[0]?.start ?? Infinity;
  let toc = links.filter((l) => l.i < firstH2);
  const named = secs[0] && /^(contents|table of contents|目录)$/i.test(secs[0].heading.replace(/[*_`]/g, "").trim()) ? secs[0] : null;
  if (named) toc = toc.concat(links.filter((l) => l.i > named.start && l.i < named.end));
  const tocSet = new Set(toc.map((l) => l.anchor));
  if (!toc.length) p("no table of contents at the top (in-page links before the first \"## \" heading, or a first section named Contents / 目录)");
  else {
    const unlinked = parts.filter((s) => !tocSet.has(s.slug));
    if (unlinked.length) p(`the table of contents does not link ${unlinked.map((s) => `"${s.heading}" (#${s.slug})`).join(", ")}`);
  }
  const broken = links.filter((l) => !slugs.has(l.anchor));
  if (broken.length) p(`${broken.length} in-page link${broken.length > 1 ? "s go" : " goes"} to no heading: ${broken.slice(0, 6).map((l) => `#${l.anchor} (line ${l.i + 1})`).join(", ")}`);
  seen.push(`${file} (${toc.length} links in the contents, ${parts.length} reference parts)`);
}
if (problems.length) fail(problems.join("; "));
ok(`each README keeps its reference parts lower down, with a table of contents at the top whose links go to headings: ${seen.join(", ")}`);
