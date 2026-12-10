// level: surface
// The six parts show in their order: the result line, "What changed", "Look at these", "Decided for you", "Next",
// "Try it". "What changed" has one line `<path> +<added> -<removed>` for each work file, the largest change first;
// evidence/ (and acceptance/) are not counted.
import { FORMS, check, fail, hasForm, hasLine, pageOf, PARTS, repo } from "./lib.mjs";

const n = (k, w) => Array.from({ length: k }, (_, i) => `${w} ${i + 1}`).join("\n") + "\n";

check(() => {
  const f = repo({
    coverage: ["- not covered: the colour of the button"],
    base: { "notes.txt": "one\ntwo\nthree\nfour\n" },
    // big +9, mid +4, notes.txt -3, app.txt +1 -1, small +1: five files, five sizes; evidence/old.md is not counted.
    work: { "app.txt": "hello\n", "big.txt": n(9, "big"), "mid.txt": n(4, "mid"), "notes.txt": "one\n", "small.txt": "s\n", "evidence/old.md": n(30, "old") },
  });
  f.verify("pass");
  f.put("evidence/s1/decided.md", "- app.txt:1 | the greeting is hello | the request says so\n");
  f.commit("evidence: s1", "evidence");
  const p = pageOf(f);
  const seen = p.heads.filter((h, i) => p.heads.indexOf(h) === i);
  if (seen.join(" | ") !== PARTS.join(" | ")) fail(`the parts show as: ${seen.join(" | ") || "(none)"}; wanted: ${PARTS.join(" | ")}\n${p.text}`);
  hasForm(p, FORMS.look(1));
  const first = p.lines.findIndex((l) => l.includes(FORMS.look(1)));
  const changed = p.lines.findIndex((l) => /What changed/.test(l));
  if (!(first >= 0 && first < changed)) fail("the result line does not come before \"What changed\"");
  const want = ["big.txt +9 -0", "mid.txt +4 -0", "notes.txt +0 -3", "app.txt +1 -1", "small.txt +1 -0"];
  const body = p.body("What changed");
  const at = want.map((w) => body.findIndex((l) => l.includes(w)));
  if (at.some((i) => i < 0)) fail(`"What changed" lacks: ${want.filter((_, k) => at[k] < 0).join(", ")}; it has:\n${body.join("\n")}`);
  if (at.some((i, k) => k && i < at[k - 1])) fail(`"What changed" is not the largest change first:\n${body.join("\n")}`);
  if (body.some((l) => /evidence\/|acceptance\//.test(l))) fail(`"What changed" counts evidence/ or acceptance/:\n${body.join("\n")}`);
  if (body.length !== want.length) fail(`"What changed" has ${body.length} lines for ${want.length} work files:\n${body.join("\n")}`);
  hasLine(p, "Decided for you", "app.txt:1: the greeting is hello (the request says so)");
  return "The page shows the result line, then What changed, Look at these, Decided for you, Next and Try it; What changed lists each work file, the largest change first.";
});
