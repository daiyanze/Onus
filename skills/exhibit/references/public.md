# Exhibits on a public repository

Read this only when the repository is public (`gh api repos/<o>/<r> --jq
.private` prints `false`). Record: `docs/plans/visible-progress.md`,
Design 2 and 6.

- **The progress issue is a message to people.** A session `/exhibit` does
  not open one; it comments only on a progress issue that already exists.
  `docket` asks before its loop whether to open one, and an unattended run
  opens none (`docket`, `references/exhibits.md`).
- **No pictures pushed** to `onus-exhibits` unless the owner said yes in
  this session; **never a trace**.
- **Say it is public.** The page's bottom-line sentences say the exhibit is
  on a public repository.
- **Without a progress issue** the exhibit is the saved file in
  `.runs/exhibits/` and the printed page; a sprint's exhibit also becomes the
  body of the sprint's PR (`docket`, `references/exhibits.md`).
