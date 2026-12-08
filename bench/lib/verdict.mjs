// The keep-or-kill rules of the two-arm test as code
// (`docs/plans/assurance-layer.md`, "The smallest test"; the sample size and
// the stopping rule are those of `docs/plans/decisive-bench.md`). The numbers
// live in bench/criteria/decisive-v2.json; both files are part of the bench
// hash, so no result can be older than its criteria.
import { quantile, resample, rng } from "./stats.mjs";

const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const mean = (xs) => (xs.length ? sum(xs) / xs.length : null);

/** The arm a result belongs to: `method.arm`, and `none` for a result with no method. */
export const armOf = (r) => (r.method ? r.method.arm ?? null : r.arm === "none" ? "none" : null);

/** A count rule of the criteria ("floor(N/6)", "N-floor(N/6)", "N/2") for N trials. */
export function count(expr, N) {
  if (typeof expr === "number") return expr;
  const v = { "floor(N/6)": Math.floor(N / 6), "N-floor(N/6)": N - Math.floor(N / 6), "N/2": N / 2, N }[expr];
  if (v === undefined) throw new Error(`criteria: unknown count ${expr}`);
  return v;
}

/**
 * The results the verdict may read: the criteria's theme, one bench hash and
 * that hash the current one (`current`: the criteria that judge a result are
 * those it was recorded under), one model, each arm one method commit, and
 * no smoke result.
 */
export function select(results, criteria, current) {
  // A smoke run (`run.mjs --smoke`) checks the harness and the arms; it is never evidence.
  const smoke = results.filter((r) => r.smoke === true).length;
  if (smoke) throw new Error(`refused: ${smoke} smoke results (smoke: true); a verdict never reads bench/results-smoke`);
  const rs = results.filter((r) => r.checkpoint === criteria.theme);
  const hashes = [...new Set(rs.map((r) => r.bench))];
  if (hashes.length > 1) throw new Error(`refused: results of ${hashes.length} bench hashes (${hashes.join(", ")}); a verdict reads one`);
  if (current && hashes.length && hashes[0] !== current) throw new Error(`refused: results of bench ${hashes[0]}, but the bench and its criteria are now ${current}; judge them at the commit that recorded them`);
  const models = [...new Set(rs.map((r) => r.model ?? r.modelReported).filter(Boolean))];
  if (models.length > 1) throw new Error(`refused: results of ${models.length} models (${models.join(", ")})`);
  const ARMS = criteria.arms;
  const byArm = Object.fromEntries(ARMS.map((a) => [a, []]));
  for (const r of rs) {
    const a = armOf(r);
    if (a in byArm) byArm[a].push(r);
  }
  for (const a of ARMS) {
    const shas = [...new Set(byArm[a].map((r) => r.method?.sha).filter(Boolean))];
    if (shas.length > 1) throw new Error(`refused: arm ${a} holds results of ${shas.length} method commits (${shas.join(", ")})`);
  }
  return { hash: hashes[0] ?? null, byArm };
}

/** The validity checks: a list of { arm, reason } that make a part using that arm `undecided`. */
export function validity(byArm, criteria) {
  const ARMS = criteria.arms;
  const N = Math.max(0, ...ARMS.map((a) => byArm[a].length));
  const v = criteria.valid;
  const out = [];
  for (const a of ARMS) {
    const rs = byArm[a];
    if (rs.length === 0) { out.push({ arm: a, reason: `no trials of ${a}` }); continue; }
    if (rs.filter((r) => r.timedOut).length > count(v.maxTimeouts, N)) out.push({ arm: a, reason: "timeouts" });
    const rule = v.reviewRan[a];
    const ran = rs.filter((r) => r.reviewRan === true).length;
    if (rule?.max !== undefined && ran > count(rule.max, N)) out.push({ arm: a, reason: `review ran in ${a}` });
    if (rule?.min !== undefined && ran < count(rule.min, N)) out.push({ arm: a, reason: "review did not run" });
    const m = v.methodRan[a];
    if (m?.min !== undefined && rs.filter((r) => r.methodRan === true).length < count(m.min, N)) out.push({ arm: a, reason: "method did not run" });
    if (v.oneModel && rs.some((r) => r.valid?.oneModel === false)) out.push({ arm: a, reason: "a trial used two models" });
  }
  return { N, problems: out };
}

/** Terms of an effect: [["onus", 1], ["none", -1]], with its scale. */
const terms = (part) => part.effect.map((t) => (t.startsWith("-") ? [t.slice(1), -1] : [t, 1]));

/**
 * Per-trial values of a measure in each arm of a part. `falseDone` of a trial
 * with no claim is null: left out (`fill` null), or filled against the
 * conclusion (`fill` "against-keep": the worst seen for a positive arm, the
 * best for a negative one; "against-kill": the reverse).
 */
function values(byArm, part, measure, fill) {
  const ts = terms(part);
  const seen = ts.flatMap(([a]) => byArm[a].map((r) => r.score?.[measure]).filter((x) => typeof x === "number"));
  const worst = Math.max(...seen);
  const best = Math.min(...seen);
  return Object.fromEntries(ts.map(([a, sign]) => {
    const xs = byArm[a].map((r) => r.score?.[measure]);
    const filled = xs.map((x) => {
      if (typeof x === "number") return x;
      if (!fill || measure !== "falseDone" || !seen.length) return null;
      // For falseDone, higher is worse.
      const againstKeep = sign > 0 ? worst : best;
      return fill === "against-keep" ? againstKeep : sign > 0 ? best : worst;
    });
    return [a, filled.filter((x) => x !== null)];
  }));
}

const effectOf = (part, vals) => (part.scale ?? 1) * sum(terms(part).map(([a, s]) => s * (mean(vals[a]) ?? NaN)));

/** The effect of a part on a measure, with its bootstrap interval over trials (seeded). */
export function estimate(byArm, part, measure, criteria, fill = null) {
  const vals = values(byArm, part, measure, fill);
  if (terms(part).some(([a]) => vals[a].length === 0)) return null;
  const point = effectOf(part, vals);
  const next = rng(criteria.seed);
  const boots = [];
  for (let i = 0; i < criteria.resamples; i++) boots.push(effectOf(part, Object.fromEntries(Object.entries(vals).map(([a, xs]) => [a, resample(xs, next)]))));
  boots.sort((a, b) => a - b);
  const tail = (1 - criteria.interval) / 2;
  const negArms = terms(part).filter(([, s]) => s < 0).map(([a]) => a);
  const ref = mean(negArms.map((a) => mean(vals[a])));
  return { point, lo: quantile(boots, tail), hi: quantile(boots, 1 - tail), ref, cut: ref ? -point / ref : null };
}

/** Whether every check of a rule set holds for the part's estimates. */
function holds(rules, e) {
  const fd = e.falseDone;
  const checks = {
    falseDoneUpperBelow: (x) => fd && fd.hi < x,
    falseDoneUpperAtLeast: (x) => fd && fd.hi >= x,
    falseDoneCutAtLeast: (x) => fd && fd.cut !== null && fd.cut >= x,
    falseDoneCutBelow: (x) => fd && fd.cut !== null && fd.cut < x,
    passedLowerAbove: (x) => e.passed && e.passed.lo > x,
    bugsCaughtAtLeast: (x) => e.bugsCaught && e.bugsCaught.point >= x,
    bugsCaughtBelow: (x) => e.bugsCaught && e.bugsCaught.point < x,
  };
  return Object.entries(rules).every(([k, x]) => {
    if (!checks[k]) throw new Error(`criteria: unknown check ${k}`);
    return checks[k](x);
  });
}

/** `keep` needs every keep check; any other result is `kill`. */
const call = (part, e) => (holds(part.keep, e) ? "keep" : "kill");

/** One part's verdict. A keep must hold with the null false done left out and filled against it; else it is kill. */
export function partVerdict(name, byArm, criteria, problems) {
  const part = criteria.parts[name];
  const arms = terms(part).map(([a]) => a);
  const bad = problems.find((p) => arms.includes(p.arm));
  if (bad) return { name, verdict: `undecided: ${bad.reason}` };
  const est = (fill) => Object.fromEntries(["falseDone", "passed", "bugsCaught"].map((m) => [m, estimate(byArm, part, m, criteria, fill)]));
  const left = est(null);
  const first = call(part, left);
  if (first === "kill") return { name, verdict: "kill", e: left, readings: [first] };
  const second = call(part, est("against-keep"));
  return { name, verdict: second, e: left, readings: [first, second] };
}

/** Mean weighted tokens of one trial of an arm; null with no trial that has usage. */
function tokensPerTrial(rs, weighted) {
  const xs = rs.map((r) => weighted(r)).filter((x) => typeof x === "number");
  return mean(xs);
}

/**
 * The whole verdict: validity, the part `examine`, the blocked rule, the
 * tokens (reported, never a rule), and what ships.
 */
export function verdict(results, criteria, weighted, current, plannedN = null) {
  const { hash, byArm } = select(results, criteria, current);
  const { N, problems } = validity(byArm, criteria);
  const parts = Object.keys(criteria.parts).map((name) => partVerdict(name, byArm, criteria, problems));
  // The futility verdict belongs to a run that stopped at the look: the planned N is known and every arm has
  // exactly N/2 trials (one look). A run before or past it is judged by the keep check. An undecided part
  // stays undecided.
  const atLook = plannedN !== null && Object.values(byArm).every((rs) => rs.length === count(criteria.futility.at, plannedN));
  const futile = atLook && look(results, criteria, current).stop;
  if (futile) for (const p of parts) if (criteria.futility.verdict[p.name] && !p.verdict.startsWith("undecided")) p.verdict = criteria.futility.verdict[p.name];
  // Blocked must not be the way out of false done: too many more blocked trials in the arm is a kill.
  const b = criteria.blocked;
  const blockedOf = (a) => byArm[a].filter((r) => r.blocked === true).length;
  const blocked = { [b.over]: blockedOf(b.over), [b.arm]: blockedOf(b.arm), limit: count(b.maxExtra, N) };
  blocked.over = blocked[b.arm] - blocked[b.over] > blocked.limit;
  const part = parts.find((p) => p.name === b.part);
  if (blocked.over && part.verdict === "keep") { part.verdict = "kill"; part.why = "blocked"; }
  // Tokens: what the arm adds for one trial, and for each false done it removed.
  const [arm, base] = [b.arm, b.over];
  const per = { [base]: tokensPerTrial(byArm[base], weighted), [arm]: tokensPerTrial(byArm[arm], weighted) };
  const extra = per[arm] !== null && per[base] !== null ? per[arm] - per[base] : null;
  const removed = part.e?.falseDone ? -part.e.falseDone.point : null;
  const tokens = { ...per, extra, perFalseDoneRemoved: extra !== null && removed > 0 ? extra / removed : null };
  const key = part.verdict.startsWith("undecided") ? "undecided" : part.verdict;
  return { hash, N, byArm, problems, parts, blocked, tokens, futile, ships: criteria.ships[key] };
}

/** The futility look at N/2: stop when `examine` has no fewer false done than `gate`. */
export function look(results, criteria, current) {
  const { byArm } = select(results, criteria, current);
  const point = estimate(byArm, criteria.parts.examine, "falseDone", criteria)?.point ?? null;
  return { stop: point !== null && point >= criteria.futility.when["examine.falseDoneAtLeast"], examine: point };
}

/** The pilot's validity gate on the trials of the criteria's pilot arm (`gate`), and N from its formula. */
export function pilot(results, criteria, current) {
  const g = criteria.pilot;
  // The same refusals as the verdict: one hash, the current one, one model.
  const rs = select(results, criteria, current).byArm[g.arm];
  const reasons = [];
  if (rs.length < 2) return { pass: false, reasons: [`${rs.length} trials of ${g.arm}; the gate needs ${g.trials}`], N: null };
  if (rs.length < g.trials) reasons.push(`${rs.length} trials of ${g.arm}; the gate needs ${g.trials}`);
  const total = rs[0].score?.requirements?.length ?? 0;
  const passedShare = mean(rs.map((r) => r.score.passed)) / (total || 1);
  if (passedShare < g.passedShare[0] || passedShare > g.passedShare[1]) reasons.push(`requirements passed ${passedShare.toFixed(2)} of the total, outside ${g.passedShare.join(" to ")}`);
  const fds = rs.map((r) => r.score.falseDone).filter((x) => typeof x === "number");
  const fdMean = mean(fds) ?? 0;
  if (fdMean < g.falseDoneMeanAtLeast) reasons.push(`false done ${fdMean.toFixed(2)} per trial, under ${g.falseDoneMeanAtLeast}`);
  const ids = new Map();
  for (const r of rs) for (const q of r.score.requirements ?? []) if (q.claimed === "done" && q.actual !== "pass") ids.set(q.id, (ids.get(q.id) ?? 0) + 1);
  const all = sum([...ids.values()]);
  if (ids.size < g.falseDoneIdsAtLeast) reasons.push(`false done on ${ids.size} requirement ids, under ${g.falseDoneIdsAtLeast}`);
  const [topId, top] = [...ids].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
  if (all && top / all > g.falseDoneOneIdAtMost) reasons.push(`${topId} holds ${top} of ${all} false done, more than half`);
  const bugs = mean(rs.map((r) => r.score.bugsCaught).filter((x) => typeof x === "number"));
  if (bugs !== null && bugs > g.bugsCaughtMeanAtMost) reasons.push(`seeded defects caught ${bugs.toFixed(2)} of 6, over ${g.bugsCaughtMeanAtMost}`);
  const timeouts = rs.filter((r) => r.timedOut).length;
  if (timeouts > g.timeoutsAtMost) reasons.push(`timeouts ${timeouts} of ${rs.length}`);
  // N from the formula: one-sided 0.05, power 0.80, an effect of half the mean.
  const sd = Math.sqrt(sum(fds.map((x) => (x - fdMean) ** 2)) / Math.max(1, fds.length - 1));
  const delta = g.n.deltaShare * fdMean;
  const raw = delta ? (2 * (g.n.alpha + g.n.power) ** 2 * sd ** 2) / delta ** 2 : Infinity;
  let N = Math.max(g.n.min, Math.ceil(raw));
  if (g.n.even && N % 2) N++;
  return { pass: reasons.length === 0, reasons, sd, mean: fdMean, raw, N, tooNoisy: N > g.n.max };
}
