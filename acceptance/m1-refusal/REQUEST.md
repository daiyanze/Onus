Build issue #349 of daiyanze/Onus: plan revision 12, part B, item 7 (`docs/plans/assurance-layer.md`).

7. Not a failure. In the plan proof of `onus ci`, a check whose run `refusal` names (a timeout, a check that cannot start, a signal, exit 0 with no output) proves nothing. The sprint is `fail`, with a line that names the check and the reason. It is not tamper and it is not a proof. This holds for a kept check too. In `onus probe`, a unit depends on a check only when a check ends by itself with an exit code that is not 0. A unit with no such check, and with a run that `refusal` names, is listed apart: "not known", with the check and the reason. A check that fails because the unit took away a file that it imports still counts as a check that depends: no script can tell the two apart.

Show it in a fixture repository: a check that ends by a timeout in the copy of the plan commit: `onus ci` gives `fail` with the check and the reason, and no tamper line. `onus probe` with a unit whose only check ends by a timeout: the unit is under "not known", and not under the files that a check depends on. `scripts/onus.mjs` stays at 360 lines or fewer.

No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it.
