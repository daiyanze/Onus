# Proves: the version is 0.27.0 in package.json, package-lock.json (both places) and plugin.json.
set -e
node -e '
const r = (f) => JSON.parse(require("fs").readFileSync(f, "utf8"));
const l = r("package-lock.json");
const v = [r("package.json").version, l.version, l.packages[""].version, r(".claude-plugin/plugin.json").version];
if (v.some((x) => x !== "0.27.0")) { console.error(v.join(" ")); process.exit(1); }
console.log("The version is 0.27.0 in each place.");'
