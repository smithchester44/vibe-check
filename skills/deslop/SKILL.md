---
name: deslop
description: 'Fix an interface''s machine-made tells in a fixed order of passes (correctness, spacing, colour, icons, copy, type, layout, details, visuals, motion), re-screenshotting after each, without breaking behaviour. Use for "deslop the UI", "fix the slop", "make this look less AI", "make it look designed", "apply the audit", or step 6 of a vibe-check. Not for code clean-up (use cut-complexity).'
---

# deslop

Work from an audit punch list (run `ui-audit` first if there is none) and a direction (`ui-direction` first if there is no `DESIGN.md` and the fix will restyle).

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo (`docs/...` when working inside vibe-check itself). Rules live in `$KIT/docs`, tools in `$KIT/tools`. Read `$KIT/docs/ui/process.md` section 4, `$KIT/docs/ui/craft.md` and the relevant entries of `$KIT/docs/ui/tells.md`.

## Passes (finish each across every screen before the next)
0. **Correctness:** broken tasks, fake success (STA-2), layout defects (LAY-1), missing states (STA-1, CMP-1).
1. **Spacing:** the 4px scale, grouping gaps, heading spacing.
2. **Colour:** tokens only, tinted ramp, one accent; glows, gradients, glass and stripes out.
3. **Icons:** one SVG set, one size per role; emoji and symbol glyphs out; names on icon-only controls.
4. **Copy:** swap test, plain verbs, real labels, honest numbers or marked gaps, useful empty and error text.
5. **Type:** scale, roles, sentence case, tabular numerals, no tracked caps.
6. **Layout:** alignment, hierarchy, proportions; keep sections and their order unless asked.
7. **Details:** radii, eight states, badges, tables, charts.
7b. **Depth:** after stripping, put depth back with jobs: chrome sunk with a fine grain, the work raised, the open object staged, the open row a surface, material on controls, in every theme (COL-15; `templates/ui/feel.css`, kits.md "Feel").
8. **Visuals:** the one rich moment, from real product or data; never filler.
9. **Motion:** last; budget and reduced-motion path from craft.md; feedback that keeps the eye (success on the pressed element, icons crossfaded, edges that give, wipes for arrivals, the rest dimmed while editing) and the Doherty, Fitts and Hick laws (MOT-12 to MOT-17, STA-10, CMP-24, CMP-25; `templates/ui/feel.tsx`).

## Rules while fixing
- Never break working code, props, routing, data flow or accessibility; never invent facts (leave a marked gap); never swap one decoration or trend for another; keep the real brand.
- Use the project's framework, components and tokens; reuse before adding; a missing token goes into the token file, not inline.
- After each pass: run the project's checks, `node $KIT/tools/slop-scan.js` on the touched paths, re-screenshot the affected screens, and commit (`vibe-check: deslop <pass>` during a vibe-check).
- Light density: polish only what was found; keep palette, type and layout.

## Exit criteria
- Every punch-list item is fixed, waived with a reason in `DESIGN.md`, or listed as left with why.
- Before and after screenshots per screen; slop-scan P0 count is zero; project checks pass.
- A fresh-context `ui-review` has been requested for each restyled screen.
