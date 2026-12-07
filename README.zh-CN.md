<div align="center">
<h1>Onus</h1>
<p><strong>给 coding agent 的“完成”举证。</strong>举证责任在 agent。</p>
<p>
<a href="https://github.com/daiyanze/Onus/actions/workflows/check.yml"><img alt="check" src="https://github.com/daiyanze/Onus/actions/workflows/check.yml/badge.svg"></a>
<a href="package.json"><img alt="version" src="https://img.shields.io/github/package-json/v/daiyanze/Onus?label=version"></a>
<a href="#快速开始"><img alt="runtime: Claude Code" src="https://img.shields.io/badge/runtime-Claude%20Code-d97757"></a>
<a href="#快速开始"><img alt="runtime: Codex" src="https://img.shields.io/badge/runtime-Codex-412991"></a>
<a href="#快速开始"><img alt="runtime: Pi" src="https://img.shields.io/badge/runtime-Pi-555555"></a>
</p>
<p><a href="README.md">English</a></p>
<p>
<a href="#快速开始">快速开始</a> · <a href="#一个需求怎么走">怎么走</a> · <a href="#功能">功能</a> · <a href="#命令">命令</a> · <a href="#工作流">工作流</a> · <a href="#skill">Skill</a><br>
<a href="#设置">设置</a> · <a href="#onus-run-的-runtime">Runtime</a> · <a href="#它不做什么">它不做什么</a> · <a href="#旧方法">旧方法</a> · <a href="#版本">版本</a> · <a href="#参考来源">参考来源</a>
</p>
</div>

coding agent 常常在工作没做完时就说“完成了”。
用了 Onus，agent 不能自己说“完成”：脚本运行每条锁定的检查，并写下证据。
三个 Agent Skill、一个无依赖的脚本、一个 GitHub workflow。
试过什么、没试过什么：见 [VALIDATION.md](VALIDATION.md) 和 [`evidence/`](evidence)。

## 快速开始

需要：一个 GitHub 仓库、`git`、Node 22、一个 coding agent。

**1. 安装插件。** 在 Claude Code 里：

```text
/plugin marketplace add daiyanze/Onus
/plugin install onus@onus
```

出题人和 writer 要用具名的 subagent 类型启动（例如 `general-purpose`），不要用 fork。fork 会拿到 lead
的整段对话（已测量，W1）。在 Claude（Cowork）里，把 `daiyanze/Onus` 加为插件市场，或上传 `onus.plugin`
（`npm run plugin`）。Codex、Pi 或其他 runtime：把 `skills/`、`scripts/` 和 `hooks/` 复制进项目。

**2. 给一个需求。**

```text
/onus "给 export 命令加一个 --json 参数"
```

全程无人参与。结果是一个 PR，提交里带着 `evidence/<sprint>.md`。

**3. 读证据。** `onus verify` 打印一行结果。下面是本仓库的一次真实运行：

```text
$ node scripts/onus.mjs verify g1-levels
verify: pass, 9 of 9 checks pass. Evidence: evidence/g1-levels.md
```

[`evidence/g1-levels.md`](evidence/g1-levels.md) 的开头几行写着结果、级别和改动大小。接着写的是没有检查能证明的事。
先读那一段。然后加上门禁（见[设置](#设置)）。

## 一个需求怎么走

```mermaid
flowchart LR
  R["需求"] --> A["出题人：每条标准一条检查"]
  A --> L["onus lock"]
  L --> P["计划提交 (plan commit)"]
  P --> W["writer 干活"]
  W --> V["onus verify"]
  V -- 失败 --> W
  V -- 通过 --> E["证据 evidence/sprint.md"]
  E --> PR["PR"]
  PR --> CI["onus ci：一个状态 onus / verify"]
```

出题人是一个不带 writer 上下文的 subagent。它把检查写进 `acceptance/<sprint>/`，没有检查能证明的句子写进
`COVERAGE.md`。`onus lock` 拒绝当下就通过的检查。检查和 lock 在开工前单独提交一次，这就是 plan commit。
然后主会话（lead）启动一个 writer，以 `skills/onus/writer.md` 为说明，只给路径。writer 不能改检查。
改了检查、删了测试、新加了 `skip`、缺证据文件：每一种都会让运行失败。

## 功能

每条保证都由脚本守住，不靠提示词，也没有模型来判定结果。

| 功能 | 命令 |
| --- | --- |
| 检查在开工前就存在，并且那时是失败的；lock 记下每个文件的哈希，改动即 tamper | `onus lock <sprint>` |
| 证据就是实际运行的结果：检查之前和现在的运行、测试、没有检查能证明的事 | `onus verify <sprint>` |
| agent 外面的循环：启动、验证、续接，直到通过 | `onus run <sprint>` |
| PR 的门禁，在干净副本里运行，agent 改不到 | `onus ci --base <ref>` |
| 工作中没有任何检查依赖的文件和段落 | `onus probe --base <ref>` |
| 当前分支的每个需求一行，然后是下一步 | `onus status` |
| 不带 writer 上下文的审查者；发现只有成为失败的检查才保留 | `onus examine <sprint> --base <ref>` |
| 级别：每条检查声明 `surface`、`test` 或 `structure`，证据里统计它们 | `onus lock` 和 `onus verify` |

## 命令

`onus` 就是 `node scripts/onus.mjs`。

| 命令 | 作用 |
| --- | --- |
| `onus lock <sprint>` | 锁定检查，每条当下必须失败，且须自行结束并给出退出码。超时、信号、无法启动、退出码 0 却无输出，均被拒绝。`--tests` 在锁定时运行一次测试，结果存入锁（`testsAtLock`）。`--no-tests`、`--add`、`--symptom`、`--removes`、`--approach`。`--keep <file>`：当下就通过的行为检查，仅限 `refactor` approach。`--workflow <name>`：项目自建的 `.onus/workflows/<name>.md`，plan commit 必须包含它 |
| `onus verify <sprint>` | 运行检查并写证据。退出码 0 通过、1 失败、2 tamper、3 blocked。`--hook` 用于 Stop hook |
| `onus run <sprint>` | agent 外面的循环：启动、验证、续接，直到通过或 blocked |
| `onus ci --base <ref>` | PR 的门禁：它触及的每个 sprint、plan commit、sprint 说明。`onus ci --setup "<command>"` 在每个干净副本中运行该命令，`ONUS_ROOT` 为仓库路径 |
| `onus probe <sprint>` 或 `onus probe --base <ref>` | 报告，不是门禁：工作中没有任何检查依赖的文件。`--blocks` 还给出新增行中的段落。代码在 `scripts/onus-probe.mjs`。退出码 0 |
| `onus status [--all]` | 当前分支的每个需求一行，然后是下一步。`--all`：每个有 lock 的 sprint |
| `onus examine <sprint> --base <ref>` | 在 diff 上启动审查者：`$ONUS_EXAMINER`，否则是一个 subagent。它写 `evidence/<sprint>/examine.md` |
| `onus tokens <sprint> <files>` | 每部分花了多少 token、买到了什么（Claude Code 的会话记录） |
| `onus note <file>` | 检查 sprint 说明：40 行以内、各部分齐全、证据文件存在 |
| `onus spec` | 检查 `acceptance/SPEC.md`，即 spec 调查的结果 |
| `onus workflow <file>` | 检查一个工作流文件：五个部分、一个会失败的证明、最多 6 行的 `Reply` |

## 工作流

工作流是对某一类工作的固定主张。步骤相同，证明方式不同。每个工作流是
[`skills/onus/workflows/`](skills/onus/workflows) 里一个不超过 40 行的文件。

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

agent 机器上的 `onus verify` 只能防意外。agent 改不了的门禁是 CI：它在每个 PR 上把锁定的检查再跑一遍。
所有者只做两件事，各做一次。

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

有了 `pull_request_target`，GitHub 从默认分支取这个文件，所以 PR 改不了自己的门禁。文件进默认分支之前门禁不会运行。
公开仓库需要在 Actions 策略里放行 `pull_request_target`。这个 job 的 token 只读，对 fork 来的 PR 不运行。

**2. 做一项设置。** 在 Settings 的 Rules 里给 sprint 分支（`sprint/**`）和 `main` 加一个 ruleset，
规则选“Require status checks to pass”，必需状态填 `onus / verify`。这样 `onus verify` 失败的 PR 就合不进去。
私有仓库的 ruleset 需要付费的 GitHub 套餐。

## `onus run` 的 runtime

`onus run` 先验证（结果是 `pass` 或 `blocked` 时启动 0 次，所以定时器可以反复调用它）。然后启动 agent，
再带着没通过的部分续接会话。`$ONUS_SESSION` 是保存在 git 目录里的 UUID：没有 id 时用启动命令，有 id 时用续接命令。
agent 退出后如果工作和之前一样，运行就以 `fail (the agent did no work)` 结束。提示词在 `$ONUS_PROMPT` 里。

| Runtime | 启动 | 续接同一会话 | 探测 |
| --- | --- | --- | --- |
| Claude Code | `claude -p --permission-mode acceptEdits --session-id "$ONUS_SESSION" "$ONUS_PROMPT" </dev/null` | `claude -p --permission-mode acceptEdits --resume "$ONUS_SESSION" "$ONUS_PROMPT" </dev/null` | 尚未确认 |
| Codex | `codex exec "$ONUS_PROMPT"` | `codex exec resume --last "$ONUS_PROMPT"` | 尚未确认 |

```bash
node scripts/onus.mjs run <sprint> \
  --start 'claude -p --permission-mode acceptEdits --session-id "$ONUS_SESSION" "$ONUS_PROMPT" </dev/null' \
  --continue 'claude -p --permission-mode acceptEdits --resume "$ONUS_SESSION" "$ONUS_PROMPT" </dev/null'
```

插件还带一个可选的 Stop hook（`hooks/hooks.json`，`onus verify --hook`）。在 `onus/<sprint>` 分支上，
它让 agent 留在同一个会话里直到 verify 通过。没有界面的运行需要权限参数：Claude Code 那一行已带上
（`--permission-mode acceptEdits`，以及 `</dev/null`，让 `claude -p` 不等待 stdin）。其他 runtime 请加上它自己的参数。
环境变量 `ONUS_START` 和 `ONUS_CONTINUE` 与这两个参数等价。

## 它不做什么

- 它不保证检查写得好。证据会写明没有检查能证明的事，要读那一段。
- 它不运行 agent。`onus run` 启动的是你已有的 runtime。
- 它不靠读代码来评审。`examine` 只保留有检查失败作证的发现。
- 没有[设置](#设置)里的 ruleset，它拒绝不了合并。
- 它不指导怎么写代码。这部分请并用其他 skill 包。

## 旧方法

0.6 之前，Onus 是一套更大的方法：charter、长跑 skill、独立评审、规划 skill。bench 显示它有成本而没有收益
（见 [VALIDATION.md](VALIDATION.md)），所以产品只留下一件事：举证。旧 skill 放在 `bench/legacy/skills/`，
只给 bench 用，插件不带它们。

## 版本

发布版本写在 `package.json` 和 `.claude-plugin/plugin.json` 里，两者不一致时 `npm run check` 失败。
skill 没有版本号，它的措辞由内容哈希标识：`tr -d '\r' < SKILL.md | git hash-object --stdin`。petition 引用的就是这个哈希。

## 参考来源

- Anthropic 的 harness 文章：功能清单的每一项都从“未通过”开始；sprint 合同；不让模型和评判者争辩。
- poteto 的 [pstack](https://github.com/cursor/plugins/tree/main/pstack)：在真实界面上验证；每类工作一个 playbook。
- Matt Pocock 的 [`grill-me`](https://github.com/mattpocock/skills)：`spec` 的访谈方式。
- 核心每条规则背后的论文和文章，见[方案](docs/plans/assurance-layer.md)的“Method behind the core”。
- [Agent Skills 规范](https://agentskills.io/specification)。
