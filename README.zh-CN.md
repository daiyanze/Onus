# Onus

[English](README.md)

**举证责任在 agent。** Onus 给 coding agent 加一件事：举证。agent 不能自己说“做完了”，每条验收标准由脚本运行，并写下证据。三个 Agent Skill、一个无依赖的脚本、一个 GitHub workflow。Claude Code、Codex 和 Pi 读的是同一套文件。

哪些试过、哪些没试过，见 [VALIDATION.md](VALIDATION.md)，以及 [`evidence/`](evidence) 里每个文件的开头几行。方案在 [`docs/plans/assurance-layer.md`](docs/plans/assurance-layer.md)。

## 唯一的功能

每条保证都由脚本守住，不靠提示词，也没有模型来判定结果。

| # | 保证 | 由谁守住 |
| --- | --- | --- |
| 1 | 检查在开工前就存在，并且那时是失败的 | `onus lock` 运行每条检查，拒绝当下就通过的；`onus ci` 在 plan commit 处再跑一遍 |
| 2 | 检查在开工后不会变 | lock 记下每个文件的哈希，历史中每一版 lock 都必须延续上一版；改动即 tamper |
| 3 | 检查没通过，运行不会结束 | `onus run` 带着没通过的部分重新启动 agent |
| 4 | 证据就是实际运行的结果 | `onus verify` 写证据；CI 在 PR 上再跑一遍 |

## 快速开始

需要：一个 GitHub 仓库、`git`、Node 22、一个 coding agent。

**1. 安装插件。**

- **Claude Code：** `/plugin install onus --marketplace daiyanze/onus`。出题人和 writer 用具名的 subagent 类型启动（例如 `general-purpose`），不要用 fork：fork 会拿到 lead 的整段对话（已测量，W1）。
- **Claude（Cowork）：** 把 `daiyanze/Onus` 加为插件市场，或上传 `onus.plugin`（用 `npm run plugin` 构建）。
- **其他 runtime：** 把 `skills/`、`scripts/` 和 `hooks/` 复制进项目。

**2. 给一个需求。**

```text
/onus 给 export 命令加一个 --json 参数
```

全程无人参与。结果是一个 PR，提交里带着 `evidence/<sprint>.md`。先读证据的开头几行：那里写着没有检查能证明的事。

**3. 加上门禁**（见下面“设置”），让 CI 在 agent 改不到的地方再证明一遍。

## 一个需求怎么走

1. **出题。** 一个不带 writer 上下文的 subagent（出题人）为每条标准写一条可运行的检查，放在 `acceptance/<sprint>/`；没有检查能证明的句子写进 `COVERAGE.md`。
2. **锁定。** `onus lock <sprint>` 运行每条检查，拒绝当下就通过的，并保存每条的失败输出。检查和 lock 在开工前单独提交一次，这就是 plan commit。
3. **实现。** 主会话（lead）启动一个 writer：一个以 `skills/onus/writer.md` 为说明、只拿到路径的 subagent。writer 干活，反复运行 `onus verify` 直到通过，开 PR，最多回报 3 行。它不能改检查。lead 再运行一次 `onus verify`，然后合并。
4. **验证。** `onus verify <sprint>` 运行锁定的检查和项目测试，写出 `evidence/<sprint>.md`：先是没有检查能证明的事，然后是每条检查开工前和现在的运行结果。
5. **交付。** 一个 PR。`onus ci` 在 CI 里全部重跑，给出一个状态 `onus / verify`。

改了检查、删了项目测试、新加了 `skip`、检查没有任何输出、缺证据文件：每一种都会让运行失败。

## 命令

`onus` 就是 `node scripts/onus.mjs`。

| 命令 | 作用 |
| --- | --- |
| `onus lock <sprint>` | 锁定检查，每条当下必须失败，且须自行结束并给出退出码（超时、信号、无法启动、退出码 0 却无输出，均被拒绝）。`--tests` 在锁定时运行一次测试，结果存入锁（`testsAtLock`）。参数：`--tests`、`--no-tests`、`--add`、`--symptom`、`--removes`、`--approach`。`--keep <file>`：当下就通过的行为检查，仅限 `refactor` approach。`--workflow <name>`：没有合适的 workflow 时项目自建的 `.onus/workflows/<name>.md`，plan commit 必须包含它 |
| `onus verify <sprint>` | 运行检查并写证据。退出码 0 通过、1 失败、2 tamper、3 blocked。`--hook` 用于 Stop hook |
| `onus run <sprint>` | agent 外面的循环：启动、验证、续接，直到通过或 blocked |
| `onus ci --base <ref>` | PR 的门禁：它触及的每个 sprint、plan commit、sprint 说明。`--setup "<command>"` 在每个干净副本中运行该命令，`ONUS_ROOT` 为仓库路径（例如 `ln -s "$ONUS_ROOT/node_modules" node_modules`） |
| `onus tokens <sprint> <files>` | 每部分花了多少 token、买到了什么（Claude Code 的会话记录） |
| `onus note <file>` | 检查 sprint 说明：40 行以内、各部分齐全、证据文件存在 |
| `onus spec` | 检查 `acceptance/SPEC.md`，即 spec 调查的结果 |
| `onus workflow <file>` | 检查一个工作流文件：五个部分、一个会失败的证明、最多 6 行的 `Reply` |

## 工作流

工作流是对某一类工作的固定主张。步骤都是那五步，不同的是证明方式。每个工作流是 [`skills/onus/workflows/`](skills/onus/workflows) 里一个不超过 40 行的文件。

| 工作流 | 什么时候用 | 证明 |
| --- | --- | --- |
| `feature`（默认） | 新行为 | 每条检查之前失败、之后通过 |
| `bugfix` | 报告的缺陷 | 修复前有一条检查以报告的症状失败 |
| `examine` | 评判一个 PR 或一段 diff | 每个发现都是一条在那份代码上会失败的检查 |
| `sprint` | 一个 PR 装不下的工作 | 每个 sprint 一个 PR 和一份说明，由所有者合并 |

项目可以照着 `TEMPLATE.md` 在 `.onus/workflows/<name>.md` 里加自己的工作流。

## Skill

- **`onus`**：入口。接收需求、启动出题人、按工作流执行。
- **`spec`**（可选）：大项目开工前的调查。最多 8 个问题，结果是 `acceptance/SPEC.md`。
- **`petition`**：报告 Onus 本身的问题。先写成本地草稿，发不发由你决定。

## 设置

agent 机器上的 `onus verify` 只能防意外。agent 改不了的门禁是 CI：它在每个 PR 上把锁定的检查再跑一遍。所有者只做两件事，各做一次。

**1. 加调用文件** `.github/workflows/onus.yml`，放在默认分支上：

```yaml
name: onus
on: pull_request_target
permissions:
  contents: read
  actions: read
jobs:
  onus:
    uses: daiyanze/Onus/.github/workflows/onus-verify.yml@main
    # with:
    #   setup: npm ci        # 检查或测试需要时
    #   require-sprint: true # 改了代码的 PR 必须带 sprint
```

`pull_request_target` 让 GitHub 对每个 PR 都从默认分支取这个文件，所以 PR 改不了自己的门禁。文件进默认分支之前门禁不会运行。公开仓库里 GitHub 默认拦这个事件，需要在仓库的 Actions 策略里放行。这个 job 的 token 只读，对 fork 来的 PR 不运行。

**2. 做一项设置。** 在 Settings 的 Rules 里给 sprint 分支（`sprint/**`）和 `main` 加一个 ruleset，规则选“Require status checks to pass”，必需状态填 `onus / verify`。有了它，`onus verify` 失败的 PR 就合不进去。私有仓库的 ruleset 需要付费的 GitHub 套餐；没有的话状态会显示结果，但不会拒绝合并。

## `onus run` 的 runtime

`onus run` 是 agent 外面的循环：启动 agent，agent 退出时运行 `onus verify`，再带着没通过的检查续接同一个会话。它把一个 runtime 的两条命令当作配置，提示词在 `$ONUS_PROMPT` 里。

- 它先运行 `onus verify`。结果是 `pass` 或 `blocked` 时，它不启动 agent 就返回（0 次启动），所以定时器、`/loop` 或计划任务可以反复调用它。
- `$ONUS_SESSION` 是这个 sprint 的 UUID，保存在 git 目录里（`onus-session-<sprint>`）。没有 id 时，`onus run` 生成一个并用启动命令；有 id 时用续接命令。
- agent 退出后，如果工作和启动前一样，运行就结束：`fail (the agent did no work)`，退出码 1，id 被删除。

| Runtime | 启动 | 续接同一会话 | 探测 |
| --- | --- | --- | --- |
| Claude Code | `claude -p --session-id "$ONUS_SESSION" "$ONUS_PROMPT"` | `claude -p --resume "$ONUS_SESSION" "$ONUS_PROMPT"` | 尚未确认 |
| Codex | `codex exec "$ONUS_PROMPT"` | `codex exec resume --last "$ONUS_PROMPT"` | 尚未确认 |

```bash
node scripts/onus.mjs run <sprint> \
  --start 'claude -p --session-id "$ONUS_SESSION" "$ONUS_PROMPT"' \
  --continue 'claude -p --resume "$ONUS_SESSION" "$ONUS_PROMPT"'
```

插件还带一个 Stop hook（`hooks/hooks.json`，`onus verify --hook`）。它是可选的：在 `onus/<sprint>` 分支上，它让 agent 留在同一个会话里直到 verify 通过，省掉一次重新启动。`onus run` 和 CI 都不依赖它。

每条命令要加上你的 runtime 的权限参数；没有界面的 agent 没法请求权限。环境变量 `ONUS_START` 和 `ONUS_CONTINUE` 与这两个参数等价。别的 runtime 只需要它自己的两条命令。

## 它不做什么

- 它不保证检查写得好。弱的检查会放过弱的工作；证据会写明没有检查能证明的事，读的人必须读那一段。
- 它不运行 agent。`onus run` 启动的是你已有的 runtime。
- 它不靠读代码来评审。`examine` 只保留有检查失败作证的发现。
- 没有“设置”里的 ruleset，它拒绝不了合并。
- 它不指导怎么写代码。这部分请并用其他 skill 包。

## 旧方法

0.6 之前，Onus 是一套更大的方法：charter、长跑 skill、独立评审、规划 skill。bench 显示它有成本而没有收益（见 [VALIDATION.md](VALIDATION.md)），所以产品只留下一件事：举证。旧 skill 放在 `bench/legacy/skills/`，只给 bench 用，插件不再带它们。

## 版本

发布版本写在 `package.json` 和 `.claude-plugin/plugin.json` 里，两者不一致时 `npm run check` 失败。skill 没有版本号，它的措辞由内容哈希标识：`tr -d '\r' < SKILL.md | git hash-object --stdin`。petition 引用的就是这个哈希。

## 参考来源

- Anthropic 的 harness 文章：功能清单的每一项都从“未通过”开始；sprint 合同；不让模型和评判者争辩。
- poteto 的 [pstack](https://github.com/cursor/plugins/tree/main/pstack)：在真实界面上验证；每类工作一个 playbook。
- Matt Pocock 的 [`grill-me`](https://github.com/mattpocock/skills)：`spec` 的访谈方式。
- 核心每条规则背后的论文和文章，见方案的“Method behind the core”。
- [Agent Skills 规范](https://agentskills.io/specification)。
