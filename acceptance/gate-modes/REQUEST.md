Grant (2026-12-15): "按顺序来" — build Onus #457 now (after #458). The issue:

Record how each commit was verified, "none" included, so unverified work can be queried; and let the gate run in off / observe / enforce so a new rule can be watched before it blocks.

- `onus ci` lists each commit of the pull request with how it was verified: the sprint that covers it and its result, a plan commit, or `none`.
- Gate mode input on `onus-verify.yml` and a flag on `onus ci`: `off`, `observe` (run, write the would-block result to the job summary, exit 0), `enforce` (today).
- The anti-stuck rule of the blog (let the commit through after 2 blocks) is not wanted: the caps and BLOCKED.md of Onus end the loop.
- Cost: pure script, about 0 model tokens.
