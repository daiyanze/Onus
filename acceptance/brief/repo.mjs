// Helper for the script checks of brief: a git repository in a temp folder and the onus command line of this checkout.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const CLI = join(process.env.ONUS_ROOT ?? process.cwd(), "scripts", "onus.mjs");
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(GIT_|ONUS_|GITHUB_)/.test(k)));
export function fail(line) { console.log(line); process.exit(1); }

/** A complete brief: each rule of `onus brief --check` holds. */
export const GOOD = `# Brief: export

## Request
导出功能要支持 JSON

## Goal
- 用户可以把报表导出成 JSON，给别的脚本读 (A1)

## Done when
- \`app export --json\` 输出能被 \`jq .\` 读的 JSON (A2)

## Must not change
- CSV 导出的格式不变 (A3)

## Terms
- serialization: 把内存里的数据写成文本格式 (A4)

## Expert method
- 先写 JSON schema，再从 schema 生成测试数据 [inferred]

## Raw material
- 现有的 CSV 导出代码 src/export.js [inferred]

## Evidence
- \`app export --json | jq .\` exits 0 (A2)
- \`test/export.test.mjs\` 里 CSV 的测试照旧通过 (A3)
- person: Grant 用自己的脚本读一次输出 (A5)

## Choices
- 日期用 ISO 8601 还是时间戳：Grant 选 ISO 8601 (A6)

## Interview
Q1: 你要 JSON 导出，是给人看还是给程序读？
A1: 给我的脚本读。
Q2: 做完时你会运行什么命令来确认？
A2: app export --json，然后用 jq 看。
Q3: CSV 导出要保持原样吗？
A3: 对，不能变。
Q4: 这在数据工程里叫 serialization，你要的就是这个吗？
A4: 是。
Q5 [counter]: 如果不做 JSON，你的脚本会怎样？
A5: 只能自己解析 CSV，容易出错。我会用脚本读一次。
Q6: 日期用 ISO 8601 还是时间戳？
A6: ISO 8601。

## Confirmed
- words: 对，就是这样
- next: /onus
`;

/** fn(r) with a repository on main that has app.txt. */
export function withRepo(fn) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "onus-brief-")));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", env: ENV, stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const get = (file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : null);
  const onus = (...args) => { const r = spawnSync(process.execPath, [CLI, ...args], { cwd: root, input: "", encoding: "utf8", env: ENV }); return { code: r.status, out: `${r.stdout}${r.stderr}` }; };
  /** `onus brief --check` on `text`: { code, faults: the non-empty output lines }. */
  const check = (text) => { put(".onus/t.brief.md", text); const c = onus("brief", "--check", ".onus/t.brief.md"); return { ...c, faults: c.out.split("\n").filter((l) => l.trim()) }; };
  git("init", "-q", "-b", "main");
  for (const [k, v] of [["user.email", "t@example.com"], ["user.name", "t"], ["commit.gpgsign", "false"]]) git("config", k, v);
  put("app.txt", "nothing yet\n");
  git("add", "-A"); git("commit", "-q", "-m", "base");
  try { return fn({ root, git, put, get, onus, check }); } finally { rmSync(root, { recursive: true, force: true }); }
}
