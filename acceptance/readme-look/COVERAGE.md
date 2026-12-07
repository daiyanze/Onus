# Coverage of readme-look

- not verified: Make the README of Onus look like the README of a popular open-source repository, in `README.md` and in `README.zh-CN.md`. (Checks 1 to 8 see the parts; only a person can judge the look. Check 1 saves a picture of each top in `$ONUS_PICTURES` when markdown-it and wkhtmltoimage are there.)
- not verified: Next, in at most 6 lines: the problem (an agent says "done" when it is not) and the answer (a script runs locked checks and writes the evidence). (Check 2 counts the lines and finds the words "done", "check", "evidence"; it cannot read that they state the problem and the answer.)
- not verified: A quick start that a reader can copy in 30 seconds: install the plugin, run `/onus "<request>"`, read the evidence. (Check 3 takes 45 lines at most as the limit; it cannot time a reader.)
- not verified: 4. A picture of how one request goes (a Mermaid diagram): author → `onus lock` → plan commit → writer → `onus verify` → evidence → PR. (Check 4 reads the block's nodes and arrows; it cannot see that GitHub draws it with no error.)
- not verified: The facts stay true: each claim is one that a file of this repository or an evidence file shows; (Check 7 proves the `onus verify` example against its evidence file, each link to a file, each `onus <command>` and each `npm run <script>`; it cannot read the other claims.)
- not verified: Breaker Delta is named only as the past of the method, with no new link; (Check 7 finds the name only in the section on the old method, and no link; it cannot read that the sentence speaks of the past.)
- not verified: no hidden test content. (Check 7 finds no HTML comment, hidden element, comment link definition or zero-width character; it cannot see visible text written only to satisfy a check.)
- not verified: `README.zh-CN.md` says the same as `README.md`, in Chinese. (Check 8 compares the parts, the links, the commands and the verify output; it cannot see that the sentences say the same.)
- not verified: Both stay in plain, short sentences. (Check 8 limits a sentence to 25 words, or 50 Han characters; it cannot judge that a sentence is plain.)
