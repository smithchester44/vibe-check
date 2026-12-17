---
name: ui-direction
description: 'Derive a visual direction and design tokens from what the product is and who uses it, before any styling, and record them in DESIGN.md as a design contract. Use for "set a design direction", "pick a palette", "design tokens", "make it look designed", "it looks generic", "restyle", before a renovation''s restyle, or at the start of a new project.'
---

# ui-direction

Decide the look from the product, not from trends, and write it down as configuration the next agent is checked against.

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo (`docs/...` when working inside vibe-check itself). Rules live in `$KIT/docs`, tools in `$KIT/tools`. Read `$KIT/docs/ui/process.md` (sections 1, 3 and Design contract) and `$KIT/docs/ui/craft.md` (Tokens first, Type, Colour roles) first.

## Steps
0. **Read the foundation decision** (top of `vibe-check/report.md`, or ask Question 2 of `$KIT/docs/ui/foundations.md` if you are on your own and the person is present). The reference product sets the target for density, spacing, radius, type scale, edges (borders or shadows) and motion: start from its row in `foundations.md` and write those traits as tokens. The product itself still sets character, world, colour, moments and signature: borrow the reference's feel, never its logo, brand colour, illustrations or licensed typeface. No reference (told not to ask): use the recommended one and say so.
1. **Read what exists.** Token files, CSS variables, theme config, brand assets, an existing `DESIGN.md`. If a real contract or brand exists it **is** the direction: adopt it exactly and only fill gaps. Keep a brand colour that is genuinely the brand.
2. **Profile.** Marketing page, app screen or component in a system; one line.
3. **Five lines:** Product (one sentence), Character (two or three concrete words; never clean, modern, sleek, minimal, premium), World (the place or material it belongs to), Moments (the one or two places per screen that get the richness), Signature (one recurring detail only this product would have).
4. **Plan the tokens:** 4 to 6 named colours with roles and where each came from; neutrals tinted toward the world's hue; one accent under ~5% of any viewport with an `-ink` pair at 4.5:1; faces and their roles; type scale; spacing scale; radius by role; shadow and gradient policy; motion durations and easing; light, dark or both and why.
5. **Anti-default gate.** For each line ask: would I have chosen this for any similar product? If yes, change it and say what changed. Copying the reference product wholesale is a default too: its density and edges, yes; its colour and signature, no. Check against second-order defaults (`tells.md` COL-11, LAY-13) and the direction log.
6. **If the user is present,** show the audit summary, the direction and one alternative; wait for a choice.
7. **Write** `DESIGN.md` (template in `process.md`, Design contract, with the Foundation and Reference lines) and the token file (`:root` plus one block per theme, role names, OKLCH ramps). Map the CSS framework's utilities onto the tokens so its raw palette is unavailable. Add accepted brand values to `.slopscan.json` `allow`.
8. Do not restyle screens here: that is `deslop`. The component kit's theme is set from these tokens by `component-kit`.

## Exit criteria
- `DESIGN.md` exists with the five lines, the token table with sources, refused tell ids, and a direction-log entry.
- One token file is the single source; contrast pairs computed and at least 4.5:1 (3:1 for large text, icons, rings, field edges) in every theme.
- No token value is a framework default unless the contract says why.
