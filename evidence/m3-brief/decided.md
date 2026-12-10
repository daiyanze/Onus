# Decided in m3-brief

- scripts/onus-more.mjs:1059 | N in "look at N things first" counts the lines of "No check proves these" and the decided.md lines not in the form | the page shows both in "Look at these"; a page that says "safe to merge" over a line to look at would be false
- scripts/onus-more.mjs:1055 | the work state is tested before the result, so a fail on another state says "Run onus verify" | the old evidence of a fail names checks of a state that is gone
- scripts/onus-more.mjs:1056 | a fail names its checks from the "### <file>: FAIL" lines of the evidence, then the run log | the evidence is in the commit; the run log is only in one clone
- scripts/onus-more.mjs:1050 | a page that cannot be made is a Stop: one line "onus: brief: ..." on stderr, exit 1 | it is the way each command of onus ends with one line and no output on stdout
- scripts/onus-more.mjs:1072 | the form line is in bold under "## The result and the action"; each part is a "## " heading | the page goes first in a PR body, where markdown shows it as one screen
- scripts/onus-more.mjs:1070 | with "+changes" on the head of the evidence, "What changed" is the diff from the plan to the work tree | the head commit does not hold the work that the evidence is of
- scripts/onus-more.mjs:1034 | a binary file shows as "<path> (binary)", and the sort is by added plus removed lines | git gives no line count for a binary file
- scripts/onus-more.mjs:1044 | each command of "Try it" is in backticks, with the runner of onus verify (node, sh, python3, else ./file) | the reader copies the same command that verify runs
- scripts/onus-more.mjs:1065 | the blocked Next with no BLOCKED.md says "<note>; these still fail: <checks>" | the plan asks for the checks of the run log, and the note says why it stopped
- scripts/onus-more.mjs:1006 | a decided.md line with an empty field is not in the form | an empty choice or reason tells the reader nothing
- scripts/onus.mjs:272 | the command is one word in MORE, so onus.mjs grows by 0 lines (351) | the code is in onus-more.mjs, as the plan says, not in a new module
- - | the base of the PR is sprint/M3, and the PR is not merged | the request and the lead say so
- scripts/onus-more.mjs:1033 | git runs with "-c core.quotePath=false" for the numstat of "What changed" only | that is the one place where brief shows a path that git gives; a path with a tab or a newline stays in git's quoted form
- scripts/onus-brief.test.mjs:71 | the test adds a file named 文件.txt to the work of the fixture and reads "What changed" | it is the case of the finding, in the fixture that the other tests use
