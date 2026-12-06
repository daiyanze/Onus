# Evidence: n2-gate

**pass** · 5 of 5 checks pass · head a21e7c0 · plan 37bc028 · lock aae20ae152e0
2026-12-06T13:54:42.282Z · onus 0.16.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not covered: Plan `docs/plans/assurance-layer.md`, revision 11, part C, item 5, and the words for the new commands.
- not verified: 1. `.github/workflows/onus-verify.yml` gives its `setup` input to `onus ci` as `--setup`, and still runs it in the checkout first. (It holds at the head already, so no check can fail on it now. Check 3 runs the steps of the job verify from the file and sees both, as a guard; no check can run GitHub Actions.)
- not verified: 2. `onus-verify.yml` gets the inputs `probe` and `blocks` (each `false` by default) and a second job, `probe`, after `verify`. (Checks 1 and 2 read the workflow file and run its steps' scripts with the expressions evaluated by the check; no check can run GitHub Actions.)
- not verified: The job runs `onus probe --base <base>` (with `--blocks` when `blocks` is true, and with `--setup`). (Check 2 runs the steps' scripts with a recorded `node`, not the real `onus probe` on the runner.)
- not verified: It can fail with no effect on the gate. (Check 3 sees that no job needs `probe` and that `verify` reads nothing of it; no check sees the statuses on GitHub.)
- not verified: It has its own time limit and writes the report to the job summary. (Check 3 reads `timeout-minutes`; check 2 sees the report in the file `GITHUB_STEP_SUMMARY` of the emulated run, not on GitHub.)
- not verified: The status `onus / verify` does not wait for it. (Check 3 reads the `needs` of each job; no check sees the statuses on GitHub.)
- not verified: The caller of this repository, `.github/workflows/onus.yml`, sets `probe: true`. (Check 4 reads the file; no check can run GitHub Actions.)
- not verified: Its `setup` links the packages of the checkout when `ONUS_ROOT` is set, and installs them when it is not. (Check 4 runs the command; the package manager is recorded and not run, as there is no network.)
- not verified: They stay short and in ASD-STE100 style. (Check 5 sees a line limit and sentences of 25 words at most; only a person can judge the style.)

## Request

> Plan `docs/plans/assurance-layer.md`, revision 11, part C, item 5, and the words for the new commands.
> 
> 1. `.github/workflows/onus-verify.yml` gives its `setup` input to `onus ci` as `--setup`, and still runs it in the checkout first.
> 2. `onus-verify.yml` gets the inputs `probe` and `blocks` (each `false` by default) and a second job, `probe`, after `verify`. The job runs `onus probe --base <base>` (with `--blocks` when `blocks` is true, and with `--setup`). It can fail with no effect on the gate. It has its own time limit and writes the report to the job summary. The status `onus / verify` does not wait for it.
> 3. The caller of this repository, `.github/workflows/onus.yml`, sets `probe: true`. Its `setup` links the packages of the checkout when `ONUS_ROOT` is set, and installs them when it is not.
> 4. `README.md` and `AGENTS.md` name `onus probe`, `--blocks`, `onus ci --setup` and the file `scripts/onus-probe.mjs`. They stay short and in ASD-STE100 style.

## Project tests: pass

`npm test`

## Passed

### 1-inputs-off.mjs: pass

Before, at the lock (1):
```
not met: onus-verify.yml has no workflow_call input probe; the inputs are: onus-repository, onus-ref, require-sprint, setup
```
Now (0):
```
onus-verify.yml has the boolean inputs probe and blocks, false by default: with neither, the job probe does not run; with probe: true alone it runs onus probe --base origin/main with no --blocks
```

### 2-probe-job.mjs: pass

Before, at the lock (1):
```
not met: onus-verify.yml has no job probe; the jobs are: verify
```
Now (0):
```
the job probe of onus-verify.yml needs verify and runs onus probe --base origin/sprint/zz9, with --blocks only when blocks is true and --setup only with a setup input, and writes the report to the job summary
```

### 3-gate-apart.mjs: pass

Before, at the lock (1):
```
not met: onus-verify.yml has no job probe
```
Now (0):
```
the job probe has its own time limit (30 minutes), no job needs it, the job verify does not depend on it, and verify still runs the setup in the checkout first and gives it to onus ci as --setup
```

### 4-caller.mjs: pass

Before, at the lock (1):
```
not met: onus.yml does not set probe: true (probe: null)
```
Now (0):
```
onus.yml sets probe: true; its setup links the packages of ONUS_ROOT (no install) when ONUS_ROOT is set and installs them (npm install --ignore-scripts --no-audit --no-fund) when it is not, and the job probe gives it to onus probe as --setup
```

### 5-docs.mjs: pass

Before, at the lock (1):
```
not met: README.md does not name `onus probe`, `--blocks`, `scripts/onus-probe.mjs`
```
Now (0):
```
README.md and AGENTS.md each name onus probe, --blocks, onus ci --setup and scripts/onus-probe.mjs, stay at 240 and 72 lines at most, and each such sentence has 25 words at most
```
