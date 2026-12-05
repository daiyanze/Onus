# Workflow: <name>

Copy this file to `.onus/workflows/<name>.md` in your project. Keep the
five parts in this order, 40 lines at most. `onus workflow <file>`
checks it.

## When

One or two lines: the kind of request this workflow is for.

## Proof

What must be true before and after. Say when a check must fail: a
proof that cannot fail before the work proves nothing.

## Steps

1. The author writes the checks. Say what each must show.
2. `onus lock <sprint>`, then the plan commit.
3. The work, one unit at a time. Each unit ends in a check.
4. `onus verify <sprint>`, then the evidence and the PR.

## Note

What the PR body must say for this kind of work.

## Reply

- The result line of `onus verify`. It is always the first line.
- The link to the PR.
- Up to 4 more lines for the chat: 6 at most. `Note` is for the PR.
