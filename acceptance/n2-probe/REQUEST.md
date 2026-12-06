Plan `docs/plans/assurance-layer.md`, revision 11, part C, item 3: `onus probe`.

The forms are `onus probe <sprint>` and `onus probe --base <ref>` (each sprint that the diff from `<ref>` touches), with `--setup` as in `onus ci`. For a sprint that passes, in a copy of the head:
1. The work of the sprint is the diff from its plan commit (the commit that adds its `LOCK.json`) to the commit that first holds its evidence file, with no `acceptance/`, `evidence/` and `notes/`.
2. One file at a time goes back to the plan commit. A new file is removed.
3. The locked checks of the sprint run, quick ones first, up to the first one that fails.
4. The file comes back.

The report gives the count and the paths of the files that no check depends on. The probe runs no project tests. It changes no result and no file of the repository. Its exit is 0. The code is in `scripts/onus-probe.mjs`. Each new rule has a test in `scripts/`. `scripts/onus.mjs` stays at 360 lines at most.
