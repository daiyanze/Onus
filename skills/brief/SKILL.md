---
name: brief
description: An interview before the task, like a counselor's, one question at a time, that turns a request into a checked brief with the goal, the expert words and method, and the evidence that shows the result is right. The person starts it with /brief; it hands off to /onus, /split or /auto.
disable-model-invocation: true
---

# Brief: understand the goal before the task

Adapted from pstack's in-your-own-words, reframe and sharpen skills (MIT, Lauren Tan); the license is in `LICENSE`.

A request is short, and the person knows more than it says. A wall of questions gets short answers.
This skill is an interview: you listen, say back what you heard, and ask one thing at a time. The
brief file holds the result, and a script says when it is complete. `onus` is the command of the
onus skill (`node scripts/onus.mjs`, or `node <plugin>/scripts/onus.mjs`).

Keep it cheap: no web and no subagent by default. Use the web only when the person asks for sources.

## 1. Read first, ask nothing

Run `onus brief <name>` (a short name, lower case). It writes `.onus/<name>.brief.md` with the
sections. Write the person's words, word for word, under Request. Then read the code, the issue and
the docs that the request names. Fill each line that you can infer, and end it with `[inferred]`.
Ask only what only the person can answer.

## 2. Interview

Each message has two parts and no more:

1. Restate the last answer in one sentence, in your own words ("You mean ..., right?").
2. Ask one question, with one "?". Give your recommended answer when you have one.

The next question is for the most important open section, in this order: Goal, Done when, Evidence,
Must not change, Expert method and Raw material, Choices. A section is open when it is empty or holds
only `[inferred]` lines that change what the person gets.

Ask the terms and the expert method as questions, not as a list:

- a term: "In <field> this is called <term>: <one sentence>. Is that what you mean?"
- a neighbour field: "<field> solved the same shape of problem with <method>. Does it fit here?"
- the expert method: "An expert would start from <raw material>, not from <summary>. Do you have it?"
- the evidence: "What, other than me or you, would show that the result is right?"

Keep only the terms and methods that the person confirms. Do not invent a source.

Ask one counter question, and mark it `[counter]` in the log: "What happens if we do not do it?" or
"Where is this most likely wrong?"

After each answer, update the brief: the log under Interview (`Q<n>: ...` and `A<n>: ...`), and each
line that the answer fills, with its source at the end: `(A3)` or `(A1, A3)`.

A choice that an experiment can settle is not a question: write it under Choices as "prototype,
then choose" `[inferred]`. Ask only the choices of product or taste.

Stop at at most 10 questions. What is still open stays `[inferred]`, and you say so in the summary.

## 3. Evidence

Each Evidence line is concrete: a command or a file in backticks, a URL, or `person: <who> <does
what>`. Not "it works", "正常" or "as expected". These lines become the checks of the task.

## 4. Summary and confirmation

Show a summary of at most 5 lines: the goal, done when, the main evidence, and what stays
`[inferred]`. Then ask the least sure item alone, as one question. After the answer, write under
Confirmed:

```
- words: <the person's words that confirm it>
- next: /onus | /split | /auto
```

Run `onus brief --check <file>` until it exits 0. Each line it prints is one gap: ask about it, or
correct the brief. Do not hand off a brief that fails.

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
to the Interview. Then:

1. Show the prompt (`onus brief <name> --prompt`). The first question of the round asks what is not
   right yet. Add your own view: the weakest section (most `[inferred]`, least concrete evidence).
2. Interview as in step 2. The numbers go on (Q7, Q8, ...); at most 10 questions in each round.
3. In the summary, say in at most 3 lines what changed since the last round.
4. Get new words under Confirmed, and run `onus brief --check <file>` until it exits 0.

The rounds go on until the person says the prompt is the best. After the plan commit, a locked
`acceptance/<sprint>/BRIEF.md` does not change: a new round then goes to a new sprint.
