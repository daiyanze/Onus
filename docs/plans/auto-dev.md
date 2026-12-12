# 方案：基于 Onus 的自动化开发（auto）

状态：方案已定（2026-12-12），按 1→7 顺序实现，每步一个 PR。基于 main 0.28.0（`scripts/onus.mjs` 547 行，4 个命令）。
原则：核心仍只有 lock/verify/ci/void；编排全部放在新 skill 里。凡是"必须守住"的规则由脚本或 GitHub 执行，prose 只负责"怎么做"。

## 总流程

```
需求/issue
 → 澄清（不清楚才问，一次问完）
 → 拆 sprint：每个 sprint 有 checks + COVERAGE.md（未覆盖项）
 → Grant 确认一次（全部 sprint 的检查清单一起看）→ lock + plan commit
 → 并行做（每个 sprint 一个 worktree）
 → verify 循环（脚本限次数/成本/时间，超限即停并报告）
 → PR → 审查（interrogate）→ 修红
 → 必需检查 onus/verify + node 全绿 → 按规则合并 → 总结报告
```

最小可用 = 第 1–4 步（门禁、循环+停止、拆分、PR 流程）。

## 新增的东西（一览）

| 类型 | 名称 | 作用 |
|---|---|---|
| skill | `auto` | 总编排：一个需求从头到尾 |
| skill | `split` | 澄清 + 拆 sprint + 写计划文件（内部调用 `checks`） |
| skill | `ship` | 开 PR、看 CI、修红、按规则合并、写报告 |
| 脚本 | `onus report <sprint> [--check <file>]` | 汇报骨架（事实已填）+ 格式/长度检查 |
| skill | `interrogate` | 从 pstack 移植：攻击已完成的 diff，发现转成新 check |
| 脚本 | `onus lock … --max-runs/--max-tokens/--max-minutes` | 上限写进 LOCK.json，锁后改不了 |
| 脚本 | `onus guard --hook`（PreToolUse） | plan commit 之前，拒绝写 `acceptance/` 以外的文件 |
| 脚本 | `onus ci --require-sprint` | `onus/*` 分支的 PR 必须带 sprint |
| 设置 | ruleset 必需检查 | `onus / verify`、`node`（Grant 手动点） |

技能数从 4 个变 8 个（脚本多 4 处），核心 skill `onus` 不变。

## 1. 门禁（#126、#375）

**设置（已定，Grant 做，一次）**：main ruleset 加 "Require status checks"：`onus / verify`、`node`。现在 ruleset 只有 deletion / non_fast_forward / pull_request，所以红灯也能合。
副作用：不走 /onus 的 PR（纯文档）ci 没有 sprint 也是 pass，不受影响；但删 sprint 的 PR（像 #422/#428）会红且无法合并，需要 Grant 临时绕过（ruleset bypass 名单只放 Grant）。

**脚本：先做后锁（#375 的 `late`）**。事后在 git 里检测不可靠：先在本地做完，再造一个只含 checks 的 plan commit 放在前面，历史看起来完全正常。所以改为**事前阻止 + 事后留痕**：

- `onus guard --hook`（PreToolUse，匹配 Edit/Write/MultiEdit/NotebookEdit）：在 `onus/<sprint>` 分支上、plan commit 还没出现时，目标路径不在 `acceptance/<sprint>/` 就 exit 2 拒绝。Bash 写文件拦不住（写在"限制"里）。
- `onus lock` 打印提示：plan commit 后立即 push（`auto` skill 规定必须 push）。`onus ci` 读 PR 的 push 记录（GitHub activity API），plan commit 不是第一次 push 的内容时，报告里写一行 `late`（只提示，不判失败）。
- fork PR 被跳过 = 成功，这个问题本仓库是私有单人，先不处理。

## 2. 循环 + 停止

已有：Stop hook 在 verify 不过时 exit 2 让 agent 继续；同一失败集合连续 5 次（`NO_PROGRESS`）判 blocked。缺的是**硬上限**。

**接口**：`onus lock <sprint> --tests "…" --max-runs 8 --max-tokens 3000000 --max-minutes 90`

- 三个值写进 LOCK.json（锁后改 = tamper，agent 不能自己放宽）。不给时默认 `runs 10 / minutes 120 / tokens 不限`（已定）。
- 计数：`runs` 用现有运行日志（`.git/onus-log.jsonl`）；`minutes` 从 plan commit 时间算；`tokens` 由 Stop hook 读 transcript 里每条 `usage` 累加（hook 输入已有 `transcript_path`）。
- 超限：hook 返回 0（放行停止），结果记为 `capped`，脚本自动写 `acceptance/<sprint>/BLOCKED.md`（`criterion: 上限` / `missing: 仍失败的 checks` / `tried: 次数、用时、token`）。verify 退出码沿用 3（blocked）。
- 无头运行（并行时）再叠一层 Claude Code 自带上限：`claude -p --max-turns N --max-budget-usd X`（需在本机确认这两个参数的当前名字）。

**停止条件（任一满足即停）**：pass；blocked（BLOCKED.md / 无进展 5 次）；capped；tamper 连续 2 次（说明 agent 在改 check，不再给机会）。停下后一定产出报告，不静默。

## 3. 拆 sprint（`split` skill）

输入：一段需求或 issue 号。输出：`.onus/<epic>.md`（计划文件，放在 `acceptance/` 外，因为 ci 把 `acceptance/` 下每个目录当 sprint）。

步骤：
1. **澄清**：列出会改变做法的不确定点。标准是上下文是否足够开始工作：不限问题数，每个带推荐答案，不够就再问，够了立即停；没有疑问就跳过并写"假设"。
2. **拆分**：每个 sprint = 一个可独立验收的行为变化，≤ 约 300 行改动；写依赖（`after: a`）和能否并行。
3. 每个 sprint 跑 `checks` skill：`REQUEST.md` + checks + `COVERAGE.md`。
4. 每个 sprint `onus lock <s> --confirm`，把所有清单合并成一条给 Grant。
5. Grant 回复一次 → 对每个 sprint 跑 `onus lock <s> --confirmed "<原话>"` → 各自 plan commit → push。

不需要改脚本（多 sprint 一次确认在 skill 里循环即可）。

计划文件格式：
```
# <epic>
需求：<原文>
假设：…
| sprint | 依赖 | 并行 | 状态 | PR |
| json-flag | – | 是 | locked | – |
```

## 4. PR 流程（`ship` skill）

- 开 PR：base = `sprint/<epic>`（多个 sprint 时）或 `main`（单个）。body = verify 报告 + COVERAGE 的 test/none 行 + void + 选择及理由。
- 看 CI：订阅 PR 事件，不轮询。红了：只改工作代码，每次修完重跑 `onus verify`；同一 PR 修 CI 最多 3 轮，之后停并报告。
- 合并规则（脚本/GitHub 保证，不靠 prose）：
  - 到 `sprint/<epic>`：必需检查全绿 → agent 开 auto-merge 自己合。
  - 到 `main`：本次需求的 PR 必需检查全绿后，agent 直接合并（Grant 已同意）。
- 合并后更新 `.onus/<epic>.md` 状态。

## 5. 并行 worktree（`auto` skill 内）

- 无依赖的 sprint 各开一个：`git worktree add ../<repo>-<sprint> -b onus/<sprint>`。
- 每个 worktree 一个独立会话（已定：`claude -p`，带上限参数），这样 Stop hook 和 guard hook 在每个会话里都生效；子 agent 方式拿不到这两个 hook（SubagentStop 不同）。
- 运行日志按 worktree 分开（`git rev-parse --git-path` 本来就是每个 worktree 一份），不用改脚本。
- 同时最多 3 个（默认，可调）。

## 6. 进度报告

- 每个 sprint 结束（pass/blocked/capped）在线程里发一行：`json-flag: pass，3/3 checks，2 次 verify，18 分钟`。
- 全部结束发总结：每个 sprint 的结果、PR、未覆盖项、停下的原因和下一步建议。
- 数据来源只用脚本输出（verify 报告、运行日志），不让模型自己估。格式见第 8 节。

## 7. 独立审查（`interrogate`）

- verify pass 之后、PR ready 之前，在无上下文的子 agent 里运行，输入只有 diff 和 REQUEST.md。
- 每条发现必须带可运行的复现；成立的发现 → `onus lock <s> --add <新 check>`（必须现在失败）→ 修 → verify。这样审查结果也被锁住，不是口头意见。
- 何时运行（已定）：每个 sprint 在 verify 通过之后、合并之前跑一次；只改文档或改动 <50 行时跳过。

## 8. 汇报模板（agent 写给人看的报告）

目的：人 30 秒读懂结果；防止模型啰嗦。原则：**事实由脚本填，agent 只填少数几格，长度由脚本检查。**

**接口**：`onus report <sprint>` 输出报告骨架，事实部分已填好（结果、checks、次数、用时、PR、COVERAGE 的 test/none 行、void）。agent 只填 `<…>` 格子。`onus report <sprint> --check <file>` 检查格式和长度，不合格 exit 1（`ship` 在发 PR 前必须跑通）。

**模板**（PR body、每个 sprint 的结果都用它）：

```
## <sprint>：pass | fail | blocked | capped
3/3 checks · verify 2 次 · 18 分钟 · PR #12        ← 脚本填

做了什么：<一句话，≤80 字>
没有 check 证明的：                                 ← 脚本从 COVERAGE.md 抄
- <requirement> | test test/x.test.mjs
选择：                                              ← 每条一行，≤3 条
- <选择>：<理由>
下一步：<一句话；pass 时写"无">
```

**BLOCKED / capped 时**（同时写进 BLOCKED.md）：

```
## <sprint>：blocked
卡在：<哪个 check / 哪条要求，一句话>
缺什么：<一句话>
试过：<≤3 条，每条一行>
需要你：<一个具体问题或决定>
```

**总结报告**（一个需求结束，`auto` 发到线程）：一张表，每个 sprint 一行（sprint | 结果 | PR | 一句话），下面最多 3 行"需要你做的"。

**脚本检查的规则**（`--check`）：
- 段落固定，顺序固定，不能加段。
- 自由文字的格子：一行，≤80 字（中文）/ ≤120 字符；列表格子 ≤3 条。
- 整份报告（不含脚本填的部分）≤15 行。
- 事实行必须和 `onus verify` 的输出一致（结果、数字），agent 改了就不合格。

**prose 规则**（写在 skill 里，脚本查不了）：只写看得见的结果，不写过程；不写"成功地""全面地"之类的形容；不重复脚本已经给的数字。

## 谁在什么时候批准

| 时机 | Grant 做什么 |
|---|---|
| 一次性 | ruleset 加必需检查 |
| 需求不清时 | 回答澄清问题（一次） |
| lock 前 | 看所有 sprint 的检查清单，回复一次 |
| 停下时 | 读报告，决定继续/改需求/放弃 |
| 合并到 main | 不需要（绿了就合） |

## 限制（写明，不假装解决）

- guard 拦不住通过 Bash 写文件；`late` 只能提示，不能证明。
- token 上限只算当前会话 transcript；子 agent 和 `claude -p` 要靠 `--max-budget-usd`。
- checks 与工作由同一会话写，仍可能共享错误；interrogate 部分缓解。

## 已定（Grant，2026-12-12）

- `late`：只提示，不判失败。
- 默认上限：runs 10 / 120 分钟 / token 不限。
- 合并到 main：本次需求的 PR 必需检查全绿后，agent 直接合并。
- 并行：每个 worktree 一个 `claude -p` 会话。
- 文档语言：方案用中文，实现时改为英文。
- 门禁：`onus / verify`、`node` 设为必需检查；删 sprint 的 PR 由 Grant 走 bypass。
- interrogate：每个 sprint 在 verify 通过之后、合并之前跑一次；只改文档或改动 <50 行时跳过。
- 汇报模板：按第 8 节，长度和格式由 `onus report --check` 强制。
