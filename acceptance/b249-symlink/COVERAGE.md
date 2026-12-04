# Coverage: b249-symlink

Checks 1, 2, 5 and 6 make their own symbolic link to a real temporary
directory, so they show the bug on Linux too. Check 3 sets TMPDIR to such a
link. The reported symptom, "no output, exit 0", is in the failing output of
checks 1, 2, 5 and 6.

- not covered: When it does not run `main`, it does not exit 0 silently: no check makes a case where the script is run but `main` does not run (for example a path that does not resolve) and asks for a message; the checks only prove that `main` runs through a link.
- not verified: The Stop hook then lets the agent stop: check 2 runs `onus verify --hook` through a link and reads its exit code; it does not run Claude Code's Stop hook itself.
- not covered: Compare real paths, for example `realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)`: the checks prove the behaviour, not the form of the fix.
- not covered: Do the same check for any other script with this guard: check 5 covers the four bench CLIs and check 6 the t1-hard seed that have the guard now; a script that gets the guard later is not checked.
- not covered: The pilot is paused until this is fixed or the work-around is accepted: a status of the bench pilot (#169), not a behaviour.
