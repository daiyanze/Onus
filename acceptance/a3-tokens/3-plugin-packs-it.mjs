// Criterion 3: `npm run plugin` packs what the command needs. The check runs
// `npm run plugin` in a copy of this repository, unpacks onus.plugin, and
// runs the packed scripts/onus.mjs alone: `verify` (as today), then
// `tokens`, which must print the same table as criterion 1.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { inflateRawSync } from "node:zlib";
import { Fixture, ROOT, check, env, sprint, tmp, wantTable } from "./lib.mjs";

const SKIP = new Set([".git", "node_modules", "acceptance", "evidence", "onus.plugin", ".runs", ".verify"]);

/** Unpack a zip file into `dir`, with node alone. */
function unzip(file, dir) {
  const z = readFileSync(file);
  const end = z.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end < 0) throw new Fixture("onus.plugin is not a zip file");
  let at = z.readUInt32LE(end + 16);
  for (let i = 0; i < z.readUInt16LE(end + 10); i++) {
    const [method, size, nameLen, extraLen, commentLen, local] = [z.readUInt16LE(at + 10), z.readUInt32LE(at + 20), z.readUInt16LE(at + 28), z.readUInt16LE(at + 30), z.readUInt16LE(at + 32), z.readUInt32LE(at + 42)];
    const name = z.toString("utf8", at + 46, at + 46 + nameLen);
    at += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith("/") || name.split("/").includes("..")) continue;
    const start = local + 30 + z.readUInt16LE(local + 26) + z.readUInt16LE(local + 28);
    const data = z.subarray(start, start + size);
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), method === 8 ? inflateRawSync(data) : data);
  }
}

check(() => {
  const copy = join(tmp(), "repo");
  cpSync(ROOT, copy, { recursive: true, filter: (src) => !SKIP.has(relative(ROOT, src).split(sep)[0]) });
  const packed = spawnSync("npm", ["run", "plugin"], { cwd: copy, encoding: "utf8", env: { ...env, npm_config_cache: tmp(), npm_config_update_notifier: "false" } });
  if (packed.status !== 0 || !existsSync(join(copy, "onus.plugin"))) throw new Fixture(`npm run plugin (it needs npm and zip) gave exit ${packed.status ?? packed.error?.code}: ${(packed.stderr ?? "").trim().split("\n").slice(-3).join(" | ")}`);
  const plugin = tmp();
  unzip(join(copy, "onus.plugin"), plugin);
  const cli = join(plugin, "scripts", "onus.mjs");
  if (!existsSync(cli)) throw new Fixture("onus.plugin has no scripts/onus.mjs");
  const s = sprint();
  // Today: the packed command verifies the fixture sprint.
  s.today(0, ["verify", "s1"], cli);
  wantTable(s.onus(["tokens", "s1", ...s.files], cli), "onus tokens s1, run from the unpacked onus.plugin");
  return "npm run plugin packs what onus tokens needs: the scripts/onus.mjs of the unpacked onus.plugin, with nothing else of the repository, prints the table of the fixture sprint";
});
