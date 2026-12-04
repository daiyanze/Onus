---
name: spec
description: Spec - the optional survey before a large project. An interview of at most 8 questions fixes the direction and the core problems, gives each of 10 areas a state, and writes acceptance/SPEC.md, which `onus spec` checks. Use before `/onus` when the work is more than 2 sprints, or when a person asks to settle the direction first.
---

# Spec: the survey before a large project

A small request goes to `/onus` with no spec. The survey is the one
place where the owner takes part. Its aim: say the direction and the
core problems, and leave the rest to the model. It is not a full
specification, and nothing is left unseen.

## Steps

1. **Read first.** Read the request, `AGENTS.md` and the code. Where
   the code has the answer, do not ask.
2. **Areas.** Give each of the 10 areas one state: `decided`,
   `left to the model` (with the default you will take), or `later`
   (with the sprint that settles it). The areas: users and scenes;
   scope and non-goals; data and state; outside services; surface
   (page, API, command line); failure and edge cases; security and
   permissions; speed and size; deploy and run; actions that cannot be
   undone.
3. **Ask.** Ask about an area only when all three hold: a wrong answer
   costs more than one sprint; the code or a prototype cannot answer;
   you are not sure of your default. One question at a time, each with
   the answer you recommend. At most 8 questions. Always ask one: is
   there a smaller way to solve the same problem? When the owner says
   "enough", each open area becomes `left to the model`.
4. **Write `acceptance/SPEC.md`**, 50 lines at most, with these five
   parts as `## ` headings, in this order:
   - `Direction`: 3 lines at most.
   - `Core problems`: 3 to 7, each a decision and its reason.
   - `Non-goals`.
   - `Done looks like`: 3 to 7 scenes. Each is one example with real
     values, and the path of its check, `acceptance/<sprint>/<n>-<name>`.
   - `Areas`: a table with a row for each area: the area, its state,
     and the default or the sprint.
5. **Scenes become checks.** For each scene, start the author of the
   skill `onus`; its check must fail now. A scene that cannot become a
   check is not clear: make it a question.
6. **Check.** Run `onus spec` until it passes. Show the owner the file.
   After the owner agrees, no person takes part in the run.
7. **Hand over.** Give `/onus` the first sprint: a thin path from end to
   end, a slice a user can see, the least sure thing early. Plan detail
   for the next sprint only.

## Not in the spec

Architecture, the data model, the detail of a sprint. A change to the
spec is a new revision, shown in the next sprint note.
