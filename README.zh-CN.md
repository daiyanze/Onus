<div align="center">
<h1>Onus</h1>
<p><strong>给 coding agent 的“完成”举证。</strong>举证责任在 agent。</p>
<p>
<a href="https://github.com/daiyanze/Onus/actions/workflows/check.yml"><img alt="check" src="https://github.com/daiyanze/Onus/actions/workflows/check.yml/badge.svg"></a>
<a href="package.json"><img alt="version" src="https://img.shields.io/github/package-json/v/daiyanze/Onus?label=version"></a>
</p>
<p><a href="README.md">English</a></p>
</div>

coding agent 总会告诉你“做完了”。可它做的是不是你要的，是另一个问题，而回答这个问题的往往只有 agent 自己。

Onus 是一套个人用的 coding agent skill，围绕一个功能来建：验收。动手写代码之前，agent 先把需求写成可以运行的检查，并把这些检查锁进一个提交。然后 agent 去实现，检查通不通过由脚本运行后说了算，模型不参与判定。没通过，agent 就接着干。

最后交到你手上的是一个 pull request，里面带着一份证据文件：每条检查在锁定时输出了什么、现在输出什么，项目自身测试的结果，以及一份直白的清单，列出哪些地方没有检查能证明。

它由几个 Agent Skill、一个零依赖的 Node 脚本、一个可选的 Claude Code Stop hook 和一个可选的 GitHub CI 关卡组成。

## 实际效果

Onus 自己就是用 Onus 开发的，所以这个仓库里有真实的运行记录。下面是其中一次，[`evidence/test-check.md`](evidence/test-check.md)（引用部分是文件原文，所以保留英文）。这次的需求是：项目自己的测试文件可以直接当验收检查，锁定之后再改这个文件就算篡改。

动工之前，需求先被写成了六条检查，而且每一条都必须先失败，因为功能还不存在。下面是第 2 条在证据文件里的记录：锁定时它输出了什么，做完之后输出什么。括号里的数字是退出码。存放锁定检查的那个提交叫作“the plan commit”。

```text
### 2-tamper.mjs: pass

Before, at the lock (1):
not met: before the test file changes, onus verify s1 ended with exit 2: verify: tamper, 0 of 0 checks pass. Evidence: evidence/s1.md | tamper: the plan commit holds work: test/app.test.mjs
Now (0):
A change to a named test file after the lock, or its removal, is tamper in onus verify (exit 2) and in onus ci; the line names the file.
```

证据文件开头就是结果：

```text
**pass** · 6 of 6 checks pass · head 6b59821 · plan b5290ff · lock 8f142ca38bea
Levels, stated by the author (no script sees if a check drives the real thing): 5 surface, 0 test, 1 structure.
```

紧接在结果下面、排在其他内容之前的，是这些检查证明不了的事。原文有五行，这里摘两行：

```text
## No check proves these
- not covered: A check with no `test:` line behaves as before. (The tests of `scripts/` and each locked check of this repository hold it.)
- not verified: `skills/onus/SKILL.md`, `skills/lead/SKILL.md` and `docs/reference.md` state the `// test: <path>` line and what it does. (Check 6 sees the form in the text; it cannot see that the sentences are right.)
```

Onus 做的就是这件事：你读这样一页东西，自己下判断，不必凭一句“做完了”就相信它。

## 快速开始

你需要一个 git 仓库、Node 22 或更高版本，以及 Claude Code。安装插件：

```text
/plugin marketplace add daiyanze/Onus
/plugin install onus@onus
```

然后提一个需求（用中文写也可以）：

```text
/onus "add a --json flag to the export command"
```

agent 在 `onus/<name>` 分支上干活。完成后你会得到一个 pull request，提交里带着 `evidence/<name>.md`，先看这份文件。如果某条标准实在满足不了，agent 会写一份 `BLOCKED.md`（哪一条、缺什么、试过什么）然后停下。

想在动工前先看一眼检查，在需求里说一声就行。agent 会用 `onus lock --confirm` 锁定，把检查清单和没覆盖到的地方给你看，然后等你答复。你的答复写进 plan commit 里的 `CONFIRMED.md`，证据文件也会引用它。

## 工作原理

```mermaid
flowchart TD
  R["你的需求"] --> C["每条标准写一条检查"]
  C --> L["onus lock：plan commit"]
  L --> I["实现"]
  I --> V{"onus verify"}
  V -- 未通过 --> I
  V -- 通过 --> E["带证据的 PR"]
  V -- 受阻 --> B["BLOCKED.md：停下并报告"]
  E --> G["onus ci：在干净副本里把关"]
```

1. **写检查。** 在同一个会话里，agent 在设计实现之前，为每条标准写一条可运行的检查，放在 `acceptance/<name>/`。它还要写 `COVERAGE.md`，列出需求里没有检查能证明的句子。检查在开头几行声明自己的级别（`surface`、`test` 或 `structure`），也可以声明运行目录（`// cwd: lib`）和环境变量（`// env: NAME=value`）。
2. **锁定。** `onus lock` 逐条运行检查，现在就能通过的、或者因为错误原因失败的（超时、启动不了、退出码 0 却没有输出）都会被拒收。它把每条检查的哈希和测试结果写进 `LOCK.json`。检查在动工之前单独进一个提交：plan commit。检查还可以直接点名项目自己的测试文件（`// test: test/login.test.mjs`），锁定时那个文件的内容也一起锁住。
3. **实现。** agent 用它已有的工具和 skill 完成工作，不得修改锁定的检查。
4. **验证。** `onus verify` 运行所有锁定的检查和项目测试，写出证据文件。退出码：0 通过，1 未通过，2 篡改，3 受阻。篡改包括：检查被改或被删、点名的测试文件被改、测试被删、多了 `skip`，或者 plan commit 里混进了实现。
5. **检查本身错了。** agent 不会为了迁就一条错的检查去扭曲实现。它用 `onus lock --void <file> --reason "..."` 作废这条检查；能写出正确的检查时加 `--replace <file>` 替换，新检查同样必须在 plan commit 上失败。作废记录留在 lock 里，证据文件和 PR 都会列出。
6. **把关。** `onus ci --base <ref>` 在一份干净的仓库副本里，把 PR 涉及的每个 sprint 重新跑一遍。可复用的 workflow `.github/workflows/onus-verify.yml` 从基础分支运行它，PR 改不到。某条锁定检查有正当理由不再成立时，可以在 `acceptance/RETIRED.md` 里退役，每条检查或每个 sprint 一行，写明理由。

在 agent 自己的机器上，对锁定检查的改动只是会被发现，并没有被阻止。真正拦住合并的是设为必需状态检查（required status check）的 CI 关卡，需要仓库所有者配置一次，见 [Setup](docs/reference.md#setup)。没有这一步，Onus 只报告结果，不做强制。

插件还带一个 Stop hook：在 `onus/<name>` 分支上，`onus verify` 通过之前它不让 Claude Code 的会话结束；等你答复 `--confirm` 清单时，它允许会话先停下。

## Skill

| Skill | 作用 |
| --- | --- |
| `onus` | 核心：同一个会话写检查、锁定、实现、验证，不用子 agent。 |
| `lead` | `lead` 是完整的方法，只在你要求时使用：由一个上下文隔开的 author（子 agent）写检查，主会话自己干活。只有你要求、或者一个 sprint 里有多个需求时，才另起 writer 子 agent。带有新功能、修 bug、评判 diff、多 PR sprint 的 workflow，以及 `refactor`、`root-cause` 等做法。 |
| `spec` | 大项目开始前的调研：最多问 8 个问题，结果写进 `acceptance/SPEC.md`。 |
| `petition` | Onus 本身碍事时，帮你起草一份问题报告。 |

各条命令、参数和 workflow 见[参考文档](docs/reference.md)（英文）。

## 证明了什么，没证明什么

- [`evidence/`](evidence) 里有 20 份证据文件，对应仓库保留下来的每个 sprint，结果都是 `pass`。每一份的检查和实现都是 agent 写的，而且只在这一个仓库里。Onus 还没有在别的仓库上用过。
- 没有实测数据证明这个核心比普通 prompt 效果更好。在 bench 里（2026-12-11 已删除，见 [`b238fe2` 时的 VALIDATION.md](https://github.com/daiyanze/Onus/blob/b238fe2/VALIDATION.md)），带 writer 子 agent 的 `lead` 成本是普通会话的 4 到 6 倍，而在那几组任务上质量没有提升。核心之所以这么小，原因就在这里。
- 检查和代码出自同一个会话，所以检查可能和实现犯同一个错。`lead` 给检查一个单独的上下文，两者没法互通消息，但盲区并不会因此变得不同。
- 通过只说明锁定的检查通过了，不说明代码正确、安全或者没有 bug。检查未必覆盖整个需求，`COVERAGE.md` 和证据文件会写明没覆盖到的部分。
- Onus 会多花 token：agent 要写检查，每次验证还要把检查和测试再跑一遍。
- Onus 不教 agent 怎么写代码，也不靠阅读来审查代码。

## 支持的 Agent

| Agent | 安装方式 | 状态 |
| --- | --- | --- |
| Claude Code | [快速开始](#快速开始)里的两条 `/plugin` 命令 | 在用：这个仓库就是这样开发的。agent 之外的循环 `onus run` 做过一次[试运行](https://github.com/daiyanze/Onus/blob/b238fe2/docs/trial/README.md)（Claude Code 2.1.323，2026-12-07）。 |
| Claude（Cowork） | 把 `daiyanze/Onus` 添加为插件市场，或上传 `onus.plugin`（`npm run plugin`） | 未试过。 |
| Codex、Pi | 把 `skills/`、`scripts/` 和 `hooks/` 复制到你的项目里 | 未在真机上试过。Stop hook 是为 Claude Code 插件写的。 |

## 文档

- [参考文档](docs/reference.md)（英文）：各条命令及其参数、workflow、CI 关卡的配置、`onus run` 支持的 runtime、版本。
- [`skills/`](skills)：各个 skill，也就是 agent 实际读到的内容。
- [`evidence/`](evidence) 和 [`acceptance/`](acceptance)：这个仓库里每项工作的证据和锁定的检查。
- 旧材料（bench、`VALIDATION.md`、计划文档、旧 sprint 的证据）已于 2026-12-11 删除，保留在提交 [`b238fe2`](https://github.com/daiyanze/Onus/tree/b238fe2)。
