---
name: ui-review
description: 'Review a finished screen in fresh context against the pass/fail gates and return recapture, rebuild, fix or ship, with at most about eight ranked findings. Use for "review this screen", "is this ready to ship", "UI gate review", "second opinion on the design", or before calling any screen done.'
---

# ui-review

The thread that built a screen is its weakest reviewer. Run this in a fresh context (a subagent or a new session) given only the screenshots, the source paths and the gate list, never the builder's reasoning.

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo (`docs/...` when working inside vibe-check itself). Rules live in `$KIT/docs`, tools in `$KIT/tools`. Gates: `$KIT/docs/ui/gates.md`; tells: `$KIT/docs/ui/tells.md`; contract: the target's `DESIGN.md`.

## Steps
1. **Check the inputs.** Screenshots at 1440, 1024 and 390 in every shipped theme, focus states, and loading, empty and error states. Missing or wrong: answer `recapture` and list what is needed.
2. **Mechanical gates:** `node $KIT/tools/slop-scan.js <paths>` and `$KIT/tools/render-audit.js` results (run them if not supplied).
3. **Walk the gates** in order, floor first. Judge clusters, not single hits. For a polish of an existing screen ask the narrow question: does anything here still read as machine-made?
4. **Verdict, first word of the reply:** `recapture`, `rebuild` (direction wrong), `fix` (ranked findings, at most about eight, each `G<n> tier evidence fix`), or `ship-check`.
5. **After fixes:** the builder scores each finding `resolved`, `partial` or `unresolved` with a reason, and recaptures.

## Exit criteria
- A one-word verdict, then findings with gate ids and evidence; floor gates must all pass for `ship-check`.
- Waivers checked against the format in gates.md; any floor-gate waiver rejected.
