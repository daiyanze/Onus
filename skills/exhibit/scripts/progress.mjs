#!/usr/bin/env node
/**
 * Where a goal stands, derived from GitHub each time; nothing is stored.
 *
 *   node progress.mjs --repo <o>/<r> --goal <slug> --issues 31,32,33 [--sprint <milestone>]
 *     [--progress-issue <n>] [--run <inputs.json>] [--exhibit-url <url>] [--now <ISO>] [--body | --json]
 *
 * `--run` holds what only the live run knows (record, section 3):
 * `{"grant": false, "take": [{"issue": 31, "since": "<ISO>"}], "reviewIds": [123], "budgetSpent": false}`.
 * A missing file or field means grant false, take null, reviewIds null, budgetSpent false: what a
 * session `/exhibit` knows. `--sprint S02` makes it a sprint goal. `--body` (default) prints the
 * progress issue body, `--json` what `derive` returns. Exits 2 when it cannot run.
 *
 * This comment is the one place that says what is derived. Every rule below has a test in
 * progress.test.mjs named after it. Record: docs/plans/visible-progress.md, Design 3 and
 * "The contract". It reads, with `gh api`: the repository, AGENTS.md on the default branch, the
 * goal's issues, every PR, and for each goal PR its comments, files and check runs. Nothing about
 * the owner is read or counted.
 *
 * Rules.
 * - goal-prs: a PR belongs to an issue when its body says `Closes #n` (or close(d), fix(es|ed),
 *   resolve(s|d)) or its branch holds `<n>-` after a `/` or at its start. In a sprint goal only PRs
 *   into `sprint/<milestone>` count, and one merged there is merged. Of several, the open one is
 *   used, else the last merged, else the newest.
 * - review: a comment beginning `_Review by an independent agent (<model>), at <40-hex SHA>._`;
 *   a reply quoting one is not one, nor a size stop, whose `**Checks:**` line says `not reviewed:
 *   over the size limit` (`cross-examine` step 1: not a round). With `reviewIds`, only those IDs
 *   count. Its verdict is the `**Verdict:**` line: approve, approve with nits or request changes.
 * - checks: `passed` when the head has check runs and all completed with success, neutral or
 *   skipped; `pending` while one runs; `none` with no run; else `failed`.
 * - exhibit-section: a PR body with a `## Exhibit` heading must pass `check-exhibit.mjs --section`;
 *   one without it (a change a user cannot see) passes.
 * - ready: an open PR whose newest review approves and names its head, with checks `passed` and
 *   its exhibit section passing.
 * - state, the first that applies: `done` (issue closed or PR merged); `parked` (label
 *   `owner:human+agent`); `ready`; `back-uphill` (newest review requests changes); `built` (an
 *   open PR); `figuring-out` (in flight, no PR); `waiting`. `rounds` counts reviews that
 *   requested changes, on any of its PRs.
 * - in-flight: issues of the `take` rows; with `take` null, refs `refs/claims/<n>` (since: the
 *   ref's commit date); with neither, `unknown`, and no stall is detected.
 * - finished-unit: a PR opened, a review, a merge, or the first check run on a commit of the PR
 *   (a pushed fix), by GitHub's timestamps.
 * - remaining-path: the issues not done on a longest chain of "Depends on" edges between goal
 *   issues; with no edges, all issues not done.
 * - health: `off-track` when a parked issue is on the remaining path or `budgetSpent`; `at-risk`
 *   when an issue has 2 rounds or more, or an in-flight issue has had no finished unit for 6 hours
 *   (counting from its `take` row); else `on-track`. (A demo failing twice joins in M2.)
 * - waiting: parked issues, plus ready PRs the owner must merge: all without a grant; with one,
 *   those touching a protected path, unless the PR goes into the sprint branch of a sprint goal
 *   (AGENTS.md, "Sprint branches"). In a sprint goal, an open PR from `sprint/<milestone>` into
 *   the default branch is one more.
 * - protected: a file (or a PR's old file name) equal to a backticked path under AGENTS.md's
 *   `## Protected paths`, or inside one ending in `/`; `.github/` always.
 * - criteria: the items of the issue's `## Acceptance criteria` (or `## Acceptance`) list (`-`, `*` or `1.`),
 *   `AC<k>` by position. The latest answer across the PR's reviews: `met` shows `met (kind not
 *   judged)` when the newest review names the PR's head (at merge, for a merged PR), else `met at
 *   sha` with that review's SHA; `not met` and `cannot tell` as they are; none is `not shown`. A
 *   closed Investigation or Spike (title or label) with no PR is `answered`, linked to the issue.
 * - bottom-line: `<🟢 On track|🟡 At risk|🔴 Off track> · <n> decision(s) need(s) you ·
 *   <done>/<total> done · updated <YYYY-MM-DD HH:MM>`, the time in UTC, then ` · not pinned` (no pinned
 *   progress issue), then ` · in flight: unknown`.
 * - graph: Mermaid `graph LR`, a node per issue coloured by state, an edge from each dependency.
 *   Past 30 nodes the done issues become one node; if still past 30, issues off the remaining
 *   path become one node per milestone.
 * - body: the bottom line, the graph, `Promised vs shown` (criteria cut to eight words) and the
 *   latest exhibit's link. Past 60,000 characters the graph becomes that link, then promise lines
 *   are cut and counted.
 * - same-inputs: the same answers and `now` give the same body.
 *
 * It does not see: commit statuses; `docket` step 5.3's git checks; whether evidence is true.
 */
import { readFileSync, realpathSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { checkExhibit } from "./check-exhibit.mjs";

/** @typedef {'waiting'|'figuring-out'|'built'|'back-uphill'|'ready'|'done'|'parked'} State */
/** @typedef {'on-track'|'at-risk'|'off-track'} Health */
/** @typedef {{repo: string, goal: string, issues: number[], progressIssue: number | null, sprint?: string | null}} Goal */
/** @typedef {{grant: boolean, take: {issue: number, since: string}[] | null, reviewIds: number[] | null, now: Date, budgetSpent?: boolean}} RunInputs */
/** @typedef {{number: number, title: string, milestone: string | null, state: State, rounds: number, pr: number | null, ready: boolean, checks: string | null, dependsOn: number[], onPath: boolean}} IssueState */
/** @typedef {{issue: number, ac: number, text: string, status: string, sha: string | null, review: string | null}} Criterion */
/** @typedef {{health: Health, waiting: number, done: number, total: number, pinned: boolean, inFlight: 'known' | 'unknown'}} Summary */
/** @typedef {(args: string[]) => Promise<any>} Gh  runs `gh api <args>`; injected so tests use fixtures */

export const PARKED_LABEL = "owner:human+agent";
export const MAX_NODES = 30;
export const MAX_BODY = 60000;
const STALL_MS = 6 * 3600 * 1000;
const REVIEW_HEAD = /^_Review by an independent agent \([^)\n]*\), at ([0-9a-f]{40})\._/;
const VERDICT = /^\*\*Verdict:\*\*\s*(approve with nits|approve|request changes)\b/im;
const AC_LINE = /^\s*[-*]\s+AC(\d+)\s+(.*?):\s+(not met|cannot tell|met)(?=\s+-\s|\s*[.;]?\s*$)/;
const SIZE_STOP = /^\*\*Checks:\*\*\s*not reviewed: over the size limit/im;
const CLOSES = /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+#(\d+)\b/gi;
const STATES = ["waiting", "figuring-out", "built", "back-uphill", "ready", "done", "parked"];
const t = (d) => new Date(d).getTime();
const byNum = (a, b) => a - b;
const names = (labels) => (labels ?? []).map((l) => (typeof l === "string" ? l : l.name));

/** The lines under a `## <name>` heading, up to the next heading of level 1 or 2. */
function section(body, headings) {
  const lines = (body ?? "").replace(/\r\n?/g, "\n").split("\n");
  const start = lines.findIndex((l) => headings.some((h) => l.trim().toLowerCase() === `## ${h}`.toLowerCase()));
  if (start === -1) return null;
  const end = lines.findIndex((l, i) => i > start && /^##?\s/.test(l));
  return lines.slice(start + 1, end === -1 ? undefined : end);
}

/** "Depends on": every `#n`, and `#a to #b` as the range. */
export function dependsOn(body) {
  const text = (section(body, ["Depends on"]) ?? []).join("\n");
  const found = new Set([...text.matchAll(/#(\d+)/g)].map((m) => Number(m[1])));
  for (const m of text.matchAll(/#(\d+)\s+to\s+#(\d+)/g)) for (let n = +m[1]; n <= +m[2]; n++) found.add(n);
  return [...found].sort(byNum);
}

/** Acceptance criteria: the top-level list items, in order. */
export function criteriaOf(body) {
  const items = [];
  for (const line of section(body, ["Acceptance criteria", "Acceptance"]) ?? []) {
    const m = line.match(/^(?:[-*]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.*)$/);
    if (m) items.push(m[1].trim());
    else if (items.length && /^\s+\S/.test(line)) items[items.length - 1] += ` ${line.trim()}`;
  }
  return items;
}

/** A review comment's SHA, verdict and AC answers, or null. */
export function parseReview(c) {
  const head = (c.body ?? "").match(REVIEW_HEAD);
  if (!head || SIZE_STOP.test(c.body)) return null;
  const answers = new Map();
  for (const line of c.body.split(/\r?\n/)) {
    const m = line.match(AC_LINE);
    if (m) answers.set(Number(m[1]), m[3]);
  }
  return { id: c.id, url: c.html_url, at: c.created_at, sha: head[1], verdict: c.body.match(VERDICT)?.[1].toLowerCase() ?? null, answers };
}

/** The issue numbers a PR closes or names in its branch. */
export function prIssues(pr) {
  const found = [...(pr.body ?? "").matchAll(CLOSES)].map((m) => Number(m[1]));
  for (const m of (pr.head?.ref ?? "").matchAll(/(?:^|\/)(\d+)-/g)) found.push(Number(m[1]));
  return new Set(found);
}

/** AGENTS.md's protected paths, `.github/` always among them. */
export function protectedPaths(agents) {
  const text = (section(agents, ["Protected paths"]) ?? []).join("\n");
  return [...new Set([".github/", ...[...text.matchAll(/`([^`\s]+)`/g)].map((m) => m[1])])].sort();
}

export const isProtected = (file, paths) => paths.some((p) => (p.endsWith("/") ? file.startsWith(p) : file === p));

/** none | pending | failed | passed */
export function checksOf(runs) {
  if (!runs?.length) return "none";
  if (runs.some((r) => r.status !== "completed")) return "pending";
  return runs.every((r) => ["success", "neutral", "skipped"].includes(r.conclusion)) ? "passed" : "failed";
}

/** The issues on a longest chain of dependency edges among `open`. */
export function remainingPath(open, deps) {
  const set = new Set(open);
  const preds = new Map(open.map((n) => [n, (deps.get(n) ?? []).filter((d) => set.has(d) && d !== n)]));
  const succs = new Map(open.map((n) => [n, open.filter((m) => preds.get(m).includes(n))]));
  const depth = (n, next, memo, seen = new Set()) => {
    if (!memo.has(n)) {
      if (seen.has(n)) return 0; // a cycle: stop there
      seen.add(n);
      memo.set(n, 1 + Math.max(0, ...next.get(n).map((m) => depth(m, next, memo, seen))));
    }
    return memo.get(n);
  };
  const [to, from] = [new Map(), new Map()];
  const len = (n) => depth(n, preds, to) + depth(n, succs, from) - 1;
  const max = Math.max(0, ...open.map(len));
  return new Set(open.filter((n) => len(n) === max));
}

/** Runs `gh api <args>` and parses what it prints. */
export function realGh(args) {
  const run = spawnSync("gh", ["api", ...args], { encoding: "utf8", maxBuffer: 1 << 28 });
  if (run.status !== 0) return Promise.reject(new Error(`gh api ${args.join(" ")}: ${run.stderr.trim()}`));
  return Promise.resolve(run.stdout.trim() ? JSON.parse(run.stdout) : null);
}

const paged = async (gh, path) => (await gh(["--paginate", "--slurp", path])).flat();
const checkRuns = async (gh, repo, sha) => (await gh([`repos/${repo}/commits/${sha}/check-runs?per_page=100`]))?.check_runs ?? [];

/** @param {Goal} goal @param {RunInputs} run @param {Gh} gh */
export async function derive(goal, run, gh) {
  const { repo } = goal;
  const now = t(run.now ?? Date.now());
  const meta = await gh([`repos/${repo}`]);
  const base = goal.sprint ? `sprint/${goal.sprint}` : meta.default_branch;
  const agents = await gh([`repos/${repo}/contents/AGENTS.md?ref=${meta.default_branch}`]).then(
    (f) => Buffer.from(f?.content ?? "", "base64").toString("utf8"),
    () => "",
  );
  const protect = protectedPaths(agents);
  const goalSet = new Set(goal.issues);
  const issues = [];
  for (const n of [...goalSet].sort(byNum)) issues.push(await gh([`repos/${repo}/issues/${n}`]));
  const allPrs = (await paged(gh, `repos/${repo}/pulls?state=all&per_page=100`)).sort((a, b) => a.number - b.number);
  const reviewIds = run.reviewIds ? new Set(run.reviewIds) : null;

  let flight = null; // issue -> since
  if (run.take) flight = new Map(run.take.map((r) => [r.issue, r.since]));
  else {
    const refs = (await gh([`repos/${repo}/git/matching-refs/claims/`]).catch(() => [])) ?? [];
    if (refs.length) flight = new Map();
    for (const ref of refs) {
      const commit = await gh([`repos/${repo}/git/commits/${ref.object.sha}`]).catch(() => null);
      flight.set(Number(ref.ref.split("/").pop()), commit?.committer?.date ?? new Date(now).toISOString());
    }
  }

  const prsFor = new Map();
  for (const pr of allPrs.filter((p) => !goal.sprint || p.base?.ref === base)) {
    for (const n of prIssues(pr)) if (goalSet.has(n)) prsFor.set(n, [...(prsFor.get(n) ?? []), pr]);
  }
  const details = new Map();
  const detail = async (pr) => {
    if (details.has(pr.number)) return details.get(pr.number);
    const reviews = (await paged(gh, `repos/${repo}/issues/${pr.number}/comments?per_page=100`))
      .filter((c) => !reviewIds || reviewIds.has(c.id))
      .map(parseReview)
      .filter(Boolean)
      .sort((a, b) => t(a.at) - t(b.at) || a.id - b.id);
    const files = await paged(gh, `repos/${repo}/pulls/${pr.number}/files?per_page=100`);
    const checks = checksOf(await checkRuns(gh, repo, pr.head.sha));
    const newest = reviews.at(-1) ?? null;
    const exhibitOk = !/^ {0,3}##\s+Exhibit\s*$/m.test(pr.body ?? "") || checkExhibit(pr.body, { mode: "section" }).length === 0;
    const approves = newest?.sha === pr.head.sha && ["approve", "approve with nits"].includes(newest.verdict);
    const d = {
      pr, reviews, newest, checks, exhibitOk,
      merged: Boolean(pr.merged_at),
      ready: pr.state === "open" && !pr.merged_at && approves && checks === "passed" && exhibitOk,
      protectedFiles: files.flatMap((f) => [f.filename, f.previous_filename]).filter((f) => f && isProtected(f, protect)).sort(),
    };
    details.set(pr.number, d);
    return d;
  };
  const pick = (list) =>
    list.find((p) => p.state === "open") ??
    list.filter((p) => p.merged_at).sort((a, b) => t(a.merged_at) - t(b.merged_at)).at(-1) ??
    list.at(-1);

  const deps = new Map(issues.map((i) => [i.number, dependsOn(i.body).filter((d) => goalSet.has(d))]));
  const states = [];
  const criteria = [];
  let stalled = false;
  for (const issue of issues) {
    const list = prsFor.get(issue.number) ?? [];
    const all = [];
    for (const p of list) all.push(await detail(p));
    const d = list.length ? details.get(pick(list).number) : null;
    const open = d?.pr.state === "open";
    const state =
      issue.state === "closed" || d?.merged ? "done"
      : names(issue.labels).includes(PARKED_LABEL) ? "parked"
      : d?.ready ? "ready"
      : open && d.newest?.verdict === "request changes" ? "back-uphill"
      : open ? "built"
      : flight?.has(issue.number) ? "figuring-out"
      : "waiting";
    const rounds = all.flatMap((x) => x.reviews).filter((r) => r.verdict === "request changes").length;
    states.push({
      number: issue.number, title: issue.title ?? "", milestone: issue.milestone?.title ?? null, state, rounds,
      pr: d?.pr.number ?? null, ready: Boolean(d?.ready), checks: d?.checks ?? null, dependsOn: deps.get(issue.number), onPath: false,
    });

    const answered = !d && issue.state === "closed" && /\b(investigation|spike)\b/i.test([issue.title, ...names(issue.labels)].join(" "));
    criteriaOf(issue.body).forEach((text, i) => {
      const c = { issue: issue.number, ac: i + 1, text, status: answered ? "answered" : "not shown", sha: null, review: answered ? issue.html_url ?? null : null };
      const last = d?.reviews.filter((r) => r.answers.has(c.ac)).at(-1);
      if (last) {
        c.review = last.url;
        c.status = last.answers.get(c.ac);
        if (c.status === "met" && d.newest.sha === d.pr.head.sha) c.status = "met (kind not judged)";
        else if (c.status === "met") [c.status, c.sha] = ["met at sha", d.newest.sha];
      }
      criteria.push(c);
    });

    if (flight?.has(issue.number) && state !== "done") {
      const times = [t(flight.get(issue.number))];
      for (const x of all) {
        times.push(t(x.pr.created_at), ...(x.pr.merged_at ? [t(x.pr.merged_at)] : []), ...x.reviews.map((r) => t(r.at)));
        for (const c of await paged(gh, `repos/${repo}/pulls/${x.pr.number}/commits?per_page=100`)) {
          const first = Math.min(...(await checkRuns(gh, repo, c.sha)).map((r) => t(r.started_at ?? r.created_at)));
          if (Number.isFinite(first)) times.push(first);
        }
      }
      if (now - Math.max(...times.filter((x) => x <= now)) > STALL_MS) stalled = true;
    }
  }

  const path = remainingPath(states.filter((s) => s.state !== "done").map((s) => s.number), deps);
  for (const s of states) s.onPath = path.has(s.number);
  const health =
    states.some((s) => s.state === "parked" && s.onPath) || run.budgetSpent ? "off-track"
    : states.some((s) => s.rounds >= 2) || stalled ? "at-risk"
    : "on-track";

  const ready = states.filter((s) => s.state === "ready").map((s) => details.get(s.pr));
  const mustMerge = ready.filter((d) => !run.grant || (d.protectedFiles.length && !(goal.sprint && d.pr.base.ref === base)));
  const sprintPr = goal.sprint && allPrs.find((p) => p.state === "open" && p.head?.ref === base && p.base?.ref === meta.default_branch);
  const waiting = states.filter((s) => s.state === "parked").length + mustMerge.length + (sprintPr ? 1 : 0);

  let pinned = false;
  if (goal.progressIssue) {
    const [owner, name] = repo.split("/");
    const q = `query{repository(owner:"${owner}",name:"${name}"){pinnedIssues(first:3){nodes{issue{number}}}}}`;
    const res = await gh(["graphql", "-f", `query=${q}`]).catch(() => null);
    pinned = (res?.data?.repository?.pinnedIssues?.nodes ?? []).some((x) => x.issue?.number === goal.progressIssue);
  }

  const prs = [...details.values()]
    .sort((a, b) => a.pr.number - b.pr.number)
    .map(({ pr, checks, ready, merged, exhibitOk, newest, protectedFiles }) => ({
      number: pr.number, kind: "issue", url: pr.html_url, base: pr.base.ref, head: pr.head.sha,
      merged, checks, ready, exhibitOk, verdict: newest?.verdict ?? null, protectedFiles,
    }));
  if (sprintPr) prs.unshift({ number: sprintPr.number, kind: "sprint", url: sprintPr.html_url });
  const done = states.filter((s) => s.state === "done").length;
  const inFlight = flight === null ? "unknown" : "known";
  return { issues: states, criteria, prs, summary: { health, waiting, done, total: states.length, pinned, inFlight } };
}

const HEALTH = { "on-track": "🟢 On track", "at-risk": "🟡 At risk", "off-track": "🔴 Off track" };

/** The progress issue's first line. */
export function bottomLine(s, updatedAt) {
  const when = new Date(updatedAt).toISOString().slice(0, 16).replace("T", " ");
  const need = s.waiting === 1 ? "decision needs" : "decisions need";
  return `${HEALTH[s.health]} · ${s.waiting} ${need} you · ${s.done}/${s.total} done · updated ${when}` +
    (s.pinned ? "" : " · not pinned") + (s.inFlight === "unknown" ? " · in flight: unknown" : "");
}

const COLORS = ["#eeeeee,#999999", "#fff4cc,#c9a400", "#dbe9ff,#3b6fd1", "#ffe0cc,#d1661f", "#d6f5d6,#2e9e2e", "#b8e0b8,#1f6f1f", "#ffd6d6,#c22b2b"];
const cls = (state) => state.replace("-", "");
const label = (text) => text.replace(/["[\]<>{}|`#]/g, "").replace(/\s+/g, " ").trim().slice(0, 40);

/** Mermaid source, by dependency, coloured by state; collapses past 30 nodes. */
export function graph(issues, deps = new Map(issues.map((i) => [i.number, i.dependsOn ?? []]))) {
  const sorted = [...issues].sort((a, b) => a.number - b.number);
  const node = new Map(sorted.map((i) => [i.number, `i${i.number}`]));
  const groups = [];
  const collapse = (list, id, text, state) => {
    groups.push(`  ${id}["${text}"]:::${cls(state)}`);
    for (const i of list) node.set(i.number, id);
  };
  let shown = sorted;
  if (shown.length > MAX_NODES) {
    const done = shown.filter((i) => i.state === "done");
    if (done.length) collapse(done, "done", `${done.length} done`, "done");
    shown = shown.filter((i) => i.state !== "done");
  }
  if (shown.length + groups.length > MAX_NODES) {
    const off = Map.groupBy(shown.filter((i) => !i.onPath), (i) => i.milestone ?? "no milestone");
    for (const [m, list] of [...off].sort(([a], [b]) => a.localeCompare(b))) {
      collapse(list, `m_${m.replace(/[^A-Za-z0-9]/g, "_")}`, `${label(m)}: ${list.length} not on the path`, "waiting");
    }
    shown = shown.filter((i) => i.onPath);
  }
  const edges = new Set();
  for (const i of sorted) {
    for (const d of deps.get(i.number) ?? []) {
      if (node.has(d) && node.get(d) !== node.get(i.number)) edges.add(`  ${node.get(d)} --> ${node.get(i.number)}`);
    }
  }
  return [
    "graph LR",
    ...shown.map((i) => `  i${i.number}["#${i.number} ${label(i.title)}"]:::${cls(i.state)}`),
    ...groups,
    ...[...edges].sort(),
    ...STATES.map((s, k) => `  classDef ${cls(s)} fill:${COLORS[k].replace(",", ",stroke:")}`),
  ].join("\n");
}

/** A criterion in at most eight words, without the colon the exhibit uses as a separator. */
export const shortCriterion = (text) =>
  text.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`:*_]/g, "").split(/\s+/).filter(Boolean).slice(0, 8).join(" ");

/** One `Promised vs shown` line per criterion. */
export const promiseLines = (criteria) =>
  [...criteria]
    .sort((a, b) => a.issue - b.issue || a.ac - b.ac)
    .map((c) => {
      const status = c.status === "met at sha" ? `met at ${c.sha.slice(0, 7)}; later commits not reviewed` : c.status;
      return `- #${c.issue} AC${c.ac} ${shortCriterion(c.text)}: ${status}${c.review ? ` · [${c.status === "answered" ? "answer" : "review"}](${c.review})` : ""}`;
    });

/** The progress issue body; under 60,000 characters. */
export function body(derived, latestExhibitUrl, updatedAt = new Date()) {
  const link = latestExhibitUrl ? `Latest exhibit: [comment](${latestExhibitUrl})` : "No exhibit yet.";
  const build = (g, lines, cut) =>
    [bottomLine(derived.summary, updatedAt), "", g, "", ...(lines.length ? ["**Promised vs shown**", "", ...lines] : ["No acceptance criteria listed."]),
      ...(cut ? ["", `${cut} more criteria cut to fit.`] : []), "", link, ""].join("\n");
  let lines = promiseLines(derived.criteria);
  let text = build(["```mermaid", graph(derived.issues), "```"].join("\n"), lines, 0);
  const noGraph = `Graph too large for the page${latestExhibitUrl ? `: see the [latest exhibit](${latestExhibitUrl})` : ""}.`;
  for (let cut = 0; text.length > MAX_BODY; ) {
    text = build(noGraph, lines, cut);
    if (text.length <= MAX_BODY || !lines.length) break;
    const drop = Math.ceil(lines.length / 10);
    lines = lines.slice(0, -drop);
    cut += drop;
  }
  return text;
}

/** Reads `--run`; a missing field takes the no-run value. */
export function readRun(file, now) {
  const raw = file ? JSON.parse(readFileSync(file, "utf8")) : {};
  const list = (v) => (Array.isArray(v) ? v : null);
  return { grant: raw.grant === true, take: list(raw.take), reviewIds: list(raw.reviewIds), budgetSpent: raw.budgetSpent === true, now };
}

/** Command line; resolves to the exit code. */
export async function main(args, gh = realGh, out = process.stdout, err = process.stderr) {
  const str = { type: "string" };
  let o;
  try {
    const opts = { repo: str, goal: str, issues: str, sprint: str, "progress-issue": str, run: str, "exhibit-url": str, now: str };
    Object.assign(opts, { body: { type: "boolean" }, json: { type: "boolean" } });
    o = parseArgs({ args, options: opts }).values;
    o.issues = (o.issues ?? "").split(",").filter(Boolean).map((s) => Number(s.trim().replace(/^#/, "")));
    if (!o.repo || !o.goal || !o.issues.length || !o.issues.every(Number.isInteger)) throw new Error("--repo, --goal and --issues are required");
  } catch (e) {
    err.write(`${e.message}\nusage: progress.mjs --repo <o>/<r> --goal <slug> --issues 1,2,3 [--sprint <m>]` +
      " [--progress-issue <n>] [--run <file>] [--exhibit-url <url>] [--now <ISO>] [--body | --json]\n");
    return 2;
  }
  try {
    const now = o.now ? new Date(o.now) : new Date();
    const progressIssue = o["progress-issue"] ? Number(o["progress-issue"]) : null;
    const goal = { repo: o.repo, goal: o.goal, issues: o.issues, progressIssue, sprint: o.sprint ?? null };
    const derived = await derive(goal, readRun(o.run, now), gh);
    const json = () => `${JSON.stringify({ ...derived, bottomLine: bottomLine(derived.summary, now) }, null, 2)}\n`;
    out.write(o.json ? json() : body(derived, o["exhibit-url"] ?? null, now));
    return 0;
  } catch (e) {
    err.write(`progress: ${e.message}\n`);
    return 2;
  }
}

const isProgram = () => {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
};
if (isProgram()) process.exit(await main(process.argv.slice(2)));
