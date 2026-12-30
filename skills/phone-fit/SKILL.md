---
name: phone-fit
description: 'Make a screen work on a phone: change its shape for a thumb and a small screen, not just stack the desktop layout. Use for "optimise for mobile", "it is bad on my phone", "make it responsive", "too much scrolling", "mobile overhaul", or when a render-audit reports MOB findings or G58 to G63 fail.'
---

# phone-fit

Keeps every feature, word and route. Changes where things sit, how much is shown at once and what shape they take. The desktop stays as it is unless asked.

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo (`docs/...` when working inside vibe-check itself). Rules live in `$KIT/docs`, tools in `$KIT/tools`. Rules: `$KIT/docs/ui/mobile.md`; gates G58 to G63 in `$KIT/docs/ui/gates.md`.

## Steps
1. **Look first.** Screenshot every screen at 390x844 with touch on, before changing anything. Run `node $KIT/tools/render-audit.js <urls> --widths 390,320`. For each screen write: the job done here on a phone, where the first real content starts (px from the top), and how many screens long it is.
2. **Rank.** Work on the screens used most on a phone, and on what they share (page header, dialog, menu, select, tabs): one shared part fixes every screen.
3. **Pick the new shape** of each part from the table in `mobile.md`. Write the choices in `DESIGN.md` before building.
4. **Build in this order:** shared parts, then the frame (bars, navigation), then lists, then records, then forms, then spacing and type. Same markup for both sizes where you can; a hook or container query only where the structure changes.
5. **Try it with a thumb.** Drive the main job with real taps in a browser (touch on), including: open and come back, filter, fill a form, open each sheet. Fix what a tap cannot reach.
6. **Test it.** Add that run to the project's own tests at phone size. Update tests that name the old layout to do the same job the new way; never loosen them.
7. **Compare.** Repeat step 1's screenshots and numbers. Check the desktop is unchanged, both themes, 320px, and 844x390.

## Exit criteria
- No P0 or P1 MOB finding at 390 or 320, or each has a waiver with its reason.
- Before and after for every screen: where content starts, and how many screens long.
- The main job was done by tapping, and a test in the repo now does it.
- The report says what was not tried on a real phone.
