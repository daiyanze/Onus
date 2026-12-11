Issue #404: n2-setup/3 fails on macOS: /var against /private/var. Base branch: main.

The owner chose (chat, 2026-12-10): change the core. `onus ci` names the copy of the plan commit by its real path (`realpathSync`), so that a line that names the copy gives the same path as `pwd` in that copy. On macOS `/var` is a link to `/private/var`; the copy is made under `os.tmpdir()`, which gives `/var/...`. The locked check `acceptance/n2-setup/3-setup-fails.mjs` stays as it is and then passes on macOS.

Also:
- Each place where the core names a copy that it made under the temp folder (`onus ci --setup`, `onus probe`) gives the real path.
- The new rule has a test in `scripts/`. No check runs the whole test command. `npm run check` and `npm test` pass. `scripts/onus.mjs` stays at 360 lines or fewer. No new skill, no new dependency.
