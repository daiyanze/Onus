// CI: wait for the events of the PR, no polling loop; when red, change only the work (never a check, the lock or a
// test), run onus verify again and push; at most 3 rounds of CI fixes for one PR, then stop with the blocked form.
import { need } from "./skill.mjs";

need("to wait for the events of the PR", /events of the PR/i);
need("no polling loop", /no polling|do not poll|never poll/i);
need("to change only the work when a status is red", /red/i, /change only the work/i);
need("never a check, the lock or a test", /never a check, the lock or a test/i);
need("to run onus verify again and push", /`onus verify <sprint>` again/i, /\bpush\b/i);
need("at most 3 rounds of CI fixes for one PR", /at most (3|three) rounds/i);
need("then stop and report with the blocked form", /stop[^.]*blocked form/i);
console.log("The ship skill waits for PR events, fixes only the work, verifies and pushes, and stops after 3 rounds with the blocked form.");
