<div align="center">
<h1>Onus</h1>
<p><strong>编码智能体的完成证明。</strong>举证责任在智能体。</p>
<p><a href="README.md">English</a></p>
</div>

编码智能体会告诉你任务已经完成。Onus 让它拿出证明。在写任何代码之前，智能体先把需求变成可运行的检查，并把这些检查锁定在一次提交中。然后智能体开始工作，由脚本而不是模型运行这些检查，并判定它们是否通过。

Onus 包括一个核心 Agent Skill（`skills/onus/SKILL.md`）、三个辅助 skill、一个没有依赖的 Node 脚本（`scripts/onus.mjs`）、一个可选的 Claude Code Stop 钩子，以及一个可选的 GitHub CI 关卡。

## 快速开始

你需要一个 git 仓库、Node 22 或更高版本，以及 Claude Code：

```text
/plugin marketplace add daiyanze/Onus
/plugin install onus@onus
/onus "add a --json flag to the export command"
```

智能体在分支 `onus/<sprint>` 上工作，并提交一个附有 `onus verify` 报告的拉取请求。若想在工作开始前看到检查，请在需求中说明：智能体会用 `--confirm` 锁定，把检查列表给你看，并等待你的答复。使用 Codex 或 Pi 时，把 `skills/`、`scripts/` 和 `hooks/` 复制到你的项目中。

## 工作方式

1. **检查。** 智能体为每条验收标准在 `acceptance/<sprint>/` 中写一个可运行的检查，需求原文写在 `REQUEST.md` 中。检查只有在退出码为 0 且有输出时才算通过。它的前 5 行可以声明目录（`// cwd: lib`）、变量（`// env: NAME=value`），以及它运行的项目测试文件（`// test: test/login.test.mjs`）。
2. **锁定。** `onus lock` 运行每个检查，拒绝现在就通过的检查，或因错误原因失败的检查（超时、无法启动、退出码为 0 却没有输出）。它把检查、辅助文件和所指定测试文件的哈希写入 `LOCK.json`。这些检查在任何工作之前单独进入一次提交：计划提交。
3. **工作。** 智能体完成工作。它不修改已锁定的检查。
4. **验证。** `onus verify` 运行所有检查和你的测试，并输出一份简短报告。退出码：0 通过，1 失败，2 篡改，3 受阻。
5. **关卡。** `onus ci --base <ref>` 在干净副本中运行拉取请求涉及的每个 sprint：每个检查在计划提交时失败、在最新提交时通过，并且没有任何篡改。

篡改包括：锁定后修改了检查、辅助文件或指定的测试文件；锁文件被改动；计划提交中含有工作；计划提交之前已有工作；删除了测试；新增了 `skip` 或 `only`；某个检查在计划提交时就已通过；或某个被修改的测试在工作前后都能通过。错误的检查用 `onus void` 作废，绝不直接修改。

## 辅助 skill

| Skill | 作用 |
| --- | --- |
| `checks` | `/onus` 第 2 步使用：把每条需求（包括隐含的）写进 `COVERAGE.md`，标为 check、test 或 none，并让每个检查挡住最省事的错误实现。锁定会锁住这个列表。 |
| `/onus:blast-radius` | 改动在 diff 之外可能弄坏什么，并用一次运行证明它安全所依赖的那个事实。发现的风险变成项目测试。 |
| `/onus:correct` | 把智能体反复犯的错误变成架构、类型、lint 或测试；每个修复是一个 sprint，其检查重放一个真实的历史错误。 |

`blast-radius` 和 `correct` 改编自 [pstack](https://github.com/cursor/plugins/tree/main/pstack)（MIT，Lauren Tan），许可证在各自的文件夹中。它们由你启动，智能体不会自己调用。

## 命令

| 命令 | 作用 |
| --- | --- |
| `onus lock <sprint> --tests "<cmd>" \| --no-tests [--confirm]` | 锁定检查；每个检查现在都必须失败。`--confirm` 打印给人看的列表并停下。 |
| `onus lock <sprint> --add <file>` | 添加一个检查；它现在必须失败。 |
| `onus lock <sprint> --confirmed "<words>"` | 在 `--confirm` 之后：于计划提交前写入 `CONFIRMED.md`。 |
| `onus verify <sprint> [--base <ref>] [--timeout <s>]` | 运行篡改规则、检查和测试。`--hook`：Stop 钩子。 |
| `onus ci --base <ref> [--setup "<cmd>"]` | 拉取请求的关卡，在干净副本中运行；`--setup` 在每个副本中运行。 |
| `onus void <sprint> <file> --reason "<text>" [--replace <file>]` | 把错误的检查移出运行。已通过的检查需要 `--replace`。 |

`verify` 和 `ci` 输出 markdown，并在设置了 `$GITHUB_STEP_SUMMARY` 时追加到其中。一个因正当理由不再成立的已锁定检查，可在 `acceptance/RETIRED.md` 中退役，每行一条 `- acceptance/<sprint>/<file>: <理由>`（整个 sprint 用 `- acceptance/<sprint>/: <理由>`）；`onus ci` 不再运行它。

Stop 钩子（`hooks/hooks.json`）让分支 `onus/<sprint>` 上的会话一直继续，直到 `onus verify` 通过或受阻。当 `--confirm` 列表在等待人的答复时，它允许会话停下。

## 关卡的设置

在智能体的机器上，对已锁定检查的修改只会被发现，而不会被阻止。要阻止合并，请在默认分支上添加 `.github/workflows/onus.yml`：

```yaml
name: onus
on: pull_request_target
permissions:
  contents: read
jobs:
  onus:
    uses: daiyanze/Onus/.github/workflows/onus-verify.yml@main
    # with:
    #   setup: npm ci   # 在每个干净副本中运行
```

GitHub 从默认分支读取这个文件，所以拉取请求无法修改它自己的关卡。在公开仓库中，需要在 Actions 策略中允许 `pull_request_target`。然后添加一个规则集，把 `onus / verify` 设为必需的状态检查。

## 局限

- 通过只表示已锁定的检查通过了，而不表示代码正确或安全。检查可能没有覆盖整个需求。
- 写检查和写代码的是同一个会话，所以检查可能和工作犯同样的错误。可以按需使用独立的作者（见 skill）；在基准测试中它的成本是 4 到 6 倍，且没有测得收益。
- 没有测得的证据表明 Onus 比普通提示词效果更好。
