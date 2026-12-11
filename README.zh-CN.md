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

Onus 是一个小插件，装在你已经在用的 coding agent 上。你提一个需求，在动手写代码之前，先由另一个 agent 把需求写成一组可以运行的验收检查，并把它们冻结。然后你的 agent 去实现，检查通不通过由脚本运行后说了算，模型不参与判定。没通过，agent 就接着干。

最后交到你手上的是一个 pull request，里面带着一份证据文件：每条检查在动工前输出了什么、现在输出什么，项目自身测试的结果，以及一份直白的清单，列出哪些地方仍未得到验证。

它本身很小：四个 Agent Skill、一个零依赖的脚本，外加一个可选的 GitHub CI 检查。

## 实际效果

Onus 自己就是用 Onus 开发的，所以这个仓库里全是真实的运行记录。下面是其中一次，[`evidence/g3-size.md`](https://github.com/daiyanze/Onus/blob/b238fe2/evidence/g3-size.md)，从需求一路看到证据（引用部分是文件原文，所以保留英文）。这次的需求，是给证据文件本身加一行内容：

> `onus verify` writes one line in the evidence: the lines added, the lines removed and the files changed between the plan commit and the head. Files in `acceptance/` and `evidence/` are not counted. There is no limit: the line changes no result. …

动工之前，这个需求先被写成了四条检查，而且每一条都必须先失败，因为功能还不存在。下面是第一条 `1-size-line.mjs` 在证据文件里的记录：冻结时它输出了什么，做完之后它输出什么。括号里的数字是退出码。文件里把冻结叫作“the lock”，把存放冻结检查的那个提交叫作“the plan commit”。

```text
### 1-size-line.mjs: pass
Before, at the lock (1):
not met: after work A, the evidence has 0 lines that give 9 lines added, 5 removed, 2 files changed; wanted 1. Lines with a file count: []
Now (0):
onus verify writes one size line in the evidence, plan commit to head, acceptance/ and evidence/ not counted: Size: 17 lines added, 5 removed, 3 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)
```

agent 完成实现后，脚本把四条检查重新跑了一遍。证据文件开头就是结果；这次做的正好是统计改动大小的那一行，所以它也出现在这里：

```text
**pass** · 4 of 4 checks pass · head c2f5514 · plan c6044ba · lock ea97fb3b571a
Size: 93 lines added, 4 removed, 3 files changed (plan commit to head; acceptance/ and evidence/ not counted; no limit)
```

紧接在结果下面、排在其他内容之前的，是这些检查证明不了的事。原文有四行，这里摘两行：

```text
## No check proves these
- not verified: There is no limit: the line changes no result. (Check 2 sees one large change, 2459 lines added in 61 files, give pass; no check can try every size.)
- not verified: Each new rule has a test in `scripts/`. (Check 4 sees passing tests, with at least 2 tests named "size" in a file that imports onus-more.mjs or onus-probe.mjs; it cannot map each rule to a test.)
```

Onus 做的就是这件事：你读这样一页东西，自己下判断，不必凭一句“做完了”就相信它。

## 为什么需要 Onus？

agent 写代码很在行，但给自己的工作作证并不可靠。Onus 是一层验收，面向没有人盯着的开发过程：动工之前先把“完成”的标准定下来，结果如何也不听 agent 的一面之词。

| 你可能已经在用 | 它给你的 | Onus 补上的 |
| --- | --- | --- |
| 自己评判自己工作的 coding agent | agent 读需求、写代码，再自己决定什么时候算完成。 | 结论来自脚本运行检查的结果，没有模型参与判定。 |
| 自己写测试的 agent | 测试和代码在同一个上下文里一起长出来。 | 检查写在代码之前，由一个子 agent 来写，它拿不到实现方的任何上下文。每条检查必须先失败，之后若被改动也会被发现。 |
| Claude Code 这类 runtime 的自主模式 | agent 可以长时间自己干下去，不用你陪着。 | 给这段长跑一条固定的终点线：动工前冻结的检查，加上一份运行记录。 |
| 测试、代码审查方面的 skill 包，比如 pstack、superpowers | 让 agent 养成好的工作习惯：先写测试、做审查、有章法地排查问题。 | 代码该怎么写，Onus 不管。它只记录冻结的检查是否通过，以及还有什么没被验证。 |

Onus 和它们是搭配使用的关系，并不取代其中任何一个。让 runtime 去推进工作，让 skill 包去规范做法；Onus 只回答一个问题：需求到底满足了没有，并且拿出证据。这些思路也并非 Onus 专有，用你自己的脚本和 CI 同样搭得出来，Onus 只是把它做成了一个小巧、开箱即用的版本。

## 快速开始

你需要一个 GitHub 仓库、`git`、Node 22 和一个 coding agent。在 Claude Code 里安装插件：

```text
/plugin marketplace add daiyanze/Onus
/plugin install onus@onus
```

然后提一个需求（用中文写也可以）：

```text
/onus "add a --json flag to the export command"
```

接下来 agent 自己干，不需要你参与。完成后你会得到一个 pull request，提交里带着证据文件 `evidence/<name>.md`。先看这份文件：开头就是结果，以及哪些地方仍未验证。如果某条标准实在满足不了，agent 会按要求停下来，写明是哪一条、缺什么、试过什么，这次运行以“受阻”（blocked）结束。

其他 agent 的安装方式见[支持的 Agent](#支持的-agent)。想让验证失败的 PR 无法合并，需要仓库所有者做一次性的 CI 配置，见 [Setup](docs/reference.md#setup)。

## 工作原理

```mermaid
flowchart TD
  R["你的需求"] --> C["确定验收检查"]
  C --> F["冻结检查"]
  F --> I["实现"]
  I --> V{"验证"}
  V -- 未通过 --> I
  V -- 通过 --> E["带着证据交付"]
  V -- 受阻 --> B["停下并报告卡在哪里"]
```

1. **确定标准。** agent 在设计实现之前，先为需求里的每条标准写一条可运行的检查，再列出这些检查覆盖不到的地方。检查和实现出自同一个会话，隔开两者的是先后顺序，由下一步固定下来；除非你自己去读检查，否则整个过程没有人参与。如果想在动工之前先看一眼检查，说一声就行：agent 会用 `onus lock --confirm` 冻结检查，把清单给你看，等你答复后再动工。如果用 `lead` 这个 skill，检查改由一个拿不到实现上下文的子 agent 来写，成本要高出好几倍。
2. **冻结。** 每条检查都必须在动工前失败，而且是它自己运行、带着退出码失败，所以现在就能通过的检查会被拒收。检查连同各自的哈希，在动工之前写进同一个提交。
3. **实现。** 你的 agent 用它已有的工具和 skill 完成工作，并被要求不得修改检查。
4. **验证。** 脚本运行所有冻结的检查和项目自身的测试，然后写出证据文件。检查被改过、测试被删掉、或者多了一个 `skip`，这次运行都算失败。也就是说，在 agent 自己的机器上，对冻结检查的改动只是会被发现，并没有被阻止。
5. **交付。** agent 开一个 pull request，证据文件就在提交里。通过只说明冻结的检查通过了，不代表代码一定正确。

真正能拦住合并的是 CI 检查。每个 pull request 上，GitHub 都会在一份干净的副本里把冻结的检查再跑一遍，而运行它的 workflow 是这个 pull request 改不到的。只有把它设为必需的状态检查（required status check），它才会阻止合并，这需要仓库所有者配置一次（见 [Setup](docs/reference.md#setup)）。没有这一步，Onus 只报告结果，不做强制。

另有两样东西可以让这个循环不依赖主 agent 也能转下去。插件带了一个可选的 Stop hook：在名为 `onus/<name>` 的分支上，验证通过之前它不让 Claude Code 的会话结束。由 `/onus` 开始、结束时却没有 lock 的一轮，它也会拦下一次。`onus run` 则是 agent 之外的一个循环，负责启动你的 runtime，并把没通过的部分交回去继续做；`onus run` 在 Claude Code 上已由一次[试运行](https://github.com/daiyanze/Onus/blob/b238fe2/docs/trial/README.md)确认（Claude Code 2.1.323），在 Codex 上还没有得到确认。

## 适用场景

只要结果能靠“运行点什么”来检验，这个需求就适合交给 Onus。下面几类工作在 `lead` 这个 skill 里各有一套内置的 workflow，要拿出的证明也各不相同：

| 工作类型 | 证据说明什么 |
| --- | --- |
| 新功能 | 每条检查在动工前失败，完成后通过。 |
| 修 bug | 修复前有一条检查带着报告里的症状失败，现在通过了。 |
| 评判一个 pull request 或一段 diff | 每个问题都对应一条在该代码上失败的检查；拿不出失败检查的问题不予保留。 |
| 一个 pull request 装不下的大项目 | 每个部分各有一个 pull request 和自己的证据，由你来合并。 |

除了 `/onus`，插件还带三个 skill：`lead` 是完整的方法，由一个上下文隔开的 author 写检查，主会话自己干活；`spec` 在大项目开始前向你提问，最多 8 个问题；`petition` 在 Onus 本身碍事的时候帮你起草一份问题报告。项目也可以添加自己的 workflow。细节见[参考文档](docs/reference.md#workflows)（英文）。

## 证据

Onus 的每次改动都是用 Onus 完成的，每次都会在 [`evidence/`](https://github.com/daiyanze/Onus/tree/b238fe2/evidence) 里留下一份证据文件。[VALIDATION.md](https://github.com/daiyanze/Onus/blob/b238fe2/VALIDATION.md) 对这些文件做了统计，并说明每个数字是怎么得来的。2026-12-11 起，旧的证据文件、`VALIDATION.md`、bench 和计划文档已从仓库中删除，以保持仓库精简；这里的链接指向仍保留它们的最后一个提交 `b238fe2`。其中“The core now”一节写于 2026-12-07，当时的版本是 0.17.0，统计结果如下：

- 50 份证据文件，每项工作一份，结果都是 `pass`。合计 306 条冻结的检查，306 条全部通过。
- 其中 43 份文件列出了没有检查能证明的事，共 262 行。通过从来不是全部，这一点文件自己就写明了。
- 26 份文件记录的 runtime 是 Claude Code，其余的没有记录。

对于还没有证实的事，这一节同样直说：

- `onus run` 在 Codex 上的试运行还没有做。
- 第一次整夜运行（计划里的“first night”）还没有做，所以 Onus 能否消除“谎报完成”尚未验证。
- 这些证据并不能验证 CI 检查在 CI 里的表现：文件都是在 agent 的机器上写出来的，没有一份记录过 CI 运行。
- Onus 还没有在别的仓库、别的模型或别的 runtime 上验证过。这些运行里的检查和实现都是 agent 写的，而且只发生在这一个仓库。

[VALIDATION.md](https://github.com/daiyanze/Onus/blob/b238fe2/VALIDATION.md) 后半部分的基准测试，测的是一套更早、更庞大、现已不再发布的方法。Onus 之所以这么小，原因就在那里；但它说明不了现在这个核心的效果。

## 支持的 Agent

Onus 不自带 runtime，它运行在你现有的 agent 里。

| Agent | 安装方式 | 状态 |
| --- | --- | --- |
| Claude Code | [快速开始](#快速开始)里的两条 `/plugin` 命令 | 已确认：这个仓库就是这样开发的，有 26 份证据文件为证。`onus run` 的循环（`claude -p --permission-mode acceptEdits --session-id "$ONUS_SESSION" "$ONUS_PROMPT" </dev/null` 与 `claude -p --permission-mode acceptEdits --resume "$ONUS_SESSION" "$ONUS_PROMPT" </dev/null`）已由一次[试运行](https://github.com/daiyanze/Onus/blob/b238fe2/docs/trial/README.md)确认（Claude Code 2.1.323，2026-12-07）。 |
| Claude（Cowork） | 把 `daiyanze/Onus` 添加为插件市场，或上传 `onus.plugin`（用 `npm run plugin` 构建） | 未确认：[VALIDATION.md](https://github.com/daiyanze/Onus/blob/b238fe2/VALIDATION.md) 里没有在它上面运行的记录。 |
| Codex | 把 `skills/`、`scripts/` 和 `hooks/` 复制到你的项目里 | 未在真机上确认，依据的是 Codex 的文档。自带的 Stop hook 是为 Claude Code 插件写的，`onus run` 也尚未确认。 |
| Pi | 把 `skills/`、`scripts/` 和 `hooks/` 复制到你的项目里 | 未在真机上确认，依据的是 Pi 的文档和源码。Pi 只在受信任的项目里加载项目级 skill；自带的 Stop hook 是为 Claude Code 插件写的。 |

## 局限

- 检查未必能覆盖整个需求。证据文件会列出没覆盖到的部分，那份清单才是最该读的。
- 检查和代码出自同一个会话，也就是同一个模型，所以检查可能和实现犯同一个错。`lead` 这个 skill 给检查一个单独的上下文，两者没法互通消息，但盲区并不会因此变得不同。
- 通过只说明冻结的检查通过了，不说明代码正确、安全或者没有 bug。
- 在 agent 的机器上，对冻结检查的改动只是会被发现，并没有被阻止。只有设为必需状态检查的 CI 检查才能拦住合并，而它需要仓库所有者做一次配置。
- Onus 会多花 token：agent 要写检查，每次验证还要把检查和你的测试再跑一遍。在我们的 bench 里，`lead` 这个 skill 的成本是普通会话的 4 到 6 倍。
- Onus 不教 agent 怎么写代码，也不靠阅读来审查代码。这些事请交给 skill 包。
- 到目前为止它只在这一个仓库里用过，`onus run` 只在 Claude Code 上试运行过一次。见[证据](#证据)。

## 文档

- [参考文档](docs/reference.md)（英文）：各条命令及其参数、workflow、CI 检查的配置、`onus run` 支持的 runtime、版本、旧方法和参考来源。
- [VALIDATION.md](https://github.com/daiyanze/Onus/blob/b238fe2/VALIDATION.md)：试过什么、测过什么、没做过什么。
- [`evidence/`](https://github.com/daiyanze/Onus/tree/b238fe2/evidence)：这个仓库里每项工作的证据文件。
- [设计文档](https://github.com/daiyanze/Onus/blob/b238fe2/docs/plans/assurance-layer.md)：核心为什么这样设计，以及每条规则背后的研究。
- [`skills/`](skills)：四个 skill，也就是 agent 实际读到的内容。
