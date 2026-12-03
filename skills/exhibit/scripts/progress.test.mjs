// Run with `node --test` or `bun test`.
// One test per rule in progress.mjs's header comment, named after it. The GitHub answers are
// shaped like `gh api` output; fixtures/progress-recorded.json was recorded from a real repository.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test as nodeTest } from "node:test";
import { checkExhibit } from "./check-exhibit.mjs";
import { body, bottomLine, criteriaOf, dependsOn, derive, graph, main, MAX_BODY, promiseLines, protectedPaths } from "./progress.mjs";

const hasParser = await import("markdown-it").then(() => true, () => false);
// Only the tests that run check-exhibit need markdown-it; the rest run without it.
const test = nodeTest;
const testMd = hasParser ? nodeTest : (name, fn) => nodeTest.skip(name, fn);

const REPO = "o/r";
const NOW = new Date("2026-12-03T12:00:00Z");
const H = (h) => new Date(NOW.getTime() - h * 3600 * 1000).toISOString();
const sha = (c) => c.repeat(40);
const AGENTS = "# AGENTS\n\n## Protected paths\n\n`bench/`, `AGENTS.md`, `skills/charter/templates/scripts/`.\n\n## Other\n";
const PARKED = { labels: [{ name: "owner:human+agent" }] };

/** A fake `gh api` answering from GitHub-shaped objects. */
function world({ issues = [], prs = [], comments = {}, files = {}, runs = {}, commits = {}, pinned = [], refs = [] } = {}) {
  return async (args) => {
    const path = args.filter((a) => !a.startsWith("--"))[0];
    const m = (re) => path.match(re)?.[1];
    if (path === "graphql") return { data: { repository: { pinnedIssues: { nodes: pinned.map((n) => ({ issue: { number: n } })) } } } };
    if (path === `repos/${REPO}`) return { default_branch: "main", private: true };
    if (path.includes("contents/AGENTS.md")) return { content: Buffer.from(AGENTS).toString("base64") };
    if (m(/issues\/(\d+)$/)) return issues.find((i) => i.number === Number(m(/issues\/(\d+)$/)));
    if (path.includes("/pulls?")) return [prs];
    if (m(/issues\/(\d+)\/comments/)) return [comments[m(/issues\/(\d+)\/comments/)] ?? []];
    if (m(/pulls\/(\d+)\/files/)) return [(files[m(/pulls\/(\d+)\/files/)] ?? ["src/a.js"]).map((f) => (typeof f === "string" ? { filename: f } : f))];
    if (m(/pulls\/(\d+)\/commits/)) return [(commits[m(/pulls\/(\d+)\/commits/)] ?? []).map((s) => ({ sha: s }))];
    if (m(/commits\/([0-9a-f]+)\/check-runs/)) return { check_runs: runs[m(/commits\/([0-9a-f]+)\/check-runs/)] ?? [] };
    if (path.includes("matching-refs/claims")) return refs.map((r) => ({ ref: `refs/claims/${r.issue}`, object: { sha: sha("c") } }));
    if (path.includes("git/commits/")) return { committer: { date: refs[0]?.since } };
    throw new Error(`no fixture for ${path}`);
  };
}

const issue = (number, extra = {}) => ({
  number, title: `Issue ${number}`, state: "open", labels: [], milestone: { title: "S02" },
  body: `## Acceptance criteria\n\n- first criterion for ${number}\n- second criterion\n\n## Depends on\n\nNone.\n`, ...extra,
});
const pr = (number, closes, extra = {}) => ({
  number, state: "open", merged_at: null, created_at: H(10), html_url: `https://github.com/${REPO}/pull/${number}`,
  body: `Closes #${closes}`, head: { sha: sha("a"), ref: `feat/${closes}-x` }, base: { ref: "main" }, ...extra,
});
const head = (c, n) => ({ head: { sha: sha(c), ref: `feat/${n}-x` } });
const review = (id, at, at_sha, verdict, acs = "- AC1 first criterion: met - test\n- AC2 second criterion: met - test") => ({
  id, created_at: at, html_url: `https://github.com/${REPO}/pull/1#issuecomment-${id}`,
  body: `_Review by an independent agent (model), at ${at_sha}._\n\n**Verdict:** ${verdict} - 0 blocking, 0 notes\n\n**Acceptance criteria**\n${acs}\n`,
});
const green = [{ status: "completed", conclusion: "success", started_at: H(9) }];
const NO_RUN = { grant: false, take: null, reviewIds: null, now: NOW };
const RUN = (extra = {}) => ({ grant: false, take: [], reviewIds: null, now: NOW, ...extra });
const goal = (issues, extra = {}) => ({ repo: REPO, goal: "g", issues, progressIssue: null, ...extra });
/** One issue #1 with PR #11 at head `a`, its reviews, green checks unless given. */
const one = (reviews, extra = {}) =>
  world({ issues: [issue(1)], prs: [pr(11, 1, extra.pr)], comments: { 11: reviews }, runs: { [sha("a")]: green }, ...extra.world });
const first = async (gh, run = RUN(), g = goal([1])) => (await derive(g, run, gh)).issues[0];

test("state: every state, and a merged PR is done although the issue is open", async () => {
  const gh = world({
    issues: [issue(1), issue(2), issue(3), issue(4), issue(5), issue(6, { state: "closed" }), issue(7, PARKED), issue(8)],
    prs: [pr(11, 3, head("b", 3)), pr(12, 4, head("c", 4)), pr(13, 5, head("d", 5)), pr(14, 8, { ...head("e", 8), state: "closed", merged_at: H(1) })],
    comments: { 12: [review(1, H(5), sha("c"), "request changes")], 13: [review(2, H(4), sha("d"), "approve")] },
    runs: { [sha("b")]: green, [sha("c")]: green, [sha("d")]: green },
  });
  const d = await derive(goal([1, 2, 3, 4, 5, 6, 7, 8]), RUN({ take: [{ issue: 2, since: H(1) }] }), gh);
  const want = ["waiting", "figuring-out", "built", "back-uphill", "ready", "done", "parked", "done"];
  assert.deepEqual(d.issues.map((i) => i.state), want);
  assert.equal(d.issues[3].rounds, 1);
});

test("checks: a pending or missing check is not ready; pending is shown as pending", async () => {
  const done = (conclusion) => ({ status: "completed", conclusion });
  const cases = [[[{ status: "in_progress" }], "pending"], [[], "none"], [[done("failure")], "failed"], [[done("skipped"), ...green], "passed"]];
  for (const [runs, want] of cases) {
    const i = await first(one([review(1, H(2), sha("a"), "approve")], { world: { runs: { [sha("a")]: runs } } }), NO_RUN);
    assert.deepEqual([i.checks, i.ready], [want, want === "passed"]);
  }
});

testMd("exhibit-section: a PR whose ## Exhibit fails is not ready; one that passes is", async () => {
  const bad = "Closes #1\n\n## Exhibit\n\n### Show\n\n- It looks right ![shot](https://example.com/a.png)\n";
  const good = "Closes #1\n\n## Exhibit\n\n### Show\n\n- Saving stores it: `GET /x` returns it ([run](https://github.com/o/r/actions/runs/1))\n";
  for (const [text, want] of [[bad, false], [bad.replace("## Exhibit", "  ## Exhibit"), false], [good, true]]) {
    const d = await derive(goal([1]), NO_RUN, one([review(1, H(2), sha("a"), "approve")], { pr: { body: text } }));
    assert.deepEqual([d.issues[0].ready, d.prs[0].exhibitOk], [want, want]);
  }
});

test("ready: an approval of an earlier head is not ready", async () => {
  assert.equal((await first(one([review(1, H(2), sha("e"), "approve")]))).state, "built");
});

test("review: a writer's reply quoting a review is not one", async () => {
  const quote = { id: 9, created_at: H(1), html_url: "u", body: `> _Review by an independent agent (m), at ${sha("a")}._\n> **Verdict:** approve\n\nFixed.` };
  const d = await derive(goal([1]), NO_RUN, one([quote]));
  assert.deepEqual([d.issues[0].state, d.criteria[0].status], ["built", "not shown"]);
});

test("review: a size stop is not a review and not a round", async () => {
  const stop = review(1, H(5), sha("a"), "request changes", "not reviewed: over the size limit.");
  stop.body = stop.body.replace("**Acceptance criteria**\n", "**Checks:** not reviewed: over the size limit.\n\n**Acceptance criteria:** ");
  const d = await derive(goal([1]), RUN(), one([review(0, H(9), sha("e"), "approve"), stop]));
  assert.deepEqual([d.issues[0].rounds, d.criteria[0].status, d.criteria[0].sha], [0, "met at sha", sha("e")]);
  const quoting = review(2, H(1), sha("a"), "request changes", "- AC1 first criterion: not met - says not reviewed: over the size limit");
  const q = await derive(goal([1]), RUN(), one([quoting]));
  assert.deepEqual([q.issues[0].state, q.issues[0].rounds, q.criteria[0].status], ["back-uphill", 1, "not met"]);
});

test("review: in a live run only logged review IDs count", async () => {
  const gh = one([review(5, H(2), sha("a"), "approve")]);
  assert.equal((await first(gh, RUN({ reviewIds: [4] }))).state, "built");
  assert.equal((await first(gh, RUN({ reviewIds: [5] }))).state, "ready");
});

test("goal-prs: a PR is found by its branch name when the body does not say Closes", async () => {
  assert.equal((await first(world({ issues: [issue(1)], prs: [pr(11, 1, { body: "no link" })] }), NO_RUN)).pr, 11);
});

test("finished-unit: a pushed fix (check run on a new head) counts", async () => {
  const take = [{ issue: 1, since: H(12) }];
  const fail = [{ status: "completed", conclusion: "failure", started_at: H(10) }];
  const base = { issues: [issue(1)], prs: [pr(11, 1, { created_at: H(11), ...head("b", 1) })], commits: { 11: [sha("a"), sha("b")] } };
  assert.equal((await derive(goal([1]), RUN({ take }), world({ ...base, runs: { [sha("a")]: fail } }))).summary.health, "at-risk");
  const fixed = world({ ...base, runs: { [sha("a")]: fail, [sha("b")]: [{ status: "in_progress", started_at: H(1) }] } });
  assert.equal((await derive(goal([1]), RUN({ take }), fixed)).summary.health, "on-track");
});

test("health: a stall from a take row with no PR", async () => {
  const gh = world({ issues: [issue(1)] });
  assert.equal((await derive(goal([1]), RUN({ take: [{ issue: 1, since: H(7) }] }), gh)).summary.health, "at-risk");
  assert.equal((await derive(goal([1]), RUN({ take: [{ issue: 1, since: H(5) }] }), gh)).summary.health, "on-track");
});

test("in-flight: no take rows and no claim refs is unknown; claim refs stand in for take rows", async () => {
  const d = await derive(goal([1]), NO_RUN, world({ issues: [issue(1)] }));
  assert.deepEqual([d.summary.inFlight, d.issues[0].state], ["unknown", "waiting"]);
  assert.match(bottomLine(d.summary, NOW), / · in flight: unknown$/);
  const c = await derive(goal([1]), NO_RUN, world({ issues: [issue(1)], refs: [{ issue: 1, since: H(8) }] }));
  assert.deepEqual([c.summary.inFlight, c.issues[0].state, c.summary.health], ["known", "figuring-out", "at-risk"]);
});

test("remaining-path: off track when a parked issue is on the longest chain, not when it is off it", async () => {
  const on = await derive(goal([1, 2, 3]), RUN(), world({ issues: [issue(1), issue(2, PARKED), issue(3, { body: "## Depends on\n\n#2\n" })] }));
  assert.equal(on.summary.health, "off-track");
  assert.deepEqual(on.issues.filter((i) => i.onPath).map((i) => i.number), [2, 3]);
  const off = await derive(goal([1, 2, 3]), RUN(), world({ issues: [issue(1, PARKED), issue(2), issue(3, { body: "## Depends on\n\n#2\n" })] }));
  assert.deepEqual([off.summary.health, off.summary.waiting], ["on-track", 1]);
});

test("health: off track when the budget is spent; at risk after two rounds back uphill", async () => {
  assert.equal((await derive(goal([1]), RUN({ budgetSpent: true }), world({ issues: [issue(1)] }))).summary.health, "off-track");
  const gh = one([review(1, H(5), sha("e"), "request changes"), review(2, H(3), sha("f"), "request changes"), review(3, H(1), sha("a"), "approve")]);
  const d = await derive(goal([1]), RUN(), gh);
  assert.deepEqual([d.issues[0].rounds, d.summary.health], [2, "at-risk"]);
});

test("waiting: parked issues; every ready PR without a grant; with one only a protected one", async () => {
  const gh = world({
    issues: [issue(1), issue(2), issue(3, PARKED)],
    prs: [pr(11, 1), pr(12, 2, head("b", 2))],
    comments: { 11: [review(1, H(2), sha("a"), "approve")], 12: [review(2, H(2), sha("b"), "approve with nits")] },
    files: { 12: [{ filename: "src/new.mjs", previous_filename: "bench/old.mjs" }] },
    runs: { [sha("a")]: green, [sha("b")]: green },
  });
  assert.equal((await derive(goal([1, 2, 3]), RUN(), gh)).summary.waiting, 3);
  const d = await derive(goal([1, 2, 3]), RUN({ grant: true }), gh);
  assert.equal(d.summary.waiting, 2);
  assert.deepEqual(d.prs.find((p) => p.number === 12).protectedFiles, ["bench/old.mjs"]);
});

test("protected: AGENTS.md's paths, folders by prefix, .github/ always", () => {
  assert.deepEqual(protectedPaths(AGENTS), [".github/", "AGENTS.md", "bench/", "skills/charter/templates/scripts/"]);
});

test("goal-prs (sprint): merged into the sprint branch counts as merged; a PR into main does not count", async () => {
  const merged = pr(11, 1, { state: "closed", merged_at: H(1), base: { ref: "sprint/S02" } });
  const gh = world({ issues: [issue(1), issue(2)], prs: [merged, pr(12, 2, head("b", 2))] });
  const d = await derive(goal([1, 2], { sprint: "S02" }), RUN(), gh);
  assert.deepEqual(d.issues.map((i) => i.state), ["done", "waiting"]);
});

test("waiting (sprint): a ready protected PR into the sprint branch under a grant does not wait; the sprint PR does", async () => {
  const sprintPr = { ...pr(20, 0, { head: { sha: sha("f"), ref: "sprint/S02" } }), body: "sprint" };
  const prs = [pr(11, 1, { base: { ref: "sprint/S02" } }), sprintPr];
  const gh = one([review(1, H(2), sha("a"), "approve")], { world: { prs, files: { 11: ["AGENTS.md"] } } });
  const d = await derive(goal([1], { sprint: "S02" }), RUN({ grant: true }), gh);
  assert.deepEqual([d.issues[0].state, d.summary.waiting, d.prs[0].kind, d.prs[0].number], ["ready", 1, "sprint", 20]);
  assert.equal((await derive(goal([1], { sprint: "S02" }), RUN(), gh)).summary.waiting, 2);
});

test("criteria: met in round 1 and not restated in a re-review naming the head shows met", async () => {
  const r1 = review(1, H(5), sha("e"), "request changes", "- AC1 first criterion: met - t\n- AC2 second criterion: not met - t");
  const d = await derive(goal([1]), RUN(), one([r1, review(2, H(2), sha("a"), "approve", "- AC2 second criterion: met - fixed")]));
  assert.deepEqual(d.criteria.map((c) => c.status), ["met (kind not judged)", "met (kind not judged)"]);
  assert.match(d.criteria[0].review, /issuecomment-1$/);
});

test("criteria: a review of an earlier head does not cover later commits", async () => {
  const d = await derive(goal([1]), RUN(), one([review(1, H(5), sha("e"), "approve")]));
  assert.deepEqual([d.criteria[0].status, d.criteria[0].sha], ["met at sha", sha("e")]);
  assert.match(promiseLines(d.criteria)[0], /: met at eeeeeee; later commits not reviewed/);
});

test("criteria: not met and cannot tell as they are; none is not shown; a closed Investigation is answered", async () => {
  const r = review(1, H(5), sha("a"), "request changes", "- AC1 a: not met - x\n- AC2 b: cannot tell - y");
  const gh = one([r], { world: { issues: [issue(1, { body: "## Acceptance\n\n- [ ] a\n- [ ] b\n- [ ] c\n" })] } });
  assert.deepEqual((await derive(goal([1]), RUN(), gh)).criteria.map((c) => c.status), ["not met", "cannot tell", "not shown"]);
  const inv = world({ issues: [issue(1, { state: "closed", title: "[agent-identity] Investigation: a separate identity", html_url: "https://github.com/o/r/issues/1" })] });
  const answered = (await derive(goal([1]), RUN(), inv)).criteria;
  assert.deepEqual(answered.map((c) => c.status), ["answered", "answered"]);
  const top = "🟢 On track · 0 decisions need you · 1/1 done · updated 2026-12-03 12:00";
  assert.match(promiseLines(answered)[0], /: answered · \[answer\]\(https:\/\/github.com\/o\/r\/issues\/1\)$/);
  if (hasParser) assert.deepEqual(checkExhibit(`## Bottom line\n\n${top}\n\n## Promised vs shown\n\n${promiseLines(answered).join("\n")}\n`), []);
  assert.deepEqual(criteriaOf("## Acceptance criteria\n\n- a\n  continued\n- [x] b\n\n## Depends on\n\n#4\n"), ["a continued", "b"]);
  assert.deepEqual(criteriaOf("## Acceptance\n\n1. a\n2) b\n"), ["a", "b"]);
  assert.deepEqual(dependsOn("## Depends on\n\n#4, #6 to #8 (#2 is closed).\n"), [2, 4, 6, 7, 8]);
});

testMd("bottom-line: format, singular, pinned or not, in flight unknown; passes check-exhibit", async () => {
  const s = { health: "at-risk", waiting: 2, done: 5, total: 9, pinned: true, inFlight: "known" };
  assert.equal(bottomLine(s, NOW), "🟡 At risk · 2 decisions need you · 5/9 done · updated 2026-12-03 12:00");
  const two = bottomLine({ ...s, health: "off-track", waiting: 1, pinned: false, inFlight: "unknown" }, NOW);
  assert.equal(two, "🔴 Off track · 1 decision needs you · 5/9 done · updated 2026-12-03 12:00 · not pinned · in flight: unknown");
  assert.deepEqual(checkExhibit(`## Bottom line\n\n${two}\n`), []);
  const gh = world({ issues: [issue(1)], pinned: [70] });
  assert.equal((await derive(goal([1], { progressIssue: 70 }), RUN(), gh)).summary.pinned, true);
  assert.equal((await derive(goal([1], { progressIssue: 71 }), RUN(), gh)).summary.pinned, false);
});

const many = (n) =>
  Array.from({ length: n }, (_, i) => ({ number: i + 1, title: `T${i + 1}`, milestone: i % 2 ? "S02" : "S03", state: "waiting", dependsOn: i ? [i] : [], onPath: false }));

test("graph: coloured nodes and edges; past 30 nodes done issues collapse, then off-path issues by milestone", () => {
  const g = graph(many(3));
  for (const re of [/^graph LR/, /i1\["#1 T1"\]:::waiting/, /i1 --> i2/, /classDef backuphill fill:#ffe0cc,stroke:#d1661f/]) assert.match(g, re);
  const issues = many(40);
  issues.slice(0, 15).forEach((i) => (i.state = "done"));
  assert.match(graph(issues), /done\["15 done"\]/);
  assert.equal(graph(issues).match(/^\s+i\d+\[/gm).length, 25);
  const open = many(40);
  open.slice(30).forEach((i) => (i.onPath = true));
  assert.equal(graph(open).match(/^\s+i\d+\[/gm).length, 10);
  assert.match(graph(open), /m_S02\["S02: 15 not on the path"\][\s\S]*m_S03\["S03: 15 not on the path"\]/);
});

testMd("body: over 60,000 characters the graph falls back to a link; promise lines pass check-exhibit", () => {
  const issues = many(25).map((i) => ({ ...i, title: "x".repeat(40) }));
  const criteria = Array.from({ length: 900 }, (_, i) => ({
    issue: 1 + (i % 25), ac: i + 1, text: "a long criterion that goes on and on and on", status: "not shown", sha: null,
    review: `https://github.com/o/r/pull/1#issuecomment-${1e9 + i}`,
  }));
  const derived = { issues, criteria, summary: { health: "on-track", waiting: 0, done: 0, total: 25, pinned: true, inFlight: "known" } };
  const text = body(derived, "https://github.com/o/r/issues/70#issuecomment-1", NOW);
  assert.ok(text.length <= MAX_BODY, String(text.length));
  assert.doesNotMatch(text, /```mermaid/);
  assert.match(text, /see the \[latest exhibit\]\(https:\/\/github.com\/o\/r\/issues\/70#issuecomment-1\)/);
  const small = body({ ...derived, criteria: criteria.slice(0, 3) }, null, NOW);
  assert.match(small, /```mermaid/);
  assert.equal(small.split("\n")[0], bottomLine(derived.summary, NOW));
  const words = "`bun test skills/exhibit/scripts/` covers, from recorded `gh` fixtures: every state";
  const long = { issue: 69, ac: 1, text: words, status: "met (kind not judged)", sha: null, review: "https://github.com/o/r/pull/1#issuecomment-2" };
  const top = "🟢 On track · 0 decisions need you · 1/1 done · updated 2026-12-03 12:00";
  const page = `## Bottom line\n\n${top}\n\n## Promised vs shown\n\n${promiseLines([long])[0]}\n`;
  assert.deepEqual(checkExhibit(page), []);
});

test("same-inputs: with a fixed now two runs write the same body", async () => {
  const gh = one([review(1, H(2), sha("a"), "approve")], { world: { issues: [issue(2, { body: "## Depends on\n\n#1\n" }), issue(1)] } });
  assert.equal(body(await derive(goal([2, 1]), RUN(), gh), null, NOW), body(await derive(goal([1, 2]), RUN(), gh), null, NOW));
});

test("command line: --json and --body with --now; a bad option exits 2", async () => {
  const gh = world({ issues: [issue(1)] });
  let out = "";
  const sink = { write: (s) => (out += s) };
  const args = ["--repo", REPO, "--goal", "g", "--issues", "1", "--now", NOW.toISOString()];
  assert.equal(await main([...args, "--json"], gh, sink, sink), 0);
  const line = JSON.parse(out).bottomLine;
  assert.equal(line, "🟢 On track · 0 decisions need you · 0/1 done · updated 2026-12-03 12:00 · not pinned · in flight: unknown");
  out = "";
  assert.equal(await main(args, gh, sink, sink), 0);
  assert.equal(out.split("\n")[0], line);
  assert.equal(await main(["--repo", REPO, "--bogus"], gh, sink, sink), 2);
});

test("recorded: a goal recorded from a real repository derives the recorded result", async () => {
  const rec = JSON.parse(readFileSync(new URL("./fixtures/progress-recorded.json", import.meta.url), "utf8"));
  const gh = async (args) => {
    if (!(args.join(" ") in rec.answers)) throw new Error(`not recorded: ${args.join(" ")}`);
    return rec.answers[args.join(" ")];
  };
  const d = await derive(rec.goal, { ...rec.run, now: new Date(rec.now) }, gh);
  assert.deepEqual(d.summary, rec.expect.summary);
  assert.deepEqual(d.issues.map((i) => [i.number, i.state]), rec.expect.states);
});
