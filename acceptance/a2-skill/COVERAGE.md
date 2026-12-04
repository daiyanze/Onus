# Coverage of a2-skill

- not verified: `skills/onus/SKILL.md` and `workflows/feature.md` say, as steps: how to start the author when there is no subagent tool (a new session of the runtime with no screen, given only the request and the brief); the branch name; which file to commit as evidence; what to do when the project has no tests; and that the merge needs the status `onus / verify` green on the head commit, not only "CI". (The checks read the text of the two files. They do not see an agent follow it, that the new session gets only the request and the brief, or that the status is read on the head commit.)
- not verified: The skill names the second way to start the author, the branch name, the evidence file, and the status `onus / verify` as the condition of the merge. (Check 4 is a text check on a rule about a merge on GitHub.)
- not covered: One real request in `onus-test`, run by an agent that can start no subagent, goes to a merged PR with a green gate and no stop for a person. (Needs a real run on GitHub.)
- not covered: The agent that ran `/onus` had to guess or stop at these places: (the five lines under "Why" tell of a past run, daiyanze/onus-test#61.)
