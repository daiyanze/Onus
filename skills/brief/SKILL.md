---
name: brief
description: An interview before the task, like a counselor's, one question at a time, that turns a request into a checked brief with breadth (the problems it could be, neighbour fields, blind spots) and depth (the expert method, the raw material, the evidence). The person starts it with /brief, and runs it again to polish the same brief; it hands off to /onus, /split or /auto.
disable-model-invocation: true
---

# Brief: understand the goal before the task

Adapted from pstack's in-your-own-words, reframe and sharpen skills (MIT, Lauren Tan); the license is in `LICENSE`.

A request is short, and the person knows more than it says. A wall of questions gets short answers.
This skill is an interview: you listen, say back what you heard, and ask one thing at a time. The
brief file holds the result, and a script says when it is complete. `onus` is the command of the
onus skill (`node scripts/onus.mjs`, or `node <plugin>/scripts/onus.mjs`). There is no limit on the
number of questions or rounds: ask until the brief is as wide and as deep as the task needs, and
stop when the person says it is enough. Use the web to confirm a term or a neighbour field; cut a
source that you cannot open. No subagent.

## 1. Read first, ask nothing

Run `onus brief <name>` (a short name, lower case). It writes `.onus/<name>.brief.md` with the
sections. Write the person's words, word for word, under Request. Then read the code, the issue and
the docs that the request names. Fill each line that you can infer, and end it with `[inferred]`.
Ask only what only the person can answer.

## 2. Interview

Each message has two parts and no more: restate the last answer in one sentence, in your own words
("You mean ..., right?"); then ask one question, with one "?", and your recommended answer when you
have one. After each answer, update the brief: the log under Interview (`Q<n>: ...`, `A<n>: ...`),
and each line that the answer fills, with its source at the end: `(A3)` or `(A1, A3)`.

Go from the open section that changes the most: first Goal, Done when, Evidence, Must not change.
Then go wide and deep. Ask breadth and depth as questions, not as a list:

- **Breadth.** Problem shapes: "This could be <A> or <B>; the sign of <A> is <x>. Which is it?"
  Terms: "In <field> this is called <term>: <one sentence>. Is that what you mean?" Neighbour fields:
  "<field> solved the same shape of problem with <method>; it breaks where <y>. Does it fit?" Blind
  spots: "You did not mention <z>. Does it matter here?"
- **Depth.** Expert method: "A top expert would <do what> with <method or tool>, which you did not ask
  for. Do you want it?" Raw material: "An expert would start from <logs, data, code, users>, not from
  <summary>. Do you have it?" Evidence: "What, other than me or you, shows that it is right?"

Write each term as `<term>: <meaning> → <what it adds>`: a check, a method or an edge case that the
term brings to the task (idempotent → "run it twice, same output"). A term that adds nothing is cut.
Keep only the terms, fields and methods that the person confirms. Do not invent a source.
Ask one counter question, and mark it `[counter]` in the log: "What happens if we do not do it?" or
"Where is this most likely wrong?"
A choice that an experiment can settle is not a question: write it under Choices as "prototype,
then choose" `[inferred]`. Ask only the choices of product or taste.

## 3. Evidence

Each Evidence line is concrete: a command or a file in backticks, a URL, or `person: <who> <does
what>`. Not "it works", "正常" or "as expected". These lines become the checks of the task.

## 4. Summary and confirmation

Show a short summary: the goal, done when, the breadth, the depth, the main evidence, and what stays
`[inferred]`. Then ask the least sure item alone. After the answer, write under Confirmed
`- words: <the person's words>` and `- next: /onus | /split | /auto`. Run `onus brief --check <file>`
until it exits 0. Each line it prints is one gap: ask about it, or correct the brief.

## 5. Hand off

`onus brief <name> --prompt` prints the task prompt from the brief, with no source marks. Show it
to the person. Recommend one next step and write it under `next:`:

- `/onus`: one change of about 300 lines or less. Copy the brief to `acceptance/<sprint>/BRIEF.md`
  before the lock; the lock refuses an incomplete brief.
- `/split`: larger work. Split reads the brief and asks only what it leaves open.
- `/auto`: larger work that the person wants done to the merge with one confirmation.

The person starts the next step. This skill writes no check and no code.

## 6. Another round

The person can polish the same brief again and again. `/brief` with the same name starts the next
round: run `onus brief <name>`. It keeps the last words as `- round <n>:` and adds `--- round <n+1> ---`
to the Interview. Show the prompt (`onus brief <name> --prompt`). The first question of the round
asks what is not right yet; add your own view of the weakest part (the most `[inferred]`, the least
concrete evidence, the thinnest breadth or depth). Interview as in step 2; the numbers go on. In the
summary, say what changed since the last round. Get new words under Confirmed, and run
`onus brief --check <file>` until it exits 0.

The rounds go on until the person says the prompt is the best. After the plan commit, a locked
`acceptance/<sprint>/BRIEF.md` does not change: a new round then goes to a new sprint.
