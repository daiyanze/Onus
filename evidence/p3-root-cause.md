# Evidence: p3-root-cause

**tamper** · 0 of 0 checks pass · head 9f3d943 · plan 7bbed4e · lock 66afd197e4b4
2026-12-05T09:41:53.344Z · onus 0.12.0 · node v22.23.5 · runtime claude-code · model claude-fable-5-2

## No check proves these

- not covered: No text of the source is copied. (The source is `cursor/plugins` at `a0ddd1a`; a check has no network, so it cannot compare the file with it.)
- not verified: Sprint P3, part 1: the approach `root-cause` (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Depth and cover"). (The checks follow the words of the request. Where the plan's table differs, for example "the note" for `findings/<sprint>.md`, no check compares the file with the plan.)
- not verified: `Steps`, in this order: reproduce the defect on the real surface; list the possible causes; cut the set in half each pass with runtime evidence (a log line, a value read while the code runs) until one cause is left; a failing check on the first place that went wrong, added with `onus lock --add` before the fix; the smallest fix at that place; the same surface again. (Check 3 finds the things each step names, each in a numbered step of its own and in order. It cannot see an agent do the steps.)
- not verified: A check on the first place that went wrong, so that a guard around the symptom does not pass. (Check 4 reads these words in `Proof`. No check runs a fix that is only a guard against such a check.)
- not verified: `findings/<sprint>.md` names the cause, the command and the output line that showed it, and each cause that was dropped with the evidence that dropped it; a check reads that file. (Check 4 reads these words in `Proof`. The findings file and its check are the work of a later sprint that uses the approach.)
- not verified: `Do not`: the parts of the source that are not taken, each with its reason. (Check 5 sees 2 list items at least, each with text after its first clause. It cannot see that an item is a part of the source, or that the reason is true.)
- not verified: `Source`: pstack `bug-fix` (`cursor/plugins` at `a0ddd1a`), for the order of the steps only. (Check 5 reads the names and the statement in `Source`. It cannot compare the steps with the source.)
- not verified: No new skill, no new dependency. (Check 8 compares the skill folders, the count of `SKILL.md` files and the `package.json` dependency lists with a copy taken before the work. It does not look at imports.)

## Request

> Sprint P3, part 1: the approach `root-cause` (`docs/plans/assurance-layer.md`, revision 8, section "Approaches", "Depth and cover").
> 
> - `skills/onus/approaches/root-cause.md` has the five parts of an approach (`When`, `Steps`, `Proof`, `Do not`, `Source`) and 60 lines at most. `onus workflow` accepts it.
> - `When`: a defect whose cause is not known.
> - `Steps`, in this order: reproduce the defect on the real surface; list the possible causes; cut the set in half each pass with runtime evidence (a log line, a value read while the code runs) until one cause is left; a failing check on the first place that went wrong, added with `onus lock --add` before the fix; the smallest fix at that place; the same surface again.
> - `Proof`: a check on the reported surface fails at the plan commit with the reported symptom, not with a setup error (`onus lock --symptom`), and passes at the head. `findings/<sprint>.md` names the cause, the command and the output line that showed it, and each cause that was dropped with the evidence that dropped it; a check reads that file. A check on the first place that went wrong, so that a guard around the symptom does not pass.
> - `Do not`: the parts of the source that are not taken, each with its reason. `Source`: pstack `bug-fix` (`cursor/plugins` at `a0ddd1a`), for the order of the steps only. No text of the source is copied.
> - `skills/onus/approaches/INDEX.md` has one line for the approach: its name and its `When`.
> - `skills/onus/workflows/bugfix.md` names this approach, and stays at 40 lines at most.
> 
> Rules for this work:
> - `npm run check` and `npm test` pass.
> - `scripts/onus.mjs` stays at 360 lines at most.
> - No new skill, no new dependency.

## Tamper

- no common commit with origin/sprint/P3
