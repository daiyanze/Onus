Make the README of Onus look like the README of a popular open-source repository, in `README.md` and in `README.zh-CN.md`.

1. The top is centered: the name, a one-line tagline, and real badges only: the CI status of `.github/workflows/check.yml`, the version from `package.json`, and the runtimes Onus supports. No badge for a thing that is not there (Onus has no LICENSE file, no npm package and no star count to show).
2. Next, in at most 6 lines: the problem (an agent says "done" when it is not) and the answer (a script runs locked checks and writes the evidence).
3. A quick start that a reader can copy in 30 seconds: install the plugin, run `/onus "<request>"`, read the evidence. It shows a short example of real `onus verify` output.
4. A picture of how one request goes (a Mermaid diagram): author → `onus lock` → plan commit → writer → `onus verify` → evidence → PR.
5. A short table of features, each with the command that gives it: `lock`, `verify`, `run`, `ci`, `probe`, `status`, `examine`, the levels.
6. The long reference parts (each command, workflows, skills, setup, runtimes, what it does not do, the old method, versions, sources) stay, lower down, with a table of contents at the top.
7. The facts stay true: each claim is one that a file of this repository or an evidence file shows; the rows of `onus run` stay "not confirmed yet"; Breaker Delta is named only as the past of the method, with no new link; no hidden test content.
8. `README.md` stays at 220 lines at most. `README.zh-CN.md` says the same as `README.md`, in Chinese. Both stay in plain, short sentences.
