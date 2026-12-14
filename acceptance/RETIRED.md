# Retired checks

Locked checks that no longer hold for a good reason. `onus ci` does not run them. The owner merges each line.

- acceptance/report/7-draft-pass.mjs: the draft format changed in sprint report-facts (size of the work, What the checks prove); acceptance/report-facts/1-draft-facts.mjs holds the new format
- acceptance/report/8-draft-stuck.mjs: the draft format changed in sprint report-facts; acceptance/report-facts/1-draft-facts.mjs holds the new stuck draft
- acceptance/report/9-voided.mjs: the draft format changed in sprint report-facts (the facts line pins the old format)
- acceptance/report/10-check-ok.mjs: the draft format changed in sprint report-facts; acceptance/report-facts/3-body.mjs and 4-filler.mjs check a filled report of the new format
- acceptance/report/11-check-faults.mjs: the draft format changed in sprint report-facts; the faults of --check stay in scripts/onus.test.mjs and acceptance/report-facts/4-filler.mjs
