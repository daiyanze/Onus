// Each sprint: the checks skill writes REQUEST.md, the checks and COVERAGE.md; lock with --confirm (caps flags when the
// person gave other caps). One message with all the lists, then stop; after the one answer --confirmed for each sprint,
// each plan commit, each branch pushed before any work. A change for one sprint: lock again with `onus lock <sprint> --redo`
// and --confirm, show only that sprint. (Replaces 6-lock-confirm.mjs: --redo, not a delete of LOCK.json.)
import { need } from "./skill.mjs";

need("that the checks skill writes REQUEST.md, the checks and COVERAGE.md", /`checks` skill/i, /REQUEST\.md/, /COVERAGE\.md/);
need("the lock with --confirm", /onus lock <sprint>[^`]*--confirm`/);
need("the caps flags when the person gave other caps", /--max-runs/, /--max-minutes/, /--max-tokens/);
need("all the check lists together in one message, then stop", /all[^.]*lists[^.]*one message|one message[^.]*all[^.]*lists/i, /\bstop\b/i);
need("--confirmed with the person's words for each sprint", /onus lock <sprint> --confirmed "<the person's words>"/);
need("each plan commit", /plan commit/i);
need("each branch pushed before any work", /push[^.]*before any work/i);
need("a change for one sprint: onus lock <sprint> --redo with --confirm, show only that sprint", /A change asked for one sprint[^.]*`onus lock <sprint> --redo[^`]*--confirm[^`]*`/i, /only that sprint/i);
console.log("The split skill locks each sprint with --confirm, asks once for all lists, confirms, commits and pushes each, and redoes only a changed sprint with onus lock --redo.");
