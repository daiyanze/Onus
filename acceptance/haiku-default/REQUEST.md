Grant (2026-12-14) chose "按推荐全做": the auto workers use Haiku by default, and the README recommends Haiku with Onus.
Data (onus-test L3, 2026-12-14): Haiku+Onus passed 14/14 (A02 T3 A08 x2, hard set T3 A05 A09 A11 x2), 0 false done, at $0.047-0.059 a trial; Sonnet without Onus $0.20-0.23, Sonnet+Onus $0.33-0.35. The locked checks and the script decide pass, so a cheaper model that does the work is held to the same proof.
(1) skills/auto: the worker command has `--model haiku`; the person can change the model like the mode and the budget. The orchestrator (split, the checks, the lock) keeps its own model.
(2) README: a short "Cost" note: run the work with Haiku (`claude --model haiku`, or the auto workers), with the numbers above and the limit that these tasks did not make plain Haiku fail.
