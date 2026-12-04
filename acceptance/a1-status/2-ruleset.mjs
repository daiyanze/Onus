// The "Setup" section says the setting is a ruleset (or branch protection) with a required status check.
import { fail, setupSection } from "./setup-section.mjs";

const { prose } = setupSection();
if (!/rule\s?set|branch protection/i.test(prose)) fail('the "Setup" section does not say the setting is a ruleset (or branch protection)');
if (!/requir\w*[^.\n]{0,80}status|status[^.\n]{0,80}requir/i.test(prose)) fail('the "Setup" section does not speak of a required status check');
console.log('PASS: the README "Setup" section says the setting is a ruleset (or branch protection) with a required status check');
