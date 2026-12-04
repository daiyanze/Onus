# Coverage of a3-tokens

- not covered: `onus tokens <sprint> <transcript.jsonl>...` (no tokens of its own) prints a Markdown table for one sprint: a row for the writer, the author, cross-examination, the gate, and rework. (The table and its rows are checked; that the command makes no model call is not.)
- not covered: Each row has the weighted tokens, the share, and what the part bought. (The weighted tokens are checked, and what the author and the gate bought; the share is not, and what the writer, cross-examination and rework bought is not.)
- not covered: A part with tokens and nothing bought is marked `waste?`. (Only the other side is checked: the author with four locked checks is not marked.)
- not verified: It reads Claude Code transcripts with `bench/lib/token-audit.mjs`, and the lock and the run log of the sprint. (The figures are the ones that file gives, one model call on two lines counted once; that the command uses the file is not checked.)
- not verified: Writer: the main session. (The check takes 3800, the whole main session, or 2000, the main session less the rework: the request does not say which.)
- not verified: Bought: author, the count of locked checks; gate, 0 tokens, the count of runs of `verify` that did not pass and the count that were tamper; rework, the tokens after the first failed fix. (For the runs that did not pass the check takes 3, or 5 with the tamper runs: the request does not say which.)
