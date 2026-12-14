Grant (2026-12-14, Onus project thread "设计 Onus 任务前的讨论流程"):

"我想继续追加一些 skill 来增强我的工作流 ... /in-your-own-word -> 来让 agent 讨论问题，理解我们的目标
然后用 /reframe 来生成讨论出来的结果，补上领域里专家常用的术语，把描述重写一遍
最后使用 /sharpen 来生成具体的内容，弄清楚专家的做事方式，从哪入手，用什么方法和工具，把任务往深里探究 ...
我觉得我们可以参照这个做一个我觉得更好的流程"
"brief 这里不能做成像心理咨询师那样的访谈吗？三段个停一次这个好像很难有约束力"
"再次提供解决方案，需要最佳方案" -> final plan -> "做"

The agreed final plan (/brief, an interview before the task):
0. Read the code, issue and docs first, with no question; fill what can be inferred and mark it [inferred].
1. Interview: each message restates the person's last answer in one sentence and asks ONE question. The next
   question is for the most important open section, in this order: goal, done when, evidence, must not change,
   expert method and raw material, choices. Terms and the expert method are asked as questions ("in field X
   this is called Y, is that it?"). One counter question is required ("what if we do not do it / where is it
   most likely wrong"). At most 10 questions; what is left is [inferred].
2. Wrap-up: a summary of at most 5 lines, the least sure item asked alone, the person's words written down.
3. Handoff: recommend /onus, /split or /auto. checks turns Evidence into checks; split's clarify asks only
   what the brief leaves open.
File .onus/<name>.brief.md: fixed sections and an interview log (Q1/A1...). Each line cites its answer (A3) or
is [inferred].
Script `onus brief --check <file>` exits 1 when: a section is missing or empty; a line cites no answer and is
not [inferred], or cites an answer that does not exist; an Evidence line is not concrete (a command, file, URL
or person) or uses a vague word ("正常", "能用", ...); there is no counter question or no confirmed words.
checks, split and onus step 2 run it first when there is a brief. Cheap: no web and no subagent by default.
Not enforced by a script: one question per message (checked after, from the log). The effect is measured
later with onus-test (hidden-requirement set, with and without a brief), in a separate PR.
Changes: new skills/brief/ (pstack MIT notice and LICENSE), `brief --check` and tests in the script,
one line each in checks, split, onus step 2, README and AGENTS.
