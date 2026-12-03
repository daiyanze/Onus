#!/usr/bin/env node
/**
 * Where a goal stands, derived from GitHub each time; nothing is stored.
 *
 *   node progress.mjs --repo <o>/<r> --goal <slug> --issues 31,32,33
 *     [--sprint <milestone>] [--progress-issue <n>] [--run <inputs.json>]
 *     [--exhibit-url <url>] [--body | --json]
 *
 * `--run` is the live run's inputs (record, section 3):
 *   {"grant": false, "take": [{"issue": 31, "since": "<ISO 8601>"}],
 *    "reviewIds": [123], "budgetSpent": false}
 * Omitted, or a field left out: grant false, take null, reviewIds null,
 * budgetSpent false: what a session `/exhibit` or a pickup with no `take`
 * rows knows. `--sprint S02` makes the goal a sprint goal: its PRs are those
 * into `sprint/S02`. `--body` (the default) prints the progress issue body;
 * `--json` prints what `derive` returns. Exits 2 when it cannot run (a bad
 * option, `gh` failing).
 *
 * This comment is the one place that says what is derived and how. Every
 * rule below has a test in progress.test.mjs, named after it. Record:
 * docs/plans/visible-progress.md, Design 3 and "The contract".
 *
 * Inputs read from GitHub with `gh api`: the repository (default branch),
 * `AGENTS.md` on the default branch (its "Protected paths"), each goal
 * issue, every PR, and for each PR that closes a goal issue its comments,
 * files, and the check runs of its head (with `take` rows, of each of its
 * commits). Nothing about the owner is read or counted: no reaction, no
 * reply, no time to decide.
 *
 * Rules.
 * - goal-prs: a PR belongs to an issue when its body says `Closes #n`
 *   (close, closes, closed, fix, fixes, fixed, resolve, resolves, resolved)
 *   or its branch holds `/<n>-` or starts with `<n>-`. In a sprint goal only
 *   PRs whose base is `sprint/<milestone>` count, and one merged there counts
 *   as merged. When an issue has several, the open one is used, else the
 *   last merged, else the newest.
 * - review: a comment whose body begins with `_Review by an independent
 *   agent (<model>), at <40-hex SHA>._`. A reply that quotes one (`> _Review
 *   by`) is not one. In a live run (`reviewIds` given) only comments whose ID
 *   is in that list count. Its verdict is the `**Verdict:**` line's first
 *   word group: approve, approve with nits, request changes.
 * - checks: a head's checks pass when it has at least one check run and
 *   every one is completed with success, neutral or skipped. One still
 *   running is `pending`; any other conclusion is `failed`. No check run is
 *   `none` (not passed: a head with no checks yet is not ready).
 * - exhibit-section: a PR body that has a `## Exhibit` heading must pass
 *   `check-exhibit.mjs --section`; a body without one is a change a user
 *   cannot see, and passes.
 * - ready: an open PR whose newest review approves (approve or approve with
 *   nits) and names the PR's head, whose head's checks pass, and whose
 *   exhibit section passes.
 * - state, the first that applies: `done` when the issue is closed or its
 *   PR is merged; `parked` when it has the owner-and-agent label
 *   (`owner:human+agent`); `ready`; `back-uphill` when its open PR's newest
 *   review requests changes; `built` when it has an open PR; `figuring-out`
 *   when it is in flight (a `take` row or a claim ref) with no PR;
 *   `waiting` otherwise. `rounds` counts the reviews that requested
 *   changes, on any of its PRs.
 * - in-flight: the issues in `take` rows that are not done. With `take`
 *   null, the refs under `refs/claims/<n>` (since: the ref's commit date);
 *   with neither, in flight is `unknown` and no stall is detected.
 * - finished-unit: a PR opened, a review, a merge, or the first check run
 *   created on a commit of the PR (a pushed fix), by GitHub's timestamps.
 * - remaining-path: among issues not done, the issues on a longest chain of
 *   "Depends on" edges between goal issues (every chain of that length).
 *   With no edges, every issue not done is on it.
 * - health: `off-track` when an issue on the remaining path is parked, or
 *   the run's budget is spent; `at-risk` when an issue has `rounds` of 2 or
 *   more, or an in-flight issue has had no finished unit for 6 hours (since
 *   its `take` row, or its last unit if later); `on-track` otherwise. (A
 *   demo failing twice joins at-risk in M2, when demo jobs exist.)
 * - waiting (decisions need you): parked issues, plus ready PRs the owner
 *   must merge: every one without a grant; with one, those touching a
 *   protected path, except PRs into `sprint/<milestone>` of a sprint goal,
 *   which the grant covers (AGENTS.md, "Sprint branches"). In a sprint goal
 *   an open PR from `sprint/<milestone>` into the default branch is one
 *   more.
 * - protected: a file is protected when a path listed in backticks under
 *   AGENTS.md's `## Protected paths` equals it, or is a folder (ends in `/`)
 *   that holds it; `.github/` always is. A PR's old file names count.
 * - criteria: an issue's criteria are the items of its `## Acceptance
 *   criteria` (or `## Acceptance`) list, `AC<k>` being the position. For
 *   each, the latest answer across the PR's reviews (`- AC<k> ...: met | not
 *   met | cannot tell`): `met` shows `met (kind not judged)` when the newest
 *   review names the PR's head (the head at merge, for a merged PR), else
 *   `met at sha` with that review's SHA; `not met` and `cannot tell` show as
 *   they are; no answer is `not shown`. A closed Investigation or Spike
 *   (title or label says so) with no PR shows `answered`.
 * - bottom-line: `<🟢 On track|🟡 At risk|🔴 Off track> · <n> decision(s)
 *   need(s) you · <done>/<total> done · updated <YYYY-MM-DD HH:MM UTC>`, then
 *   ` · not pinned` when the progress issue is not pinned (or there is none),
 *   then ` · in flight: unknown`.
 * - graph: Mermaid `graph LR`, one node per issue coloured by state, an edge
 *   from each dependency. Past 30 nodes the done issues become one node; if
 *   still past 30, issues not on the remaining path become one node per
 *   milestone.
 * - body: the bottom line, the graph in a `mermaid` fence, `Promised vs
 *   shown` (criterion cut to eight words), and the latest exhibit's link.
 *   Past 60,000 characters the graph is replaced by that link; if still
 *   past, the promise lines are cut and the count of those cut is said.
 * - same-inputs: with the same GitHub answers and `now`, the body is the
 *   same; every list is sorted.
 *
 * It does not see: commit statuses (only check runs); `docket` step 5.3's
 * git checks on commits after a review; whether a review's evidence is true.
 */
import { readFileSync, realpathSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { checkExhibit } from "./check-exhibit.mjs";

/** @typedef {'waiting'|'figuring-out'|'built'|'back-uphill'|'ready'|'done'|'parked'} State */
/** @typedef {'on-track'|'at-risk'|'off-track'} Health */
/** @typedef {{repo: string, goal: string, issues: number[], progressIssue: number | null, sprint?: string | null}} Goal */
/** @typedef {{issue: number, since: string}} TakeRow */
/** @typedef {{grant: boolean, take: TakeRow[] | null, reviewIds: number[] | null, now: Date, budgetSpent?: boolean}} RunInputs */
/** @typedef {{number: number, title: string, milestone: string | null, state: State, rounds: number, pr: number | null, ready: boolean, checks: string | null, dependsOn: number[], onPath: boolean}} IssueState */
/**
 * @typedef {{issue: number, ac: number, text: string,
 *   status: 'met (kind not judged)' | 'met at sha' | 'not met' | 'cannot tell' | 'answered' | 'not shown',
 *   sha: string | null, review: string | null}} Criterion
 */
/** @typedef {{health: Health, waiting: number, done: number, total: number, pinned: boolean, inFlight: 'known' | 'unknown'}} Summary */
/** @typedef {(args: string[]) => Promise<any>} Gh */

export const PARKED_LABEL = "owner:human+agent";
export const STALL_HOURS = 6;
export const MAX_NODES = 30;
export const MAX_BODY = 60000;

const REVIEW_HEAD = /^_Review by an independent agent \([^)\n]*\), at ([0-9a-f]{40})\._/;
const VERDICT = /^\*\*Verdict:\*\*\s*(approve with nits|approve|request changes)\b/im;
const AC_LINE = /^\s*[-*]\s+AC(\d+)\s+(.*?):\s+(not met|cannot tell|met)(?=\s+-\s|\s*[.;]?\s*$|\s+—)/;
const CLOSES = /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+#(\d+)\b/gi;
const STATE_ORDER = ["waiting", "figuring-out", "built", "back-uphill", "ready", "done", "parked"];

const byNumber = (a, b) => a - b;
const iso = (d) => new Date(d).getTime();

/** The `## <name>` section of a markdown body, up to the next `## ` heading. */
function section(body, names) {
  const lines = (body ?? "").replace(/\r\n?/g, "\n").split("\n");
  const start = lines.findIndex((l) => names.some((n) => new RegExp(`^##\\s+${n}\\s*$`, "i").test(l.trim())));
  if (start === -1) return null;
  let end = start + 1;
  while (end < lines.length && !/^##?\s/.test(lines[end])) end++;
  return lines.slice(start + 1, end);
}

/** "Depends on": every `#n`, and `#a to #b` as the range. */
export function dependsOn(body) {
  const lines = section(body, ["Depends on"]);
  if (!lines) return [];
  const text = lines.join("\n");
  const found = new Set();
  for (const m of text.matchAll(/#(\d+)\s+to\s+#(\d+)/g)) {
    for (let n = Number(m[1]); n <= Number(m[2]); n++) found.add(n);
  }
  for (const m of text.matchAll(/#(\d+)/g)) found.add(Number(m[1]));
  return [...found].sort(byNumber);
}

/** Acceptance criteria: the top-level list items, in order. */
export function criteriaOf(body) {
  const lines = section(body, ["Acceptance criteria", "Acceptance"]);
  if (!lines) return [];
  const items = [];
  for (const line of lines) {
    const m = line.match(/^[-*]\s+(?:\[[ xX]\]\s+)?(.*)$/);
    if (m) items.push(m[1].trim());
    else if (items.length && /^\s+\S/.test(line)) items[items.length - 1] += ` ${line.trim()}`;
  }
  return items;
}

/** A review comment, or null. */
export function parseReview(comment) {
  const head = (comment.body ?? "").match(REVIEW_HEAD);
  if (!head) return null;
  const verdict = (comment.body.match(VERDICT)?.[1] ?? "").toLowerCase() || null;
  const answers = new Map();
  for (const line of comment.body.split(/\r?\n/)) {
    const m = line.match(AC_LINE);
    if (m) answers.set(Number(m[1]), m[3]);
  }
  return { id: comment.id, url: comment.html_url, at: comment.created_at, sha: head[1], verdict, answers };
}

/** The issue numbers a PR closes or names in its branch. */
export function prIssues(pr) {
  const found = new Set();
  for (const m of (pr.body ?? "").matchAll(CLOSES)) found.add(Number(m[1]));
  const ref = pr.head?.ref ?? "";
  for (const m of ref.matchAll(/(?:^|\/)(\d+)-/g)) found.add(Number(m[1]));
  return found;
}

/** AGENTS.md's protected paths, `.github/` always among them. */
export function protectedPaths(agents) {
  const lines = section(agents, ["Protected paths"]) ?? [];
  const paths = new Set([".github/"]);
  for (const m of lines.join("\n").matchAll(/`([^`\s]+)`/g)) paths.add(m[1]);
  return [...paths].sort();
}

export const isProtected = (file, paths) => paths.some((p) => (p.endsWith("/") ? file.startsWith(p) : file === p));

/** none | pending | failed | passed */
export function checksOf(runs) {
  if (!runs || runs.length === 0) return "none";
  if (runs.some((r) => r.status !== "completed")) return "pending";
  if (runs.every((r) => ["success", "neutral", "skipped"].includes(r.conclusion))) return "passed";
  return "failed";
}

const isInvestigation = (issue) =>
  /\b(investigation|spike)\b/i.test(issue.title ?? "") ||
  (issue.labels ?? []).some((l) => /\b(investigation|spike)\b/i.test(typeof l === "string" ? l : l.name));

/** Issues not done on a longest chain of dependency edges among them. */
export function remainingPath(open, deps) {
  const set = new Set(open);
  const preds = new Map(open.map((n) => [n, (deps.get(n) ?? []).filter((d) => set.has(d) && d !== n)]));
  const succs = new Map(open.map((n) => [n, []]));
  for (const [n, ps] of preds) for (const p of ps) succs.get(p).push(n);
  const longest = (n, next, memo, seen = new Set()) => {
    if (memo.has(n)) return memo.get(n);
    if (seen.has(n)) return 0; // a cycle: stop here
    seen.add(n);
    const v = 1 + Math.max(0, ...next.get(n).map((m) => longest(m, next, memo, seen)));
    seen.delete(n);
    memo.set(n, v);
    return v;
  };
  const to = new Map();
  const from = new Map();
  for (const n of open) {
    longest(n, preds, to);
    longest(n, succs, from);
  }
  const max = Math.max(0, ...open.map((n) => to.get(n) + from.get(n) - 1));
  return new Set(open.filter((n) => to.get(n) + from.get(n) - 1 === max));
}

/** Runs `gh api <args>` and parses the JSON it prints. */
export function realGh(args) {
  const run = spawnSync("gh", ["api", ...args], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (run.status !== 0) return Promise.reject(new Error(`gh api ${args.join(" ")}: ${run.stderr.trim()}`));
  return Promise.resolve(run.stdout.trim() ? JSON.parse(run.stdout) : null);
}

const paged = async (gh, path) => (await gh(["--paginate", "--slurp", path])).flat();

/**
 * @param {Goal} goal @param {RunInputs} run @param {Gh} gh
 * @returns {Promise<{issues: IssueState[], criteria: Criterion[], summary: Summary, prs: object[]}>}
 */
export async function derive(goal, run, gh) {
  const repo = goal.repo;
  const now = new Date(run.now ?? Date.now()).getTime();
  const meta = await gh([`repos/${repo}`]);
  const base = goal.sprint ? `sprint/${goal.sprint}` : meta.default_branch;
  const agents = await gh([`repos/${repo}/contents/AGENTS.md?ref=${meta.default_branch}`]).then(
    (f) => Buffer.from(f.content ?? "", "base64").toString("utf8"),
    () => "",
  );
  const protect = protectedPaths(agents);
  const issues = [];
  for (const n of [...goal.issues].sort(byNumber)) issues.push(await gh([`repos/${repo}/issues/${n}`]));
  const allPrs = (await paged(gh, `repos/${repo}/pulls?state=all&per_page=100`)).sort((a, b) => a.number - b.number);
  const goalSet = new Set(goal.issues);
  const reviewIds = run.reviewIds ? new Set(run.reviewIds) : null;

  // Live in-flight list: take rows, else claim refs, else unknown.
  let inFlight = null;
  if (run.take) inFlight = run.take.map((t) => ({ issue: t.issue, since: t.since }));
  else {
    const refs = await gh([`repos/${repo}/git/matching-refs/claims/`]).catch(() => []);
    if (refs && refs.length) {
      inFlight = [];
      for (const ref of refs) {
        const n = Number(ref.ref.split("/").pop());
        const commit = await gh([`repos/${repo}/git/commits/${ref.object.sha}`]).catch(() => null);
        inFlight.push({ issue: n, since: commit?.committer?.date ?? new Date(now).toISOString() });
      }
    }
  }

  // PRs per issue, with what is needed to judge them.
  const prsFor = new Map();
  for (const pr of allPrs) {
    if (goal.sprint && pr.base?.ref !== base) continue;
    for (const n of prIssues(pr)) if (goalSet.has(n)) prsFor.set(n, [...(prsFor.get(n) ?? []), pr]);
  }
  const details = new Map();
  const detail = async (pr) => {
    if (details.has(pr.number)) return details.get(pr.number);
    const comments = await paged(gh, `repos/${repo}/issues/${pr.number}/comments?per_page=100`);
    const reviews = comments
      .filter((c) => !reviewIds || reviewIds.has(c.id))
      .map(parseReview)
      .filter(Boolean)
      .sort((a, b) => iso(a.at) - iso(b.at) || a.id - b.id);
    const files = await paged(gh, `repos/${repo}/pulls/${pr.number}/files?per_page=100`);
    const names = files.flatMap((f) => [f.filename, f.previous_filename].filter(Boolean));
    const runs = (await gh([`repos/${repo}/commits/${pr.head.sha}/check-runs?per_page=100`]))?.check_runs ?? [];
    const checks = checksOf(runs);
    const newest = reviews.at(-1) ?? null;
    const exhibitOk =
      !/^##\s+Exhibit\s*$/m.test(pr.body ?? "") || checkExhibit(pr.body ?? "", { mode: "section" }).length === 0;
    const merged = Boolean(pr.merged_at);
    const ready =
      pr.state === "open" &&
      !merged &&
      newest !== null &&
      newest.sha === pr.head.sha &&
      (newest.verdict === "approve" || newest.verdict === "approve with nits") &&
      checks === "passed" &&
      exhibitOk;
    const d = { pr, reviews, newest, checks, ready, merged, exhibitOk, protectedFiles: names.filter((f) => isProtected(f, protect)).sort() };
    details.set(pr.number, d);
    return d;
  };
  const pick = (list) =>
    list.find((p) => p.state === "open") ??
    [...list].filter((p) => p.merged_at).sort((a, b) => iso(a.merged_at) - iso(b.merged_at)).at(-1) ??
    [...list].sort((a, b) => a.number - b.number).at(-1);

  const deps = new Map(issues.map((i) => [i.number, dependsOn(i.body).filter((d) => goalSet.has(d))]));
  const states = [];
  const criteria = [];
  const flightSet = new Map((inFlight ?? []).map((t) => [t.issue, t.since]));
  const units = new Map();

  for (const issue of issues) {
    const list = prsFor.get(issue.number) ?? [];
    const chosen = list.length ? pick(list) : null;
    const d = chosen ? await detail(chosen) : null;
    const all = await Promise.all(list.map(detail));
    const rounds = all.flatMap((x) => x.reviews).filter((r) => r.verdict === "request changes").length;
    const labels = (issue.labels ?? []).map((l) => (typeof l === "string" ? l : l.name));
    let state;
    if (issue.state === "closed" || d?.merged) state = "done";
    else if (labels.includes(PARKED_LABEL)) state = "parked";
    else if (d?.ready) state = "ready";
    else if (d && d.pr.state === "open" && d.newest?.verdict === "request changes") state = "back-uphill";
    else if (d && d.pr.state === "open") state = "built";
    else if (flightSet.has(issue.number)) state = "figuring-out";
    else state = "waiting";
    states.push({
      number: issue.number,
      title: issue.title ?? "",
      milestone: issue.milestone?.title ?? null,
      state,
      rounds,
      pr: chosen ? chosen.number : null,
      ready: Boolean(d?.ready),
      checks: d ? d.checks : null,
      dependsOn: deps.get(issue.number),
      onPath: false,
    });

    const acs = criteriaOf(issue.body);
    acs.forEach((text, i) => {
      const ac = i + 1;
      let status = "not shown";
      let sha = null;
      let review = null;
      if (!d && issue.state === "closed" && isInvestigation(issue)) status = "answered";
      else if (d) {
        const answered = d.reviews.filter((r) => r.answers.has(ac)).at(-1);
        if (answered) {
          const answer = answered.answers.get(ac);
          review = answered.url;
          if (answer === "met") {
            if (d.newest.sha === d.pr.head.sha) status = "met (kind not judged)";
            else {
              status = "met at sha";
              sha = d.newest.sha;
            }
          } else status = answer;
        }
      }
      criteria.push({ issue: issue.number, ac, text, status, sha, review });
    });

    // Finished units, only where a stall can be judged.
    if (flightSet.has(issue.number) && state !== "done") {
      const times = [iso(flightSet.get(issue.number))];
      for (const x of all) {
        times.push(iso(x.pr.created_at));
        if (x.pr.merged_at) times.push(iso(x.pr.merged_at));
        for (const r of x.reviews) times.push(iso(r.at));
        const commits = await paged(gh, `repos/${repo}/pulls/${x.pr.number}/commits?per_page=100`);
        for (const c of commits) {
          const runs = (await gh([`repos/${repo}/commits/${c.sha}/check-runs?per_page=100`]))?.check_runs ?? [];
          const first = runs.map((r) => iso(r.started_at ?? r.created_at)).filter(Number.isFinite).sort(byNumber)[0];
          if (first !== undefined) times.push(first);
        }
      }
      units.set(issue.number, Math.max(...times.filter((t) => t <= now)));
    }
  }

  const open = states.filter((s) => s.state !== "done").map((s) => s.number);
  const path = remainingPath(open, deps);
  for (const s of states) s.onPath = path.has(s.number);

  const stalled = [...units].some(([, t]) => now - t > STALL_HOURS * 3600 * 1000);
  let health = "on-track";
  if (states.some((s) => s.state === "parked" && s.onPath) || run.budgetSpent) health = "off-track";
  else if (states.some((s) => s.rounds >= 2) || stalled) health = "at-risk";

  let waiting = states.filter((s) => s.state === "parked").length;
  for (const s of states.filter((x) => x.state === "ready")) {
    const d = details.get(s.pr);
    const coveredBySprint = Boolean(goal.sprint) && d.pr.base.ref === base;
    if (!run.grant || (d.protectedFiles.length > 0 && !coveredBySprint)) waiting++;
  }
  const prs = [];
  if (goal.sprint) {
    const sprintPr = allPrs.find((p) => p.state === "open" && p.head?.ref === base && p.base?.ref === meta.default_branch);
    if (sprintPr) {
      waiting++;
      prs.push({ number: sprintPr.number, kind: "sprint", url: sprintPr.html_url });
    }
  }

  let pinned = false;
  if (goal.progressIssue) {
    const [owner, name] = repo.split("/");
    const q = `query{repository(owner:"${owner}",name:"${name}"){pinnedIssues(first:3){nodes{issue{number}}}}}`;
    const res = await gh(["graphql", "-f", `query=${q}`]).catch(() => null);
    pinned = (res?.data?.repository?.pinnedIssues?.nodes ?? []).some((x) => x.issue?.number === goal.progressIssue);
  }

  for (const d of [...details.values()].sort((a, b) => a.pr.number - b.pr.number)) {
    prs.push({
      number: d.pr.number,
      kind: "issue",
      url: d.pr.html_url,
      base: d.pr.base.ref,
      head: d.pr.head.sha,
      merged: d.merged,
      checks: d.checks,
      ready: d.ready,
      exhibitOk: d.exhibitOk,
      verdict: d.newest?.verdict ?? null,
      protectedFiles: d.protectedFiles,
    });
  }

  const summary = {
    health,
    waiting,
    done: states.filter((s) => s.state === "done").length,
    total: states.length,
    pinned,
    inFlight: inFlight === null ? "unknown" : "known",
  };
  return { issues: states, criteria, summary, prs };
}

const HEALTH = { "on-track": "🟢 On track", "at-risk": "🟡 At risk", "off-track": "🔴 Off track" };

/** The progress issue's first line. */
export function bottomLine(summary, updatedAt) {
  const ts = new Date(updatedAt).toISOString().slice(0, 16).replace("T", " ");
  const n = summary.waiting;
  let line = `${HEALTH[summary.health]} · ${n} ${n === 1 ? "decision needs" : "decisions need"} you · ${summary.done}/${summary.total} done · updated ${ts}`;
  if (!summary.pinned) line += " · not pinned";
  if (summary.inFlight === "unknown") line += " · in flight: unknown";
  return line;
}

const COLORS = {
  waiting: "fill:#eeeeee,stroke:#999999",
  "figuring-out": "fill:#fff4cc,stroke:#c9a400",
  built: "fill:#dbe9ff,stroke:#3b6fd1",
  "back-uphill": "fill:#ffe0cc,stroke:#d1661f",
  ready: "fill:#d6f5d6,stroke:#2e9e2e",
  done: "fill:#b8e0b8,stroke:#1f6f1f",
  parked: "fill:#ffd6d6,stroke:#c22b2b",
};
const label = (text) => text.replace(/["\[\]<>{}|`#]/g, "").replace(/\s+/g, " ").trim().slice(0, 40);

/** Mermaid source, by dependency, coloured by state; collapses past 30 nodes. */
export function graph(issues, dependsOnMap) {
  const deps = dependsOnMap ?? new Map(issues.map((i) => [i.number, i.dependsOn ?? []]));
  const nodeOf = new Map(issues.map((i) => [i.number, `i${i.number}`]));
  const groups = new Map(); // node id -> {label, state}
  let shown = issues.slice().sort((a, b) => a.number - b.number);
  if (shown.length > MAX_NODES) {
    const done = shown.filter((i) => i.state === "done");
    if (done.length) {
      groups.set("done", { label: `${done.length} done`, state: "done" });
      for (const i of done) nodeOf.set(i.number, "done");
      shown = shown.filter((i) => i.state !== "done");
    }
    if (shown.length + groups.size > MAX_NODES) {
      const off = shown.filter((i) => !i.onPath);
      const byMilestone = new Map();
      for (const i of off) byMilestone.set(i.milestone ?? "no milestone", [...(byMilestone.get(i.milestone ?? "no milestone") ?? []), i]);
      for (const [m, list] of [...byMilestone].sort(([a], [b]) => a.localeCompare(b))) {
        const id = `m_${m.replace(/[^A-Za-z0-9]/g, "_")}`;
        groups.set(id, { label: `${label(m)}: ${list.length} not on the path`, state: "waiting" });
        for (const i of list) nodeOf.set(i.number, id);
      }
      shown = shown.filter((i) => i.onPath);
    }
  }
  const lines = ["graph LR"];
  for (const i of shown) lines.push(`  i${i.number}["#${i.number} ${label(i.title)}"]:::${i.state.replace("-", "")}`);
  for (const [id, g] of groups) lines.push(`  ${id}["${g.label}"]:::${g.state.replace("-", "")}`);
  const edges = new Set();
  for (const i of issues.slice().sort((a, b) => a.number - b.number)) {
    for (const d of (deps.get(i.number) ?? []).slice().sort(byNumber)) {
      if (!nodeOf.has(d)) continue;
      const a = nodeOf.get(d);
      const b = nodeOf.get(i.number);
      if (a !== b) edges.add(`  ${a} --> ${b}`);
    }
  }
  lines.push(...[...edges].sort());
  for (const s of STATE_ORDER) lines.push(`  classDef ${s.replace("-", "")} ${COLORS[s]}`);
  return lines.join("\n");
}

/** A criterion in at most eight words, without the colon the exhibit uses as a separator. */
export const shortCriterion = (text) =>
  text.replace(/[`:*_]/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").split(/\s+/).filter(Boolean).slice(0, 8).join(" ");

/** One `Promised vs shown` line per criterion. */
export function promiseLines(criteria) {
  return criteria
    .slice()
    .sort((a, b) => a.issue - b.issue || a.ac - b.ac)
    .map((c) => {
      const status = c.status === "met at sha" ? `met at ${c.sha.slice(0, 7)}; later commits not reviewed` : c.status;
      return `- #${c.issue} AC${c.ac} ${shortCriterion(c.text)}: ${status}${c.review ? ` · [review](${c.review})` : ""}`;
    });
}

/** The progress issue body; under 60,000 characters. */
export function body(derived, latestExhibitUrl, updatedAt = new Date()) {
  const top = bottomLine(derived.summary, updatedAt);
  const link = latestExhibitUrl ? `Latest exhibit: [comment](${latestExhibitUrl})` : "No exhibit yet.";
  const fence = ["```mermaid", graph(derived.issues), "```"].join("\n");
  let promises = promiseLines(derived.criteria);
  const build = (g, p, cut) =>
    [top, "", g, "", "**Promised vs shown**", "", ...(p.length ? p : ["- none listed"]), ...(cut ? ["", `${cut} more criteria cut to fit.`] : []), "", link, ""].join("\n");
  let text = build(fence, promises, 0);
  if (text.length <= MAX_BODY) return text;
  const noGraph = latestExhibitUrl ? `Graph too large for the page: see the [latest exhibit](${latestExhibitUrl}).` : "Graph too large for the page.";
  text = build(noGraph, promises, 0);
  let cut = 0;
  while (text.length > MAX_BODY && promises.length) {
    const drop = Math.max(1, Math.ceil(promises.length / 10));
    promises = promises.slice(0, promises.length - drop);
    cut += drop;
    text = build(noGraph, promises, cut);
  }
  return text;
}

function parseArgs(args) {
  const o = { format: "body" };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    const val = () => {
      if (i + 1 >= args.length) throw new Error(`${a} needs a value`);
      return args[++i];
    };
    if (a === "--repo") o.repo = val();
    else if (a === "--goal") o.goal = val();
    else if (a === "--issues") o.issues = val().split(",").map((s) => Number(s.trim().replace(/^#/, "")));
    else if (a === "--sprint") o.sprint = val();
    else if (a === "--progress-issue") o.progressIssue = Number(val());
    else if (a === "--run") o.run = val();
    else if (a === "--exhibit-url") o.exhibitUrl = val();
    else if (a === "--now") o.now = val();
    else if (a === "--body") o.format = "body";
    else if (a === "--json") o.format = "json";
    else throw new Error(`unknown option ${a}`);
  }
  if (!o.repo || !o.goal || !o.issues?.length || o.issues.some((n) => !Number.isInteger(n))) {
    throw new Error("usage: progress.mjs --repo <o>/<r> --goal <slug> --issues 1,2,3 [--sprint <m>] [--progress-issue <n>] [--run <file>] [--exhibit-url <url>] [--body | --json]");
  }
  return o;
}

/** Reads `--run`; a missing field takes the no-run value. */
export function readRun(file, now) {
  const raw = file ? JSON.parse(readFileSync(file, "utf8")) : {};
  return {
    grant: raw.grant === true,
    take: Array.isArray(raw.take) ? raw.take : null,
    reviewIds: Array.isArray(raw.reviewIds) ? raw.reviewIds : null,
    budgetSpent: raw.budgetSpent === true,
    now,
  };
}

/** Command line; resolves to the exit code. */
export async function main(args, gh = realGh, out = process.stdout, err = process.stderr) {
  let o;
  try {
    o = parseArgs(args);
  } catch (e) {
    err.write(`${e.message}\n`);
    return 2;
  }
  try {
    const now = o.now ? new Date(o.now) : new Date();
    const run = readRun(o.run, now);
    const goal = { repo: o.repo, goal: o.goal, issues: o.issues, progressIssue: o.progressIssue ?? null, sprint: o.sprint ?? null };
    const derived = await derive(goal, run, gh);
    if (o.format === "json") out.write(`${JSON.stringify({ ...derived, bottomLine: bottomLine(derived.summary, now) }, null, 2)}\n`);
    else out.write(body(derived, o.exhibitUrl ?? null, now));
    return 0;
  } catch (e) {
    err.write(`progress: ${e.message}\n`);
    return 2;
  }
}

function isProgram() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isProgram()) process.exit(await main(process.argv.slice(2)));
