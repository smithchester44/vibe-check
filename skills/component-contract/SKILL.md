---
name: component-contract
description: 'Audit, build or fix an interactive primitive (button, menu, select, combobox, dialog, popover, tooltip, tabs, toast, field, disclosure, table, nav) against its behaviour contract for keyboard, focus, ARIA, dismissal, states and motion. Use for "build a dropdown/modal/tooltip", "fix the menu keyboard", "focus is lost", "Escape closes everything", "make this accessible", or the behaviour step of a vibe-check.'
---

# component-contract

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo (`docs/...` when working inside vibe-check itself). Rules live in `$KIT/docs`, tools in `$KIT/tools`. Contracts: `$KIT/docs/ui/contracts.md` (the shared overlay machinery first, then the primitive's block); visual states: `$KIT/docs/ui/craft.md` (States).

## Modes
- **Audit:** report only, one line per failed contract item.
- **Fix or build:** change code to satisfy every item.

## Steps
1. **Find every instance** of the primitive (component files and ad-hoc copies). Several hand-rolled copies are a finding: one shared implementation, used everywhere.
2. **Prefer the platform:** native `<button>`, `<select>`, `<dialog>`, `popover`, `<details>` before custom code; reuse the project's existing primitive before writing a new one.
3. **Check each item** of the contract in a real browser: keyboard map, focus in and out, ARIA roles and states, dismissal through the shared layer stack, outside press, touch, reduced motion, state attributes, no layout shift. Use the keyboard, not only the mouse.
4. **Fix** at the shared level (the overlay machinery, the press and hover handling) so every member inherits it.
5. **Verification map:** for each invariant, name the test (unit, DOM or Playwright) that fails if a member forks the behaviour; add the missing ones with `tdd`.

## Exit criteria
- Every contract item for the primitive passes, or is listed with why not.
- Escape closes only the topmost layer, focus returns to the opener, every control has an accessible name and a visible focus ring.
- Tests exist for the invariants that would regress silently.
