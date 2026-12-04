// R11: export writes a double quote inside a field as two.
import { check, want } from "./ledger.mjs";
check('R11: export writes the memo she said "hi" as "she said ""hi"""', (l) => {
  l.add("2026-01-04", "3", "books", 'she said "hi"');
  l.run("export", l.put("out.csv", ""));
  return want("the file", l.read("out.csv"), 'date,amount,category,memo\n2026-01-04,3.00,books,"she said ""hi"""\n');
});
