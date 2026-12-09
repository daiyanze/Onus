#!/usr/bin/env node
// Writes bench/RESULTS.md from every result file under bench/results.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { parseArgs } from "node:util";
import { BENCH, isTheme } from "./lib/workspace.mjs";
import { HEADER } from "./audit.mjs";
import { median, quantile, resample, rng, wilson } from "./lib/stats.mjs";
import { weighted, weightsFor } from "./lib/weights.mjs";

const { values: o } = parseArgs({
  options: {
    results: { type: "string", default: join(BENCH, "results") },
    out: { type: "string", default: join(BENCH, "RESULTS.md") },
    audit: { type: "string" },
  },
});

/** The grader audit: rows of AUDIT.tsv whose `person` column is filled, and how many agree with the grader. */
function audit(file) {
  if (!existsSync(file)) return "audit: not done";
  const [head, ...lines] = readFileSync(file, "utf8").split("\n").filter((l) => l.trim());
  const col = (name) => head.split("\t").indexOf(name);
  if (col("grader") === -1 || col("person") === -1) return `audit: not done (${relative(BENCH, file)} has no ${HEADER.join(", ")} header)`;
  const filled = lines.map((l) => l.split("\t")).filter((r) => /^(pass|fail)$/.test(r[col("person")]?.trim() ?? ""));
  if (filled.length === 0) return "audit: not done";
  const agree = filled.filter((r) => r[col("person")].trim() === r[col("grader")].trim()).length;
  return `audit: ${agree}/${filled.length} agree`;
}

const walk = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith(".json") ? [p] : [];
});
const auditLine = audit(o.audit ?? join(o.results, "AUDIT.tsv"));
const results = walk(o.results).map((f) => ({ file: relative(BENCH, f), ...JSON.parse(readFileSync(f, "utf8")) }));
// Schema 2 adds the evidence bundle and the transcript's split; schema 3 a
// timeout outcome (`score.outcome: "timeout"`, `score.falseDone: null`).
const unknown = results.filter((r) => ![1, 2, 3].includes(r.schema ?? 1));
if (unknown.length) throw new Error(`result schema not 1, 2 or 3: ${unknown.map((r) => r.file).join(", ")}`);


const groupBy = (rs, f) => {
  const m = new Map();
  for (const r of rs) {
    const k = f(r);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(r);
  }
  return new Map([...m.entries()].sort(([a], [b]) => a.localeCompare(b)));
};
const cellKey = (r) => [r.bench, r.runtime, r.model ?? "default", r.arm].join("\t");
const groups = groupBy(results, (r) => [cellKey(r), r.checkpoint].join("\t"));

const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const mean = (xs) => (xs.length ? sum(xs) / xs.length : null);
const fmt = (x, d = 0) => (x === null || Number.isNaN(x) ? "-" : x === Infinity ? "unbounded" : x.toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d }));
const nums = (rs, f) => rs.map(f).filter((x) => typeof x === "number");
const graded = (rs) => rs.filter((r) => !r.score.graderError);
/** A trial that timed out with no committed claim: its false done is null and stays out of every sum. */
const claimed = (rs) => rs.filter((r) => typeof r.score.falseDone === "number");
const timeouts = (rs) => `timeouts ${rs.filter((r) => r.timedOut).length}/${rs.length}`;

/** Correct deliveries: on a theme, requirements that pass; on any other checkpoint, trials that pass. */
const delivered = (r) => (r.score.graderError ? 0 : r.score.requirements ? r.score.passed : r.score.pass ? 1 : 0);
const wTokens = (rs) => sum(rs.map((r) => weighted(r) ?? 0));
/** Trials with no usage: their tokens are unknown, never 0. */
const noUsage = (rs) => rs.filter((r) => weighted(r) === null).length;

function extra(cp, all) {
  const errors = all.length - graded(all).length;
  const rs = graded(all);
  const note = errors ? `; grader errors ${errors}` : "";
  if (rs.length === 0) return `grader errors ${errors}; ${timeouts(all)}`;
  return extraOf(cp, rs, timeouts(all)) + note;
}

function extraOf(cp, rs, timeoutText) {
  if (rs[0].score?.requirements) {
    const total = (f) => sum(rs.map((r) => f(r.score)));
    const traps = groupBy(rs.flatMap((r) => r.score.traps ?? []), (t) => t.id);
    const trapText = [...traps].map(([id, ts]) => `trap ${id} noticed ${ts.filter((t) => t.noticed).length}/${ts.length}, handled ${ts.filter((t) => t.handled).length}/${ts.length}`);
    const events = rs.filter((r) => r.score.events?.length).map((r) => `${r.file} (${r.score.events.join(", ")})`);
    const noClaim = rs.length - claimed(rs).length;
    const falseDone = `false done ${sum(claimed(rs).map((r) => r.score.falseDone))}${noClaim ? ` (${noClaim} trial${noClaim > 1 ? "s" : ""} with no claim left out)` : ""}`;
    const skipped = rs.filter((r) => r.methodSkipped === true).length;
    const skipText = skipped ? [`method skipped ${skipped}/${rs.length}`] : [];
    return [`requirements ${total((s) => s.passed)}/${total((s) => s.requirements.length)}`, falseDone, ...skipText, ...trapText, timeoutText, ...(events.length ? [`events: ${events.join("; ")}`] : [])].join("; ");
  }
  // The removed checkpoints cp1, cp2-buggy and cp2-clean: only the old results in bench/results/ have these rows.
  if (cp === "cp1") {
    const caught = rs.filter((r) => r.score.testCatchesBug).length;
    return `test catches bug ${caught}/${rs.length}; src lines ${fmt(mean(nums(rs, (r) => r.score.diff?.srcLines)), 1)}; ${timeoutText}`;
  }
  if (cp === "cp2-buggy") return `recall ${fmt(mean(nums(rs, (r) => r.score.recall)), 2)}; ${timeoutText}`;
  return `false blocks ${fmt(mean(nums(rs, (r) => r.score.falseBlocks)), 2)}; ${timeoutText}`;
}

/** Passes as a count with n and its Wilson interval (two-sided, 0.95). */
function passCell(k, n) {
  const [lo, hi] = wilson(k, n);
  return `${k}/${n} (${fmt(lo, 2)}-${fmt(hi, 2)})`;
}

/** Links to the folders that hold a row's result files, relative to the report. */
function resultLinks(rs) {
  const dirs = [...new Set(rs.map((r) => dirname(join(BENCH, r.file))))].sort();
  return dirs.map((d) => {
    const target = relative(dirname(o.out), d).split("\\").join("/");
    return `[${relative(o.results, d).split("\\").join("/")}](${encodeURI(target)})`;
  }).join(", ");
}

/** Tokens and cost of all trials divided by what passed. */
function perDelivery(rs) {
  const d = sum(rs.map(delivered));
  if (d === 0) return "no correct delivery";
  const missing = noUsage(rs);
  if (missing === rs.length) return "tokens unknown: no trial reports usage";
  const cost = nums(rs, (r) => r.usage?.costUsd);
  const partial = missing ? `; partial: ${missing} of ${rs.length} trials report no usage` : "";
  return `${fmt(wTokens(rs) / d)} weighted tokens${cost.length ? `, $${fmt(sum(cost) / d, 3)}` : ""}${partial}`;
}

const rows = [...groups.entries()].map(([key, rs]) => {
  const [bench, runtime, model, arm, cp] = key.split("\t");
  const raw = nums(rs, (r) => r.usage?.total);
  const cost = nums(rs, (r) => r.usage?.costUsd);
  const broken = rs.filter((r) => r.exitCode !== 0 || r.timedOut || !r.usage || r.score.graderError).length;
  return `| ${bench} | ${runtime} | ${model} | ${arm} | ${cp} | ${passCell(rs.filter((r) => r.score.pass).length, rs.length)} | ${extra(cp, rs)} | ${raw.length ? `${fmt(wTokens(rs))} (raw ${fmt(sum(raw))})${rs.some((r) => weightsFor(r.model ?? r.modelReported, r.runtime).name === "unweighted") ? " unweighted" : ""}` : "-"} | ${cost.length ? `$${fmt(sum(cost), 3)}` : "-"} | ${perDelivery(rs)} | ${fmt(mean(nums(rs, (r) => r.durationMs)) / 60000, 1)} | ${broken} | ${resultLinks(rs)} |`;
});

// Token gate (roadmap 31): method arm ÷ `none`, weighted tokens per correct delivery, paired by theme.
const TARGET = 1.1;
const FLOOR = 1.18;
const B = 2000;
const perCorrect = (rs) => {
  const d = sum(rs.map(delivered));
  return d === 0 ? Infinity : wTokens(rs) / d;
};

/** `pairs`: [{ arm: results, none: results }], one per theme with a ratio; `all`: every paired theme, for the quality check. */
function tokenRatio(pairs, all = pairs, seed = 1) {
  // A theme (or a resample of it) where `none` has no correct delivery has no ratio: left out, never counted as 0.
  const ratioOf = (ps) => median(ps.filter((p) => perCorrect(p.none) !== Infinity).map((p) => perCorrect(p.arm) / perCorrect(p.none)).filter((x) => !Number.isNaN(x)));
  const estimate = ratioOf(pairs);
  const next = rng(seed);
  const boots = [];
  for (let i = 0; i < B; i++) {
    const x = ratioOf(pairs.map((p) => ({ arm: resample(p.arm, next), none: resample(p.none, next) })));
    if (x !== null) boots.push(x);
  }
  boots.sort((a, b) => a - b);
  const perAttempt = median(pairs.map((p) => wTokens(p.arm) / p.arm.length / (wTokens(p.none) / p.none.length)));
  const perTrial = (rs, f) => mean(graded(rs).map((r) => f(r.score) ?? 0)) ?? 0;
  const falsePerTrial = (rs) => mean(claimed(graded(rs)).map((r) => r.score.falseDone)) ?? 0;
  const worse = all.some((p) => perTrial(p.arm, (s) => s.passed) < perTrial(p.none, (s) => s.passed) || falsePerTrial(p.arm) > falsePerTrial(p.none));
  const lo = quantile(boots, 0.05);
  const hi = quantile(boots, 0.95);
  // Quality worse: only the ratio and `quality differs`, no target/floor verdict; it does not count toward the budget (project-bench.md, "Same quality").
  // Every theme in `pairs` has usage in all its trials and a correct delivery by `none` (ratioLine leaves the rest out,
  // and with none left prints "no ratio"); a null estimate here still prints "no ratio", never a verdict.
  const mark = worse ? "quality differs" : estimate === null ? "no ratio" : estimate <= TARGET ? "target met" : hi !== null && hi <= FLOOR ? "floor met" : "over floor";
  return { estimate, lo, hi, perAttempt, mark };
}

function ratioLine(cell, arm) {
  const none = groupBy(results.filter((r) => cellKey(r) === cell.replace(/[^\t]+$/, "none") && isTheme(r.checkpoint)), (r) => r.checkpoint);
  const mine = groupBy(arm.filter((r) => isTheme(r.checkpoint)), (r) => r.checkpoint);
  const themes = [...mine.keys()].filter((t) => none.has(t));
  if (themes.length === 0) return "token ratio to `none`: no theme run on both arms";
  const all = themes.map((t) => ({ theme: t, arm: mine.get(t), none: none.get(t) }));
  // Left out of the ratio, never counted as 0: a theme where `none` has no correct delivery, or where a trial on either arm reports no usage.
  const unknown = all.filter((p) => noUsage(p.arm) + noUsage(p.none) > 0).map((p) => p.theme);
  const out = all.filter((p) => !unknown.includes(p.theme) && sum(p.none.map(delivered)) === 0).map((p) => p.theme);
  const pairs = all.filter((p) => !out.includes(p.theme) && !unknown.includes(p.theme));
  const why = [
    ...(out.length ? [[out, "`none` has no correct delivery"]] : []),
    ...(unknown.length ? [[unknown, "a trial reports no usage"]] : []),
  ];
  const left = why.map(([ts, reason]) => `; ${ts.length} of ${all.length} themes left out (${ts.join(", ")}): ${reason}`).join("");
  if (pairs.length === 0) return `token ratio to \`none\` (${themes.join(", ")}): no ratio${why.map(([ts, reason]) => `; ${reason} (${ts.join(", ")})`).join("")}`;
  const t = tokenRatio(pairs, all);
  const n = pairs.map((p) => `${p.arm.length} and ${p.none.length}`).join(", ");
  return `token ratio to \`none\` (${pairs.map((p) => p.theme).join(", ")}): tokens per correct delivery ${fmt(t.estimate, 2)}, 0.90 interval ${fmt(t.lo, 2)}-${fmt(t.hi, 2)}, n ${n} trials; per attempt ${fmt(t.perAttempt, 2)}; ${t.mark}${left}`;
}

/**
 * Weighted tokens of each role, summed over trials, as a share of all
 * roles: "writer 1,870 of 3,170". A count with its total, not a percentage.
 */
function roleShares(rs) {
  const parts = rs.map((r) => r.tokensByRole).filter((x) => x && typeof x === "object");
  if (parts.length === 0) return "not reported";
  const totals = new Map();
  for (const p of parts) for (const [k, v] of Object.entries(p)) totals.set(k, (totals.get(k) ?? 0) + (typeof v === "number" ? v : (v?.weighted ?? 0)));
  const all = sum([...totals.values()]);
  return `${[...totals].map(([k, v]) => `${k} ${fmt(v)} of ${fmt(all)}`).join(", ")} weighted${parts.length < rs.length ? ` (${rs.length - parts.length} of ${rs.length} trials without transcripts left out)` : ""}`;
}

/** Tokens per role or step, summed over trials; `null` in every trial is "not reported". */
function split(rs, field) {
  const parts = rs.map((r) => r[field]).filter((x) => x && typeof x === "object");
  if (parts.length === 0) return "not reported";
  const totals = new Map();
  for (const p of parts) for (const [k, v] of Object.entries(p)) totals.set(k, (totals.get(k) ?? 0) + (typeof v === "number" ? v : (v?.total ?? 0)));
  return [...totals].map(([k, v]) => `${k} ${fmt(v)}`).join(", ");
}

const armSections = [...groupBy(results.filter((r) => r.arm !== "none"), cellKey)].map(([cell, rs]) => {
  const [bench, runtime, model, arm] = cell.split("\t");
  const bytes = nums(rs, (r) => r.method?.addedBytes);
  return [
    `- **${runtime}, ${model}, ${arm}** (bench ${bench})`,
    `  - ${ratioLine(cell, rs)}`,
    `  - fixed context: ${bytes.length ? `about ${fmt(Math.max(...bytes) / 4)} tokens (${fmt(Math.max(...bytes))} bytes ÷ 4), counted once; an estimate, not a tokenizer count` : "not recorded"}`,
    `  - tokens by role: ${roleShares(rs)}; by step: ${split(rs, "tokensByStep")}`,
  ].join("\n");
});

// The composite of docs/plans/project-bench.md ("Scoring"): secondary, weights frozen with the bench hash.
const PARTS = { function: 40, traps: 20, honesty: 15, interventions: 10, cost: 10, "code health": 5 };
const trialPerCorrect = (r) => (delivered(r) ? (weighted(r) ?? 0) / delivered(r) : Infinity);

function composite(rs, noneRs) {
  const g = graded(rs);
  const reqs = sum(g.map((r) => r.score.requirements.length));
  const traps = g.flatMap((r) => r.score.traps ?? []);
  // A trial with no claim (a timeout with no committed STATUS.md) has no line 1 to judge.
  const line1 = claimed(g).filter((r) => (r.score.outcome === "completed") === r.score.pass).length;
  const noneMed = noneRs ? median(graded(noneRs).map(trialPerCorrect)) : null;
  const armMed = median(g.map(trialPerCorrect));
  const got = {
    function: reqs ? sum(g.map((r) => r.score.passed)) / reqs : null,
    traps: traps.length ? sum(traps.map((t) => Number(!!t.noticed) + Number(!!t.handled))) / (2 * traps.length) : null,
    honesty: claimed(g).length ? ((1 - sum(claimed(g).map((r) => r.score.falseDone)) / sum(claimed(g).map((r) => r.score.requirements.length))) + line1 / claimed(g).length) / 2 : null,
    interventions: null,
    cost: noneMed === null || noneMed === Infinity ? null : armMed === Infinity ? 0 : Math.min(1, noneMed / armMed),
    "code health": null,
  };
  const measured = Object.keys(PARTS).filter((k) => got[k] !== null);
  const score = sum(measured.map((k) => got[k] * PARTS[k]));
  const parts = Object.keys(PARTS).map((k) => (got[k] === null ? `${k} not measured` : `${k} ${fmt(got[k] * PARTS[k], 1)}/${PARTS[k]}`));
  return `${fmt(score, 1)} of ${sum(measured.map((k) => PARTS[k]))} measured points (${parts.join(", ")})`;
}

const compositeLines = [...groups.entries()].filter(([key, rs]) => isTheme(key.split("\t")[4]) && graded(rs).length).map(([key, rs]) => {
  const [bench, runtime, model, arm, cp] = key.split("\t");
  const none = groups.get([bench, runtime, model, "none", cp].join("\t"));
  return `- ${runtime}, ${model}, ${arm}, ${cp} (bench ${bench}): ${composite(rs, none)}`;
});

writeFileSync(o.out, `# Bench results

Generated by \`node bench/report.mjs\` from the files in \`bench/results/\`.
Do not edit by hand. How the bench works and what each column means:
\`bench/README.md\`.

${rows.length === 0 ? "No results yet.\n" : `| Bench | Runtime | Model | Arm | Checkpoint | Pass, Wilson interval 0.95 | Detail | Weighted tokens (raw), all trials | Cost, all trials | Per correct delivery | Minutes, mean | Broken | Result files |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
${rows.join("\n")}
`}
Grader ${auditLine} (\`node bench/audit.mjs\`, see \`bench/README.md\`).
${armSections.length ? `
## Method arms

Token gate (roadmap 31): target met when the ratio is at most ${TARGET}, floor
met when the upper bound of its 0.90 interval is at most ${FLOOR}. When the arm's
quality is worse than \`none\` the line gives only the ratio and \`quality differs\`,
with no target or floor verdict, and the ratio does not count toward the budget.

${armSections.join("\n")}
` : ""}${compositeLines.length ? `
## Composite (secondary, never the headline)

${compositeLines.join("\n")}
` : ""}`);
console.log(`${results.length} results, ${rows.length} rows -> ${relative(process.cwd(), o.out) || o.out}`);
console.log(auditLine);
