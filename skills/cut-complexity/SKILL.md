---
name: cut-complexity
description: 'Cut unrequested structure, dead weight, hand-rolled standard library and narrating comments from a diff or module without changing behaviour; or audit CI, hooks and instruction files for rules that cost more than they prevent. Use for "simplify", "deslop the code", "clean this up", "this feels padded", "too much abstraction", "remove the comments".'
---

# cut-complexity

For interface tells use `deslop`; this skill is for code. **Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo. Rules live in `$KIT/docs`. Principles P5 to P8 and anti-patterns 1 to 15 and 38 to 46 in `$KIT/docs/eng/`.

## Steps
1. Scope to the current diff (or the modules a vibe-check finding names) unless told otherwise. Never delete tests, real error paths or edge-case branches.
2. Tag each finding with one label:
   - `delete`: dead code, unused flexibility;
   - `stdlib`: hand-rolled thing the standard library ships (name it);
   - `native`: a dependency or code doing what the platform does (name the feature);
   - `speculative`: one-implementation abstraction, unused config, one-caller layer;
   - `shrink`: same logic in at least 5 fewer lines (show it).
3. Comments: review them as a reader who did not write them. Keep licence headers, public API contracts, links explaining an outside constraint, and behaviour forced by something you cannot change. A comment explaining a surprise in our own code is a refactor flag: rename, extract or retype until it is unnecessary. A "do not remove" comment becomes a test, type or lint where possible.
4. Remove leftover debug output, commented-out code, unused imports and parameters.
5. Apply in small commits; rerun the checks after each.

**Audit mode (CI, hooks, instruction files):** read-only; rate each candidate KEEP, NARROW, REMOVE or UNKNOWN with its cost, the harm it uniquely prevents, and how to undo the cut. Never remove a guard against irreversible harm.

## Exit criteria
- Net lines removed reported; checks still green; behaviour unchanged (same tests pass, none edited).
- No comment remains that restates the code.
