---
name: ui-audit
description: 'Audit an interface for machine-made tells, missing states and accessibility failures, and produce an evidence-backed punch list without editing anything. Use for "audit the UI", "does this look AI-generated", "what makes this look vibe coded", "UI review before we fix", "find the slop", or step 4 of a vibe-check.'
---

# ui-audit

Report only. Never edit files in this skill. A clean audit is a valid result: do not manufacture findings.

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo (`docs/...` when working inside vibe-check itself). Rules live in `$KIT/docs`, tools in `$KIT/tools`. Read `$KIT/docs/ui/tells.md` and `$KIT/docs/ui/gates.md`; process in `$KIT/docs/ui/process.md` sections 1, 2 and 5.

## Steps
1. **Pre-flight.** Find what renders each screen (files, components, tokens, framework config) and any design contract (`DESIGN.md`, token file, brand). If a contract exists, flag drift **from it**, not the brand's own choices. State the profile in one line.
2. **Mechanical scan.** `node $KIT/tools/slop-scan.js <ui paths> --json` (add `--config .slopscan.json` if present). Treat hits as candidates.
3. **Render.** Start the app if possible (the project's dev command). For each screen at the widths `docs/ui/gates.md` lists (1440, 1280, 1024 and 390; plus 768, 320, and 1920 for capped layouts), in each shipped theme, with fonts awaited: screenshot and measure with `node $KIT/tools/render-audit.js <url> --widths 1440,1280,1024,390,320 [--theme dark]` (or paste the snippet printed by `--snippet` into the console), plus axe-core. Tab through and screenshot focus; force loading, empty and error states with mocks where you can. If the app cannot run, say so and tag findings `inferred`.
4. **Judge by hand** every tell group, including second-order defaults and the squint and silhouette tests. Judge clusters: fewer than about three co-occurring P0/P1 tells on a screen means it is fine.
5. **Punch list.** One line per finding: `P0|P1|P2  <tell or gate id>  <file:line or screen/selector or screenshot>  <why it reads as generic or what fails>  <code-certain|rendered|inferred>  <fix skill>`. Classify drift as missing token, one-off component, conceptual mismatch or local defect.
6. **Depth call:** heavy, light or none (process.md section 2), with the recommended passes.

## Exit criteria
- Every finding has an id, evidence and a fix skill; floor-gate failures are listed first.
- Screenshots saved with their paths listed (or a stated reason the app could not be rendered).
- No file in the target was changed.
