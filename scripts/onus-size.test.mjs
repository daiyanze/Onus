import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { diffSize, sizeLine } from "./onus-more.mjs";

const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));
const numbered = (n, word) => Array.from({ length: n }, (_, i) => `${word} ${i + 1}`).join("\n") + "\n";

/** A repository with README.md (10 lines) and a plan commit. Gives `body` the root, the plan commit and helpers. */
function withRepo(body) {
  const root = mkdtempSync(join(tmpdir(), "onus-size-"));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8", env: ENV, stdio: ["ignore", "pipe", "pipe"] }).trim();
  const put = (file, text) => { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); };
  const commit = (message) => { git("add", "-A"); git("commit", "-q", "--no-gpg-sign", "-m", message); };
  try {
    git("init", "-q", "-b", "main");
    git("config", "user.email", "t@example.com");
    git("config", "user.name", "t");
    put("README.md", numbered(10, "readme line"));
    commit("base");
    put("acceptance/s1/1-check.sh", "true\n");
    commit("plan commit");
    body({ root, plan: git("rev-parse", "HEAD"), put, commit, git });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("size: lines added, lines removed and files changed from the plan commit to HEAD", () => {
  withRepo(({ root, plan, put, commit, git }) => {
    assert.deepEqual(diffSize(root, plan), { added: 0, removed: 0, files: 0 });
    put("src/a.txt", numbered(9, "a line"));
    put("README.md", numbered(5, "readme line"));
    put("logo.bin", Buffer.from([0, 1, 2, 0, 255]));
    commit("work");
    assert.deepEqual(diffSize(root, plan), { added: 9, removed: 5, files: 3 }, "a binary file counts as a file with no lines");
    git("mv", "src/a.txt", "src/b.txt");
    commit("move");
    assert.deepEqual(diffSize(root, plan), { added: 9, removed: 5, files: 3 }, "a moved file is one file");
    put("src/c.txt", "not committed\n");
    assert.deepEqual(diffSize(root, plan), { added: 9, removed: 5, files: 3 }, "the size is to HEAD: work not committed is not counted");
  });
});

test("size: files in acceptance/ and evidence/ are not counted", () => {
  withRepo(({ root, plan, put, commit }) => {
    put("acceptance/notes/n.md", numbered(40, "note line"));
    put("acceptance/s1/2-check.sh", "true\n");
    put("evidence/s1.md", numbered(30, "evidence line"));
    commit("records only");
    assert.deepEqual(diffSize(root, plan), { added: 0, removed: 0, files: 0 });
    put("src/acceptance/x.txt", "one\n");
    put("docs/evidence.md", "two\n");
    commit("names that only look like the folders");
    assert.deepEqual(diffSize(root, plan), { added: 2, removed: 0, files: 2 });
  });
});

test("size: no plan commit gives no size line; the line gives the three counts", () => {
  withRepo(({ root }) => {
    assert.equal(diffSize(root, null), null);
    assert.equal(diffSize(root, "0000000000000000000000000000000000000000"), null);
  });
  assert.equal(sizeLine(null), null);
  assert.match(sizeLine({ added: 17, removed: 5, files: 3 }), /^Size: 17 lines added, 5 removed, 3 files changed \(.*acceptance\/ and evidence\/ not counted.*\)$/);
});
