# Coverage of a3-hook

- not verified: `onus verify --hook`: for a Stop hook of Claude Code or Codex. (The checks run the command; no runtime runs it as its Stop hook, so they do not see that exit 2 keeps the agent at work.)
- not verified: `fail` or `tamper`: exit 2, with what did not pass on stderr (the same text `onus run` gives the agent). (Check 1 sees exit 2 and the name of the check on stderr, not that the text is the one of `onus run`.)
- not verified: `hooks/hooks.json` in the plugin calls it. (Check 5 reads the file as text; no runtime loads the plugin, and the path in the command is not resolved.)
- not verified: `hooks/hooks.json` holds a Stop hook that calls `onus verify --hook`, and `npm run plugin` packs it. (Check 5 reads the `plugin` script of package.json for the word `hooks`; it does not run the pack and look in `onus.plugin`.)
- not covered: The README says it is an option: it keeps the agent in one session; `onus run` and CI do not need it.
