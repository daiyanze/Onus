import * as cp1 from "./cp1.mjs";
import * as cp2 from "./cp2.mjs";
import * as suite from "./suite.mjs";
import * as theme from "./theme.mjs";
import { isTheme } from "../lib/workspace.mjs";

export function grade(checkpoint, dir, ws) {
  if (ws?.task) return suite.grade(dir, ws);
  if (isTheme(checkpoint)) return theme.grade(checkpoint, dir, ws);
  if (checkpoint === "cp1") return cp1.grade(dir, ws);
  return cp2.grade(dir, { ...ws, variant: checkpoint === "cp2-buggy" ? "buggy" : "clean" });
}
