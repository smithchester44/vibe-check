This is the vibe-check kit. Most sessions here change the kit, so the working agreement is loaded and the procedure is not:

@templates/AGENTS.md

- Paths in the agreement that start with `.vibe-check/docs/` are `docs/` here, and `scripts/*.cjs` are `tools/*.js`.
- Asked to run vibe-check on a repo? Read `AGENTS.md` first and follow it.
- Check a change to the kit with `node tests/run.js`.
- Releasing a change? Raise `version` in `.claude-plugin/plugin.json`: plugin installs stay on the old copy until it changes.
