// onus report --check refuses filler: a slot with a praise word (successfully, seamlessly, robust, comprehensive, elegant, 成功地, 完美,
// 圆满) is a fault that names the word, and "What changed" that says only none, n/a, - or 无 is a fault.
import { fail, lockSprint, verify, withRepo } from "./repo.mjs";

withRepo("onus/f1", (r) => {
  lockSprint(r, "f1");
  r.commit("plan: f1");
  r.put("app.txt", "hello world\n");
  r.commit("work");
  verify(r, "f1", 0);
  const good = ["## f1: pass", "2/2 checks · 1 run · 0 min · 1 file +1 -1", "", "What changed: app.txt says hello world.", "What the checks prove:", "- app.txt says hello", "- app.txt says world", "What no check proves:", "- none", "Choices:", "- grep: app.txt is one line", "Next: none"];
  const text = (from, to) => `${good.map((l) => (l.startsWith(from) ? to : l)).join("\n")}\n`;
  const ok = r.check("f1", text("Next", "Next: none"));
  if (ok.code !== 0) fail(`--check of the good report: exit ${ok.code}\n${ok.faults.join("\n")}`);
  for (const [from, to, word] of [
    ["What changed", "What changed: app.txt now successfully says hello world.", "successfully"],
    ["- grep", "- grep: a robust choice", "robust"],
    ["Next", "Next: A Comprehensive test of the words.", "comprehensive"],
    ["What changed", "What changed: app.txt 成功地 写了 hello world。", "成功地"],
    ["- grep", "- grep: 完美 的选择", "完美"],
  ]) {
    const c = r.check("f1", text(from, to));
    if (c.code !== 1 || c.faults.length !== 1 || !c.faults[0].toLowerCase().includes(word)) fail(`--check with "${to}": exit ${c.code}, expected 1 and one fault that names "${word}"\n${c.faults.join("\n")}`);
  }
  for (const v of ["none", "N/A", "-", "无"]) {
    const c = r.check("f1", text("What changed", `What changed: ${v}`));
    if (c.code !== 1 || c.faults.length !== 1 || !/What changed/.test(c.faults[0])) fail(`--check with "What changed: ${v}": exit ${c.code}, expected 1 and one fault for What changed\n${c.faults.join("\n")}`);
  }
});

console.log("onus report --check refuses praise words in a slot and an empty What changed.");
