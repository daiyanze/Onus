# Coverage of p2-reply

- not verified: A workflow has a fifth part, `Reply`, after `Note`: the lines of the final report in the chat, 6 lines at most, the result line of `onus verify` first. (Checks 1 to 3 see `onus workflow` hold the form of the part; no check sees a final report in a chat.)
- not verified: `Note` stays: it is for the PR body. (Checks 1 and 2 see that a workflow with no `Note` is refused and that each shipped `Note` has text; they cannot see that a PR body follows it.)
- not verified: `onus workflow <file>` refuses a workflow with no `Reply`, a `Reply` of more than 6 lines, or a `Reply` that does not start with the result. (Check 3 uses a Reply of one line for each list item, with no line before the list; the result line is a line that names the result of `onus verify`. It does not fix how a wrapped line or a line before the list counts.)
- not verified: Step 8 of `skills/onus/SKILL.md` reports with the `Reply` part of the workflow. (Check 4 reads the text of step 8; it cannot see an agent report.)
- not verified: Each new rule in a script has a test. (Check 5 sees at least one passing test with "Reply" in its name; it cannot see that each of the three rules has its own test.)
- not verified: `scripts/onus.mjs` stays at 360 lines at most; new code goes to `scripts/onus-more.mjs`. (Check 5 counts the lines and looks for the word `Reply` in the two scripts; it cannot see that no other new code went elsewhere.)
- not verified: No new skill, no new dependency. (Check 5 compares the skill folders and the `package.json` dependency lists with a copy taken before the work; it does not look at imports.)
