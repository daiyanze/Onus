// Run with `node --test` or `bun test`.
// One test per rule in progress.mjs's header comment, named after it, so the
// comment claims nothing a test does not show. The GitHub answers are shaped
// like `gh api` output; fixtures/progress-recorded.json was recorded from a
// real repository (see the test that reads it).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test as nodeTest } from "node:test";
import { fileURLToPath } from "node:url";
import { body, bottomLine, criteriaOf, dependsOn, derive, graph, main, MAX_BODY, promiseLines, protectedPaths } from "./progress.mjs";

const hasParser = await import("markdown-it").then(() => true, () => false);
const test = hasParser ? nodeTest : (name, fn) => nodeTest.skip(name, fn);

const REPO = "o/r";
const NOW = new Date("2026-12-03T12:00:00Z");
const H = (h) => new Date(NOW.getTime() - h * 3600 * 1000).toISOString();
const sha = (c) => c.repeat(40);
const AGENTS = "# AGENTS\n\n## Protected paths\n\n`bench/`, `AGENTS.md`, `skills/charter/templates/scripts/`.\n\n## Other\n";

/** A world of GitHub objects and a fake `gh` that answers `gh api` paths from it. */
function world({ issues = [], prs = [], comments = {}, files = {}, runs = {}, commits = {}, pinned = [], refs = [], defaultBranch = "main" } = {}) {
  const calls = [];
  const gh = async (args) => {
    calls.push(args.join(" "));
    const path = args.filter((a) => !a.startsWith("--"))[0];
    if (path === "graphql") return { data: { repository: { pinnedIssues: { nodes: pinned.map((n) => ({ issue: { number: n } })) } } } };
    let m;
    if (path === `repos/${REPO}`) return { default_branch: defaultBranch, private: true };
    if (path.startsWith(`repos/${REPO}/contents/AGENTS.md`)) return { content: Buffer.from(AGENTS).toString("base64") };
    if ((m = path.match(/issues\/(\d+)$/))) return issues.find((i) => i.number === Number(m[1]));
    if (path.startsWith(`repos/${REPO}/pulls?`)) return [prs];
    if ((m = path.match(/issues\/(\d+)\/comments/))) return [comments[m[1]] ?? []];
    if ((m = path.match(/pulls\/(\d+)\/files/))) return [(files[m[1]] ?? ["src/a.js"]).map((f) => (typeof f === "string" ? { filename: f } : f))];
    if ((m = path.match(/pulls\/(\d+)\/commits/))) return [(commits[m[1]] ?? []).map((s) => ({ sha: s }))];
    if ((m = path.match(/commits\/([0-9a-f]+)\/check-runs/))) return { check_runs: runs[m[1]] ?? [] };
    if (path.includes("matching-refs/claims")) return refs.map((r) => ({ ref: `refs/claims/${r.issue}`, object: { sha: sha("c") } }));
    if (path.includes("git/commits/")) return { committer: { date: refs[0]?.since } };
    throw new Error(`no fixture for ${path}`);
  };
  gh.calls = calls;
  return gh;
}

const issue = (number, extra = {}) => ({
  number,
  title: `Issue ${number}`,
  state: "open",
  labels: [],
  milestone: { title: "S02" },
  body: `## Acceptance criteria\n\n- first criterion for ${number}\n- second criterion\n\n## Depends on\n\nNone.\n`,
  ...extra,
});
const pr = (number, closes, extra = {}) => ({
  number,
  state: "open",
  merged_at: null,
  created_at: H(10),
  html_url: `https://github.com/${REPO}/pull/${number}`,
  body: `Closes #${closes}`,
  head: { sha: sha("a"), ref: `feat/${closes}-x` },
  base: { ref: "main" },
  ...extra,
});
const review = (id, at, head, verdict, acs = "- AC1 first criterion: met - test\n- AC2 second criterion: met - test") => ({
  id,
  created_at: at,
  html_url: `https://github.com/${REPO}/pull/1#issuecomment-${id}`,
  body: `_Review by an independent agent (model), at ${head}._\n\n**Verdict:** ${verdict} - 0 blocking, 0 notes\n\n**Acceptance criteria**\n${acs}\n`,
});
const green = [{ status: "completed", conclusion: "success", started_at: H(9) }];
const NO_RUN = { grant: false, take: null, reviewIds: null, now: NOW };
const RUN = (extra = {}) => ({ grant: false, take: [], reviewIds: null, now: NOW, ...extra });
const goal = (issues, extra = {}) => ({ repo: REPO, goal: "g", issues, progressIssue: null, ...extra });
const stateOf = (d, n) => d.issues.find((i) => i.number === n).state;

test("state: every state", async () => {
  const gh = world({
    issues: [
      issue(1),
      issue(2),
      issue(3),
      issue(4),
      issue(5),
      issue(6, { state: "closed" }),
      issue(7, { labels: [{ name: "owner:human+agent" }] }),
    ],
    prs: [
      pr(11, 3, { head: { sha: sha("b"), ref: "feat/3-x" } }),
      pr(12, 4, { head: { sha: sha("c"), ref: "feat/4-x" } }),
      pr(13, 5, { head: { sha: sha("d"), ref: "feat/5-x" } }),
    ],
    comments: { 12: [review(1, H(5), sha("c"), "request changes")], 13: [review(2, H(4), sha("d"), "approve")] },
    runs: { [sha("b")]: green, [sha("c")]: green, [sha("d")]: green },
  });
  const d = await derive(goal([1, 2, 3, 4, 5, 6, 7]), RUN({ take: [{ issue: 2, since: H(1) }] }), gh);
  assert.deepEqual(
    d.issues.map((i) => [i.number, i.state]),
    [[1, "waiting"], [2, "figuring-out"], [3, "built"], [4, "back-uphill"], [5, "ready"], [6, "done"], [7, "parked"]],
  );
  assert.equal(d.issues.find((i) => i.number === 4).rounds, 1);
});

test("state: merged PR is done although the issue is open", async () => {
  const gh = world({ issues: [issue(1)], prs: [pr(11, 1, { state: "closed", merged_at: H(1) })], runs: { [sha("a")]: green } });
  assert.equal(stateOf(await derive(goal([1]), NO_RUN, gh), 1), "done");
});

test("checks: a pending or missing check is not ready; pending is shown as pending", async () => {
  for (const [runs, want] of [
    [[{ status: "in_progress", conclusion: null }], "pending"],
    [[], "none"],
    [[{ status: "completed", conclusion: "failure" }], "failed"],
    [[{ status: "completed", conclusion: "skipped" }, ...green], "passed"],
  ]) {
    const gh = world({ issues: [issue(1)], prs: [pr(11, 1)], comments: { 11: [review(1, H(2), sha("a"), "approve")] }, runs: { [sha("a")]: runs } });
    const d = await derive(goal([1]), NO_RUN, gh);
    assert.equal(d.issues[0].checks, want);
    assert.equal(d.issues[0].ready, want === "passed");
  }
});

test("exhibit-section: a PR whose ## Exhibit fails is not ready; one that passes is", async () => {
  const bad = "Closes #1\n\n## Exhibit\n\n### Show\n\n- It looks right ![shot](https://example.com/a.png)\n";
  const good = "Closes #1\n\n## Exhibit\n\n### Show\n\n- Saving stores it: `GET /x` returns it ([run](https://github.com/o/r/actions/runs/1))\n";
  for (const [text, want] of [[bad, false], [good, true]]) {
    const gh = world({ issues: [issue(1)], prs: [pr(11, 1, { body: text })], comments: { 11: [review(1, H(2), sha("a"), "approve")] }, runs: { [sha("a")]: green } });
    const d = await derive(goal([1]), NO_RUN, gh);
    assert.equal(d.issues[0].ready, want);
    assert.equal(d.prs[0].exhibitOk, want);
  }
});

test("ready: an approval of an earlier head is not ready", async () => {
  const gh = world({ issues: [issue(1)], prs: [pr(11, 1)], comments: { 11: [review(1, H(2), sha("e"), "approve")] }, runs: { [sha("a")]: green } });
  assert.equal(stateOf(await derive(goal([1]), NO_RUN, gh), 1), "built");
});

test("review: a writer's reply quoting a review is not one", async () => {
  const quote = { id: 9, created_at: H(1), html_url: "u", body: `> _Review by an independent agent (m), at ${sha("a")}._\n> **Verdict:** approve\n\nFixed.` };
  const gh = world({ issues: [issue(1)], prs: [pr(11, 1)], comments: { 11: [quote] }, runs: { [sha("a")]: green } });
  const d = await derive(goal([1]), NO_RUN, gh);
  assert.equal(d.issues[0].state, "built");
  assert.equal(d.criteria[0].status, "not shown");
});

test("review: in a live run only logged review IDs count", async () => {
  const gh = world({ issues: [issue(1)], prs: [pr(11, 1)], comments: { 11: [review(5, H(2), sha("a"), "approve")] }, runs: { [sha("a")]: green } });
  assert.equal(stateOf(await derive(goal([1]), RUN({ reviewIds: [4] }), gh), 1), "built");
  assert.equal(stateOf(await derive(goal([1]), RUN({ reviewIds: [5] }), gh), 1), "ready");
});

test("goal-prs: a PR is found by its branch name when the body does not say Closes", async () => {
  const gh = world({ issues: [issue(1)], prs: [pr(11, 1, { body: "no link", head: { sha: sha("a"), ref: "feat/1-thing" } })] });
  assert.equal((await derive(goal([1]), NO_RUN, gh)).issues[0].pr, 11);
});

test("finished-unit: a pushed fix (check run on a new head) counts", async () => {
  const take = [{ issue: 1, since: H(12) }];
  const base = { issues: [issue(1)], prs: [pr(11, 1, { created_at: H(11), head: { sha: sha("b"), ref: "feat/1-x" } })], commits: { 11: [sha("a"), sha("b")] } };
  const stale = world({ ...base, runs: { [sha("a")]: [{ status: "completed", conclusion: "failure", started_at: H(10) }] } });
  assert.equal((await derive(goal([1]), RUN({ take }), stale)).summary.health, "at-risk");
  const fixed = world({ ...base, runs: { [sha("a")]: [{ status: "completed", conclusion: "failure", started_at: H(10) }], [sha("b")]: [{ status: "in_progress", started_at: H(1) }] } });
  assert.equal((await derive(goal([1]), RUN({ take }), fixed)).summary.health, "on-track");
});

test("health: a stall from a take row with no PR", async () => {
  const gh = world({ issues: [issue(1)] });
  assert.equal((await derive(goal([1]), RUN({ take: [{ issue: 1, since: H(7) }] }), gh)).summary.health, "at-risk");
  assert.equal((await derive(goal([1]), RUN({ take: [{ issue: 1, since: H(5) }] }), gh)).summary.health, "on-track");
});

test("in-flight: no take rows and no claim refs is unknown, and no stall is detected", async () => {
  const gh = world({ issues: [issue(1)] });
  const d = await derive(goal([1]), NO_RUN, gh);
  assert.equal(d.summary.inFlight, "unknown");
  assert.match(bottomLine(d.summary, NOW), / · in flight: unknown$/);
  assert.equal(d.issues[0].state, "waiting");
});

test("in-flight: claim refs stand in for take rows", async () => {
  const gh = world({ issues: [issue(1)], refs: [{ issue: 1, since: H(8) }] });
  const d = await derive(goal([1]), NO_RUN, gh);
  assert.equal(d.summary.inFlight, "known");
  assert.equal(d.issues[0].state, "figuring-out");
  assert.equal(d.summary.health, "at-risk");
});

test("health: off track when a parked issue is on the remaining path", async () => {
  const parked = issue(2, { labels: [{ name: "owner:human+agent" }] });
  const gh = world({ issues: [issue(1), parked, issue(3, { body: "## Depends on\n\n#2\n" })] });
  const d = await derive(goal([1, 2, 3]), RUN(), gh);
  assert.equal(d.summary.health, "off-track");
  assert.deepEqual(d.issues.filter((i) => i.onPath).map((i) => i.number), [2, 3]);
});

test("remaining-path: a parked issue off the longest chain does not make it off track", async () => {
  const parked = issue(1, { labels: [{ name: "owner:human+agent" }] });
  const gh = world({ issues: [parked, issue(2), issue(3, { body: "## Depends on\n\n#2\n" })] });
  const d = await derive(goal([1, 2, 3]), RUN(), gh);
  assert.equal(d.summary.health, "on-track");
  assert.equal(d.summary.waiting, 1);
});

test("health: off track when the budget is spent", async () => {
  const gh = world({ issues: [issue(1)] });
  assert.equal((await derive(goal([1]), RUN({ budgetSpent: true }), gh)).summary.health, "off-track");
});

test("health: at risk when an issue went back uphill twice", async () => {
  const gh = world({
    issues: [issue(1)],
    prs: [pr(11, 1)],
    comments: { 11: [review(1, H(5), sha("e"), "request changes"), review(2, H(3), sha("f"), "request changes"), review(3, H(1), sha("a"), "approve")] },
    runs: { [sha("a")]: green },
  });
  const d = await derive(goal([1]), RUN(), gh);
  assert.equal(d.issues[0].rounds, 2);
  assert.equal(d.summary.health, "at-risk");
});

test("waiting: without a grant every ready PR waits; with one only a protected one", async () => {
  const mk = () =>
    world({
      issues: [issue(1), issue(2)],
      prs: [pr(11, 1), pr(12, 2, { head: { sha: sha("b"), ref: "feat/2-x" } })],
      comments: { 11: [review(1, H(2), sha("a"), "approve")], 12: [review(2, H(2), sha("b"), "approve with nits")] },
      files: { 11: ["src/a.js"], 12: [{ filename: "src/new.mjs", previous_filename: "bench/old.mjs" }] },
      runs: { [sha("a")]: green, [sha("b")]: green },
    });
  assert.equal((await derive(goal([1, 2]), RUN(), mk())).summary.waiting, 2);
  const d = await derive(goal([1, 2]), RUN({ grant: true }), mk());
  assert.equal(d.summary.waiting, 1);
  assert.deepEqual(d.prs.find((p) => p.number === 12).protectedFiles, ["bench/old.mjs"]);
});

test("protected: AGENTS.md's paths, folders by prefix, .github/ always", () => {
  const paths = protectedPaths(AGENTS);
  assert.deepEqual(paths, [".github/", "AGENTS.md", "bench/", "skills/charter/templates/scripts/"]);
});

test("waiting: parked issues count as decisions", async () => {
  const gh = world({ issues: [issue(1, { labels: [{ name: "owner:human+agent" }] })] });
  assert.equal((await derive(goal([1]), RUN(), gh)).summary.waiting, 1);
});

test("goal-prs (sprint): a PR merged into the sprint branch counts as merged; one into main does not count", async () => {
  const gh = world({
    issues: [issue(1), issue(2)],
    prs: [pr(11, 1, { state: "closed", merged_at: H(1), base: { ref: "sprint/S02" } }), pr(12, 2, { base: { ref: "main" }, head: { sha: sha("b"), ref: "feat/2-x" } })],
  });
  const d = await derive(goal([1, 2], { sprint: "S02" }), RUN(), gh);
  assert.equal(stateOf(d, 1), "done");
  assert.equal(stateOf(d, 2), "waiting");
});

test("waiting (sprint): a ready protected PR into the sprint branch under a grant does not wait; the sprint PR does", async () => {
  const gh = world({
    issues: [issue(1)],
    prs: [
      pr(11, 1, { base: { ref: "sprint/S02" } }),
      { number: 20, state: "open", merged_at: null, created_at: H(3), html_url: "https://github.com/o/r/pull/20", body: "sprint", head: { sha: sha("f"), ref: "sprint/S02" }, base: { ref: "main" } },
    ],
    comments: { 11: [review(1, H(2), sha("a"), "approve")] },
    files: { 11: ["AGENTS.md", "skills/exhibit/SKILL.md"] },
    runs: { [sha("a")]: green },
  });
  const d = await derive(goal([1], { sprint: "S02" }), RUN({ grant: true }), gh);
  assert.equal(d.issues[0].state, "ready");
  assert.equal(d.summary.waiting, 1, "only the sprint PR into main");
  assert.equal(d.prs.find((p) => p.kind === "sprint").number, 20);
  const noGrant = await derive(goal([1], { sprint: "S02" }), RUN({ grant: false }), gh);
  assert.equal(noGrant.summary.waiting, 2);
});

test("criteria: met in round 1 and not restated in a re-review naming the head shows met", async () => {
  const gh = world({
    issues: [issue(1)],
    prs: [pr(11, 1)],
    comments: { 11: [review(1, H(5), sha("e"), "request changes", "- AC1 first criterion: met - t\n- AC2 second criterion: not met - t"), review(2, H(2), sha("a"), "approve", "- AC2 second criterion: met - fixed")] },
    runs: { [sha("a")]: green },
  });
  const d = await derive(goal([1]), RUN(), gh);
  assert.deepEqual(d.criteria.map((c) => c.status), ["met (kind not judged)", "met (kind not judged)"]);
  assert.match(d.criteria[0].review, /issuecomment-1$/);
});

test("criteria: a review of an earlier head does not cover later commits", async () => {
  const gh = world({ issues: [issue(1)], prs: [pr(11, 1)], comments: { 11: [review(1, H(5), sha("e"), "approve")] }, runs: { [sha("a")]: green } });
  const d = await derive(goal([1]), RUN(), gh);
  assert.equal(d.criteria[0].status, "met at sha");
  assert.equal(d.criteria[0].sha, sha("e"));
  assert.match(promiseLines(d.criteria)[0], /: met at eeeeeee; later commits not reviewed/);
});

test("criteria: not met and cannot tell show as they are; no answer is not shown", async () => {
  const gh = world({ issues: [issue(1, { body: "## Acceptance\n\n- [ ] a\n- [ ] b\n- [ ] c\n" })], prs: [pr(11, 1)], comments: { 11: [review(1, H(5), sha("a"), "request changes", "- AC1 a: not met - x\n- AC2 b: cannot tell - y")] } });
  const d = await derive(goal([1]), RUN(), gh);
  assert.deepEqual(d.criteria.map((c) => c.status), ["not met", "cannot tell", "not shown"]);
});

test("criteria: a closed Investigation with no PR shows answered", async () => {
  const gh = world({ issues: [issue(1, { state: "closed", title: "[agent-identity] Investigation: a separate identity" })] });
  const d = await derive(goal([1]), RUN(), gh);
  assert.deepEqual(d.criteria.map((c) => c.status), ["answered", "answered"]);
});

test("criteria: the criteria list and the Depends on references are read from the body", () => {
  assert.deepEqual(criteriaOf("## Acceptance criteria\n\n- a\n  continued\n- [x] b\n\n## Depends on\n\n#4, #6 to #8.\n"), ["a continued", "b"]);
  assert.deepEqual(dependsOn("## Depends on\n\n#4, #6 to #8 (#2 is closed).\n"), [2, 4, 6, 7, 8]);
  assert.deepEqual(dependsOn("## Depends on\n\nNone.\n"), []);
});

test("bottom-line: format, singular, not pinned, in flight unknown", async () => {
  const s = { health: "at-risk", waiting: 2, done: 5, total: 9, pinned: true, inFlight: "known" };
  assert.equal(bottomLine(s, NOW), "🟡 At risk · 2 decisions need you · 5/9 done · updated 2026-12-03 12:00");
  assert.equal(bottomLine({ ...s, health: "on-track", waiting: 1, pinned: false, inFlight: "unknown" }, NOW), "🟢 On track · 1 decision needs you · 5/9 done · updated 2026-12-03 12:00 · not pinned · in flight: unknown");
  const gh = world({ issues: [issue(1)], pinned: [70] });
  assert.equal((await derive(goal([1], { progressIssue: 70 }), RUN(), gh)).summary.pinned, true);
  assert.equal((await derive(goal([1], { progressIssue: 71 }), RUN(), gh)).summary.pinned, false);
});

test("bottom-line: passes check-exhibit's bottom-line rule", async () => {
  const { checkExhibit } = await import("./check-exhibit.mjs");
  const line = bottomLine({ health: "off-track", waiting: 0, done: 0, total: 3, pinned: false, inFlight: "unknown" }, NOW);
  const page = `## Bottom line\n\n${line}\n`;
  assert.deepEqual(checkExhibit(page).filter((p) => p.rule === "bottom-line"), []);
});

const many = (n, state = "waiting") =>
  Array.from({ length: n }, (_, i) => ({ number: i + 1, title: `T${i + 1}`, milestone: i % 2 ? "S02" : "S03", state, rounds: 0, pr: null, ready: false, dependsOn: i ? [i] : [], onPath: false }));

test("graph: nodes coloured by state, edges from dependencies", () => {
  const g = graph(many(3));
  assert.match(g, /^graph LR/);
  assert.match(g, /i1\["#1 T1"\]:::waiting/);
  assert.match(g, /i1 --> i2/);
  assert.match(g, /classDef backuphill /);
});

test("graph: past 30 nodes done issues collapse, then off-path issues by milestone", () => {
  const issues = many(40);
  issues.slice(0, 15).forEach((i) => (i.state = "done"));
  let g = graph(issues);
  assert.match(g, /done\["15 done"\]/);
  assert.equal((g.match(/^\s+i\d+\[/gm) ?? []).length, 25);
  const open = many(40);
  open.slice(30).forEach((i) => (i.onPath = true));
  g = graph(open);
  assert.equal((g.match(/^\s+i\d+\[/gm) ?? []).length, 10);
  assert.match(g, /m_S02\["S02: 15 not on the path"\]/);
  assert.match(g, /m_S03\["S03: 15 not on the path"\]/);
});

test("body: over 60,000 characters the graph falls back to a link", () => {
  const issues = many(25).map((i) => ({ ...i, title: "x".repeat(40) }));
  const criteria = Array.from({ length: 900 }, (_, i) => ({ issue: 1 + (i % 25), ac: i + 1, text: "a long criterion that goes on and on and on", status: "not shown", sha: null, review: `https://github.com/o/r/pull/1#issuecomment-${1e9 + i}` }));
  const derived = { issues, criteria, summary: { health: "on-track", waiting: 0, done: 0, total: 25, pinned: true, inFlight: "known" } };
  const text = body(derived, "https://github.com/o/r/issues/70#issuecomment-1", NOW);
  assert.ok(text.length <= MAX_BODY, String(text.length));
  assert.doesNotMatch(text, /```mermaid/);
  assert.match(text, /see the \[latest exhibit\]\(https:\/\/github.com\/o\/r\/issues\/70#issuecomment-1\)/);
  const small = body({ ...derived, criteria: criteria.slice(0, 3) }, null, NOW);
  assert.match(small, /```mermaid/);
  assert.equal(small.split("\n")[0], bottomLine(derived.summary, NOW));
});

test("body: promise lines pass check-exhibit's promise rules", async () => {
  const { checkExhibit } = await import("./check-exhibit.mjs");
  const lines = promiseLines([{ issue: 69, ac: 1, text: "`bun test skills/exhibit/scripts/` covers, from recorded `gh` fixtures: every state", status: "met (kind not judged)", sha: null, review: "https://github.com/o/r/pull/1#issuecomment-2" }]);
  const page = `## Bottom line\n\n🟢 On track · 0 decisions need you · 1/1 done · updated 2026-12-03 12:00\n\n## Promised vs shown\n\n${lines.join("\n")}\n`;
  assert.deepEqual(checkExhibit(page), []);
});

test("same-inputs: with a fixed now two runs write the same body", async () => {
  const mk = () =>
    world({
      issues: [issue(2, { body: "## Depends on\n\n#1\n" }), issue(1)],
      prs: [pr(11, 1)],
      comments: { 11: [review(1, H(2), sha("a"), "approve")] },
      runs: { [sha("a")]: green },
    });
  const a = body(await derive(goal([2, 1]), RUN(), mk()), null, NOW);
  const b = body(await derive(goal([1, 2]), RUN(), mk()), null, NOW);
  assert.equal(a, b);
});

test("command line: --json and --body with --now; a bad option exits 2", async () => {
  const gh = world({ issues: [issue(1)] });
  let out = "";
  const sink = { write: (s) => (out += s) };
  assert.equal(await main(["--repo", REPO, "--goal", "g", "--issues", "1", "--now", NOW.toISOString(), "--json"], gh, sink, sink), 0);
  const parsed = JSON.parse(out);
  assert.equal(parsed.bottomLine, "🟢 On track · 0 decisions need you · 0/1 done · updated 2026-12-03 12:00 · not pinned · in flight: unknown");
  out = "";
  assert.equal(await main(["--repo", REPO, "--goal", "g", "--issues", "1", "--now", NOW.toISOString()], gh, sink, sink), 0);
  assert.equal(out.split("\n")[0], parsed.bottomLine);
  out = "";
  assert.equal(await main(["--repo", REPO, "--bogus"], gh, sink, sink), 2);
});

test("recorded: a goal recorded from a real repository derives without error", async () => {
  const file = fileURLToPath(new URL("./fixtures/progress-recorded.json", import.meta.url));
  const rec = JSON.parse(readFileSync(file, "utf8"));
  const gh = async (args) => {
    const key = args.join(" ");
    if (!(key in rec.answers)) throw new Error(`not recorded: ${key}`);
    return rec.answers[key];
  };
  const d = await derive(rec.goal, { ...rec.run, now: new Date(rec.now) }, gh);
  assert.deepEqual(d.summary, rec.expect.summary);
  assert.deepEqual(d.issues.map((i) => [i.number, i.state]), rec.expect.states);
});
