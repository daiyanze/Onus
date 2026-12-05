# Coverage of plan-r8

- not covered: Repository: daiyanze/Onus, branch from `main`. (No check reads the branch or its start point; the gate's base check holds it.)
- not covered: open one PR to `main`. Do not merge. (A check has no network; it cannot see the PR or its state.)
- not covered: Follow `AGENTS.md` and the document rules of the repository (Simplified Technical English). (No check reads the style of the text.)
- not covered: Read that folder first: `SKILL.md`, and the playbooks `bug-fix`, `refactoring`, `investigation`, `perf-issue`, `prototype`, and the skill `figure-it-out`. (No check can see what the writer read.)
- not covered: Report in Chinese, 5 lines at most: the PR link, and each choice you made that this prompt left open. (The report is in the chat, not in the repository.)
- not verified: Change no skill and no script in this PR. (Check 1 compares skills/ and scripts/ with the base 92bf6a4, in the working tree; it cannot see the PR itself.)
- not verified: Each part of items 1 to 9 is said in the plan. (Checks 2 to 11 read the plan text for the request's own terms in the right section; they cannot judge that a sentence means what the request means, or that the plan holds no contradiction, for example the "four parts" of a workflow file in the section "Workflows" after `Reply` is added.)
- not verified: For each approach, the `Proof` part is new work: pstack states no proof. Take only the order of the steps from pstack. Copy no text. (Check 8 finds runs of 8 words from the seven pstack files the request names, by hash; it cannot see a close paraphrase, or that the order of the steps follows pstack.)
- not verified: each small enough to test from a phone. (Check 9 sees that the section speaks of a phone; it cannot judge the size of a sprint.)
- not verified: No new dependency. No new skill. (Check 1 compares package.json dependencies and skills/ with the base for this PR; check 11 reads that the plan states the limits for the later sprints, which no check can hold now.)
