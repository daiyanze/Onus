// Helper for the checks of a2-skill: reads the two files of the skill, and
// holds the steps that are true today and must stay true (the line limits,
// and what the checks of acceptance/a1-skill ask, written again here).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export const root = process.env.ONUS_ROOT ?? process.cwd();
export const SKILL = "skills/onus/SKILL.md";
export const FEATURE = "skills/onus/workflows/feature.md";
export const fail = (m) => { console.error(`FAIL: ${m}`); process.exit(1); };
export const read = (rel) => {
  const path = join(root, rel);
  if (!existsSync(path)) fail(`${rel} is missing`);
  return readFileSync(path, "utf8");
};
/** One line of text, so that a phrase broken over two lines is still found. */
export const flat = (text) => text.replace(/\s+/g, " ");
/** Both files of the skill, as one line each. */
export const both = () => `${flat(read(SKILL))} \n ${flat(read(FEATURE))}`;

/** The numbered steps of a text: each item with its following lines, as one line. */
export const items = (text) => {
  const out = [];
  for (const line of text.split("\n")) {
    if (/^\s{0,3}\d+[.)]\s/.test(line)) out.push(line);
    else if (/^#{1,6}\s/.test(line) || !line.trim()) out.push(null);
    else if (out.length && out.at(-1) !== null) out[out.length - 1] += ` ${line}`;
  }
  return out.filter(Boolean).map(flat);
};

/** Still true of SKILL.md: 80 lines at most, and what acceptance/a1-skill asks of it. */
export function skillStillTrue() {
  const text = read(SKILL);
  const count = text.trimEnd().split("\n").length;
  if (count > 80) fail(`${SKILL} has ${count} lines; 80 at most`);
  const needs = {
    "a subagent writes the checks": /sub-?agent/i, "no writer context": /context/i, "the checks": /\bchecks?\b/i,
    "the command `onus lock`": /onus(\.mjs)? lock\b/, "the plan commit": /\bcommit/i, "the writer": /\bwriter\b/i,
    "the command `onus verify`": /onus(\.mjs)? verify\b/, "the evidence": /\bevidence\b/i, "the PR": /\bPR\b|pull request/i,
  };
  const missing = Object.entries(needs).filter(([, re]) => !re.test(text)).map(([k]) => k);
  if (missing.length) fail(`${SKILL} no longer names (a1-skill): ${missing.join("; ")}`);
  const body = text.replace(/^---\n[\s\S]*?\n---\n/, "");
  const steps = body.split("\n").filter((l) => /^(#{1,6}\s+(step\s+)?\d+\b|\s{0,3}\d+[.)]\s)/i.test(l)).length;
  if (steps < 4) fail(`${SKILL} has ${steps} numbered steps; 4 at least (a1-skill)`);
  const RESULT = "(pass|fail|tamper|blocked)";
  const rules = {
    "what verify counts as tamper": /\btamper/i,
    "the meaning of verify's exit codes": new RegExp(`\\b[0-3]\\s*(=|:|is|means|for|on)?\\s*${RESULT}\\b|\\b${RESULT}\\s*(=|:|is|\\()?\\s*[0-3]\\b|exit codes?\\b[^\\n]*\\b[1-3]\\b`, "i"),
    "the fields of BLOCKED.md": /criterion:[\s\S]*missing:[\s\S]*tried:/i,
    "the no-progress stop": /no[- ]progress/i,
    "the rule on deleted test files": /(delet|remov)\w*[^.\n]*\btest files?\b|\btest files?\b[^.\n]*(delet|remov)/i,
  };
  const again = Object.entries(rules).filter(([, re]) => re.test(body)).map(([k]) => k);
  if (again.length) fail(`${SKILL} writes again a rule that onus verify holds (a1-skill): ${again.join("; ")}`);
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!fm || !/^name:[ \t]*["']?onus["']?[ \t]*$/m.test(fm[1]) || !/^description:[ \t]*\S/m.test(fm[1])) fail(`${SKILL}: the frontmatter needs name onus and a description (a1-skill)`);
  let npm = "frontmatter read here (no node_modules)";
  if (existsSync(join(root, "node_modules", "yaml"))) {
    const script = JSON.parse(read("package.json")).scripts.check;
    const r = spawnSync("sh", ["-c", script], { cwd: root, encoding: "utf8" });
    if (r.status !== 0) fail(`the check script (\`${script}\`) exit ${r.status} (a1-skill)\n${r.stdout}${r.stderr}`);
    npm = "the check script of package.json passes";
  }
  return `still true: ${count} lines (80 at most), the a1-skill names, steps only, ${npm}`;
}

/** Still true of feature.md: 40 lines at most, and the four parts in order, none empty. */
export function featureStillTrue() {
  const lines = read(FEATURE).trimEnd().split("\n");
  if (lines.length > 40) fail(`${FEATURE} has ${lines.length} lines; 40 at most`);
  const label = (line) => {
    const m = /^#{1,6}\s+\W*(when|proof|steps|notes?)\b/i.exec(line) ?? /^\*{0,2}(when|proof|steps|notes?)\*{0,2}:/i.exec(line);
    return m ? m[1].toLowerCase().replace(/^notes$/, "note") : null;
  };
  const found = lines.map((line, i) => ({ part: label(line), i, line })).filter((x) => x.part);
  const order = found.map((x) => x.part).join();
  if (order !== "when,proof,steps,note") fail(`${FEATURE} must keep the parts When, Proof, Steps, Note, once each and in that order (a1-skill); found: ${order || "none"}`);
  found.forEach((x, n) => {
    const rest = x.line.replace(/^[#*\s]*\w+[*:\s]*/, "");
    const body = lines.slice(x.i + 1, found[n + 1]?.i ?? lines.length).join("").trim();
    if (!x.line.startsWith("#") ? !(rest + body).trim() : !body) fail(`${FEATURE}: the part ${x.part} is empty (a1-skill)`);
  });
  const steps = lines.slice(found[2].i + 1, found[3].i).join("\n");
  return { steps, note: `still true: ${lines.length} lines (40 at most), the parts When, Proof, Steps, Note` };
}
