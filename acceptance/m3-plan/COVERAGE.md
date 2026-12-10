# Coverage of m3-plan

- not covered: Sprint M3 of docs/plans/assurance-layer.md: the page for the reader (issue #357). Base branch: sprint/M3. (Context, not a behaviour; the base of the PR is not in the repository.)
- not covered: Write revision 13 of `docs/plans/assurance-layer.md`, as the first PR of sprint M3. (No check can see the order of the PRs; check 1 sees the part.)
- not verified: Revision 13 holds four items, as the issues of the next requests of the sprint say (#358 to #360, items 1 to 4). (Checks 1 to 7 find the request's terms in one item or subheading of the part; they cannot judge that a sentence means what the issue means, or that the plan holds no contradiction with its earlier text.)
- not verified: It takes the place of "Sprint R" (owner, chat, 2026-12-06 and 2026-12-07). (Check 1 finds "Sprint R" with a word of replacing; no "Sprint R" part is in the plan now, so no check can see what it replaces.)
- not verified: It says where the writer records each choice and its reason, in a file in the repository that a script can read (not only the PR body), and the form of one line there, so that `onus brief` makes "Decided for you" from it. (Check 9 finds a file path and a code example of the line in the same item; it cannot run `onus brief`, which this sprint does not build, nor judge that a script can parse the form.)
- not verified: It says what no check proves: that a line of the page is plain. (Check 8 finds the words together; it cannot judge that they say this.)
- not covered: Base: `sprint/M3`. (Said of each issue; the base of a later PR is not in this one.)
- not covered: No check runs the whole test command. (A rule on the checks; no check of m3-plan runs it.)
- not covered: `npm run check` passes. (It holds before the work, so a check of it cannot fail now; the gate and `--tests` run it.)
- not verified: No new skill, no new dependency. (Check 11 sees it only as part of "only the plan changes" in the working tree against the base; it cannot see the PR itself.)
