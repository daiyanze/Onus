# Blocked: one script of check 5

criterion: 5-other-scripts-through-link: `bench/review/report.mjs` runs `main` through a symbolic link, as the other scripts with this guard now do.
missing: a change to `bench/review/report.mjs`. The check `acceptance/a4-arms/17-legacy-and-review-stay.mjs` locks each byte of `bench/review/`, so a fix there breaks that sprint. The owner chose (chat, 2026-12-05) to keep `bench/review/` as it is and to accept a red CI for this check.
tried: the same real-path guard in `report.mjs` (passes check 5, fails a4-arms/17); keeping `bench/review/` frozen and fixing its other symptom in `bench/test/fake-bin/pi` (passes a4-arms/17 and the bench tests, fails check 5 for `report.mjs` only). `report.mjs` runs by hand from the checkout, where no link is in the path, so the effect is small.
