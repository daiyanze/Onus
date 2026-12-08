Build issue #350 of daiyanze/Onus: plan revision 12, part B, item 8 (`docs/plans/assurance-layer.md`).

8. The base. `onus ci` gives its base to `onus verify` when the pull request touches one sprint and no more. The rule "work before the plan commit" then holds in the gate, with three limits: it says nothing when the plan commit is in the base; it says nothing for a pull request that touches two sprints or more; a file counts only when its content at the commit before the plan commit is not its content at the base (an earlier sprint that was merged as one commit). The header of `.github/workflows/onus-verify.yml` is made true to this.

Show it, four cases of `onus ci` in fixture repositories: one sprint, with a work commit before the plan commit: tamper, "work before the plan commit". Two sprints in the pull request: no such line. The plan commit in the base already, with a workflow file in the plan commit: no such line. An earlier sprint that is in the base as one squashed commit: no such line. `scripts/onus.mjs` stays at 360 lines or fewer.

No check of this request runs the whole test command of the project (`npm test`): `--tests "npm test"` of the lock runs it.
