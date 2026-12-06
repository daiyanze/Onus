Plan `docs/plans/assurance-layer.md`, revision 11, part C, item 5, and the words for the new commands.

1. `.github/workflows/onus-verify.yml` gives its `setup` input to `onus ci` as `--setup`, and still runs it in the checkout first.
2. `onus-verify.yml` gets the inputs `probe` and `blocks` (each `false` by default) and a second job, `probe`, after `verify`. The job runs `onus probe --base <base>` (with `--blocks` when `blocks` is true, and with `--setup`). It can fail with no effect on the gate. It has its own time limit and writes the report to the job summary. The status `onus / verify` does not wait for it.
3. The caller of this repository, `.github/workflows/onus.yml`, sets `probe: true`. Its `setup` links the packages of the checkout when `ONUS_ROOT` is set, and installs them when it is not.
4. `README.md` and `AGENTS.md` name `onus probe`, `--blocks`, `onus ci --setup` and the file `scripts/onus-probe.mjs`. They stay short and in ASD-STE100 style.
