// Criterion: README.zh-CN.md has the same count of `## ` sections as
// README.md and names the same eight commands. Folded in, true before the
// work: the file is in Chinese (30 lines or more have a CJK character).
import { COMMANDS, EN, ZH, fail, missingCommands, ok, read, sections } from "./lib.mjs";

const en = sections(read(EN));
const zhText = read(ZH);
const zh = sections(zhText);
if (!en) { console.error(`fixture error: ${EN} has no line that starts with "## "`); process.exit(2); }

const cjk = zhText.split("\n").filter((l) => /\p{Script=Han}/u.test(l)).length;
if (cjk < 30) fail(`${ZH} has ${cjk} lines with a Chinese character; 30 or more make it a Chinese text`);
if (zh !== en) fail(`${ZH} has ${zh} lines that start with "## ", and ${EN} has ${en}; the two counts must be the same`);
const missing = missingCommands(zhText);
if (missing.length) fail(`${ZH} does not name ${missing.map((c) => `\`onus ${c}\``).join(", ")} (write \`onus <command>\` or \`onus.mjs <command>\`)`);
ok(`${ZH} has ${zh} "## " sections, as ${EN} has, names each of the ${COMMANDS.length} commands (${COMMANDS.map((c) => `onus ${c}`).join(", ")}), and has ${cjk} lines in Chinese`);
