import * as suite from "./suite.mjs";
import * as theme from "./theme.mjs";
import { isTheme } from "../lib/workspace.mjs";

export function grade(checkpoint, dir, ws) {
  if (ws?.task) return suite.grade(dir, ws);
  if (isTheme(checkpoint)) return theme.grade(checkpoint, dir, ws);
  throw new Error(`unknown checkpoint ${checkpoint}`);
}
