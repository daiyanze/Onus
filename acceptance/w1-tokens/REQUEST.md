The token roles of sprint W1 (plan revision 9, point 7):

7. Tokens: in `bench/lib/token-audit.mjs` a subagent whose first prompt
   names `writer.md` has the role `writer`; test this rule before the
   others. Only when a transcript has such a subagent is the main
   session `lead`; else it stays `writer`, so old transcripts give the
   same numbers. `onus tokens` prints a `Lead` row when it has tokens.

U2: the token roles, with tests for a transcript with a writer
subagent and for one with none.

Each new rule in a script has a test. `npm run check`, `npm test` and
`npm run test:bench` pass. No new dependency. Each locked check of each
earlier sprint must still pass. No change: `scripts/onus.mjs`.
