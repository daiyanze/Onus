# Pictures, videos and traces

Read this only when an exhibit would carry a picture, a video or a trace.
Record: `docs/plans/visible-progress.md`, Design 6.

- **Where they come from.** Only from the verify skill's isolated instance,
  with seed data and seed credentials. Never from the owner's real account,
  real data, or a screen of anything outside the project.
- **What must not show.** Content from outside the project follows the
  verify skill's rule on what must not be printed. Crop or leave out a
  picture that shows a token, a key, a personal address or a real
  person's data.
- **Traces** (a Playwright trace holds network requests and responses,
  headers included): never posted on a public repository. On a private one,
  only after `scripts/attach.mjs` checks them for the project's secret names
  and token patterns, unpacking archives first, and refuses on a match.
- **How they are attached.** `scripts/attach.mjs <goal-slug> <file>...`
  pushes them to the orphan branch `onus-exhibits` with `[skip ci]` and
  prints one URL per file. Until `attach.mjs` exists in this folder, there is
  no picture: the exhibit uses text and Mermaid, and each visible change
  says `No screenshot yet`.
- **A picture is supporting evidence.** It comes after the main evidence on
  the same line, and only a `Look-only:` claim may rest on it alone.
