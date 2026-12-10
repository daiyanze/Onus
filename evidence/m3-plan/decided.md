# Decided for you: m3-plan

- docs/plans/assurance-layer.md:1577 | the choices go in evidence/<sprint>/decided.md | the writer may not write in acceptance/; evidence/ is outside the work state, so a new choice runs nothing again
- docs/plans/assurance-layer.md:1577 | one line holds three fields (the place, the choice, the reason) after "- ", with a bar between each two | a script cuts the line at each bar; the place points the reader to the line that shows the choice
- docs/plans/assurance-layer.md:1485 | the result is read from the evidence file, not the run log | a clone and the gate have no run log; the run log is read only for the "no progress" note
- docs/plans/assurance-layer.md:1514 | a fail, a missing evidence file or evidence of another state print one line and no page, exit 1 | the request gives four forms only, and a page on old evidence would mislead
- docs/plans/assurance-layer.md:1524 | "and N more" names the file that holds all lines of that part (git diff --stat for What changed) | the evidence file does not list the changed files
- docs/plans/assurance-layer.md:1551 | the sprint page shows the worst request's form as its result line, with the count of requests | it must make no line of its own
- docs/plans/assurance-layer.md:1537 | the code of brief goes in scripts/onus-more.mjs, 9 lines at most in onus.mjs | onus.mjs has 351 of 360 lines
