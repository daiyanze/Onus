# Evidence: n2-setup

**pass** · 6 of 6 checks pass · head 1a832aa · plan bddec0c · lock 483ae034f51d
2026-12-06T11:31:38.481Z · onus 0.16.0 · node v22.23.5 · runtime unknown · model unknown

## No check proves these

- not covered: Plan `docs/plans/assurance-layer.md`, revision 11, part C, items 1 and 6.
- not verified: `onus ci --setup "<command>"` runs the command in each clean copy that `onus ci` makes, before a check or a test runs in that copy. (Check 1 sees the setup before the checks; no copy runs project tests in this request, so no check sees the order before a test.)
- not verified: The new code is in a new file, `scripts/onus-probe.mjs`, and the `plugin` script of `package.json` puts that file in the plugin. (Check 5 sees the file, an import of it and the built plugin; it cannot see that all the new code is in that file.)
- not verified: Each new rule has a test in `scripts/`. (Check 6 sees a passing test file that imports onus-probe.mjs and names the setup; it cannot map each rule to a test.)

## Request

> Plan `docs/plans/assurance-layer.md`, revision 11, part C, items 1 and 6.
> 
> `onus ci --setup "<command>"` runs the command in each clean copy that `onus ci` makes, before a check or a test runs in that copy. The command runs with the variable `ONUS_ROOT`, the path of the repository, so that a project can link its installed packages into the copy and not install them again. If the setup fails, the sprint is `fail`, with a line that names the copy. A kept check (`--keep`) that needs an installed package (a package in the repository's `node_modules`, which git does not hold): `onus ci` with a `--setup` command that links `node_modules` passes it; with no `--setup`, the result is tamper, as today. The new code is in a new file, `scripts/onus-probe.mjs`, and the `plugin` script of `package.json` puts that file in the plugin. Each new rule has a test in `scripts/`. `scripts/onus.mjs` stays at 360 lines at most.

## Project tests: pass

`npm test`

## Passed

### 1-setup-in-each-copy.mjs: pass

Before, at the lock (1):
```
not met: the setup did not run in the copy /tmp/onus-plan-ypJ0QE; log: [{"kind":"check","dir":"/tmp/onus-n2-f23EPg"},{"kind":"check","dir":"/tmp/onus-plan-ypJ0QE"},{"kind":"check","dir":"/tmp/onus-n2-f23EPg"},{"kind":"check","dir":"/tmp/onus-plan-Ioq6Jg"}]
```
Now (0):
```
onus ci --setup ran the command in each of the 2 clean copies, before the checks ran there, and passed
```

### 2-onus-root.mjs: pass

Before, at the lock (1):
```
not met: the setup command did not run
```
Now (0):
```
the setup ran in the clean copy with ONUS_ROOT set to the repository (1 run)
```

### 3-setup-fails.mjs: pass

Before, at the lock (1):
```
not met: the setup command did not run (exit 0, "ci: pass, 1 sprint in this pull request: s1")
```
Now (0):
```
a setup that fails gives ci: s1: fail (exit 1) and the line "FAIL the setup failed in the copy /tmp/onus-plan-xbdtk3 (exit 3)" names the copy
```

### 4-kept-check-packages.mjs: pass

Before, at the lock (1):
```
not met: with --setup that links node_modules (ci: s1: tamper |   tamper: a kept check fails at the plan commit: 1-uses-foo.mjs | ci: tamper, 1 sprint in this pull request: s1): wanted exit 0 and a last line "ci: pass...", got exit 2 and "ci: tamper, 1 sprint in this pull request: s1"
```
Now (0):
```
a kept check that needs node_modules: onus ci with a --setup that links node_modules passes (exit 0); with no --setup it is tamper (exit 2)
```

### 5-probe-file-plugin.mjs: pass

Before, at the lock (1):
```
not met: no file scripts/onus-probe.mjs
```
Now (0):
```
scripts/onus-probe.mjs exists and onus-more.mjs imports it; onus.mjs has 358 lines (360 at most); the built plugin holds it and runs onus ci --setup
```

### 6-rule-tests.mjs: pass

Before, at the lock (1):
```
not met: no test file in scripts/ imports ./onus-probe.mjs
```
Now (0):
```
the tests in scripts/ pass (9 files), and onus-probe.test.mjs tests onus-probe.mjs and the setup
```
