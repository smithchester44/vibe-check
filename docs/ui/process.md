# Process

How to take an interface from "generated" to "designed": read, audit, decide a direction, fix in fixed passes, verify in a browser, review in fresh context, and encode what you decided so it holds.

Tool paths are relative to the vibe-check kit; in a repo where vibe-check installed its rules, the scans are vendored as `scripts/slop-scan.cjs` and `scripts/code-scan.cjs`. The skills that run each stage: `ui-audit` (pre-flight and audit), `ui-direction` (direction and contract), `deslop` (fix passes), `ui-review` (fresh-context gate), `component-contract` (one interactive primitive).

## 1. Pre-flight: read before you judge

1. Find what renders the screen: files, components, tokens, framework config. Read the files; never judge from a description.
2. Look for an existing contract: a design-system doc, a token file, brand assets, a `DESIGN.md`, palette or style config. If one exists it **is** the direction: adopt it, match it exactly, and derive only what it leaves open.
3. Set the profile and state it in one line, because it decides how hard to push:
   - **marketing page:** full strength;
   - **app screen or dashboard:** density, legibility and states lead; marketing gates (hero, fold, word budget) step aside; the platform's standard layout and controls stay ([craft.md](craft.md#working-apps-versus-marketing-pages));
   - **component inside a design system:** surgical; report system-level issues separately.
4. Run the app and look at it. Screenshots of the real thing beat reading code.

## 2. Audit first: the punch list

1. Run the mechanical scans: `node tools/inspect.js <repo>` runs them all and writes the report; or `node tools/slop-scan.js <paths>` alone (regex tells; `--json` for machine output; exit 1 on P0, `--strict` also on P1), plus the project's lint and axe-core.
2. Run the browser measurement: `node tools/render-audit.js <url> --widths 1440,1024,390` (Playwright; `--theme dark` for the dark theme; `--snippet` prints a version to paste into the console) at each width and theme (contrast against the painted background, tap target size, tabular numerals, horizontal overflow, focus-visible, fonts actually loaded), plus screenshots.
3. Walk every tell group in [tells.md](tells.md) by hand for what scanners cannot see, including the second-order defaults (COL-11, LAY-13).
4. Record each finding as one line:
   ```
   <tell ID>  <file:line or screen/selector>  <why it reads as generic>  [code-certain | rendered | inferred]
   ```
   `inferred` means not confirmed in a browser.
5. Read the density honestly and choose the depth:
   - **heavy** (many tells across colour, type, icons and copy): full pass;
   - **light** (mostly designed, a few tells): polish only what was found, keep palette, type and layout, and put bigger ideas in the report as suggestions;
   - **none:** say so, suggest at most two or three refinements with exact values, and stop. Never change a good screen just to make it different.

Classify each drift finding by the level it should be fixed at: **missing token** (add it to the system), **one-off that should be a shared component**, **conceptual mismatch** (the screen models the task wrongly), or **local defect**. Fix at that level.

## 3. Direction

Write five lines before touching anything, derived from what the product does and who uses it, never from what is trending:

- **Product:** what it does and for whom, one plain sentence.
- **Character:** two or three concrete words ("calm, exact, a little warm"). "Clean", "modern", "sleek", "minimal" and "premium" are banned: they describe every template.
- **World:** the place or material the product belongs to (a ledger, a dispatch board, a workshop). It sets the neutral tint, the accent and what the rich moment is.
- **Moments:** one or two places per screen that get the richness (the main chart, the key figure, the queue's open item).
- **Signature:** one small recurring detail only this product would have, used consistently and nowhere else.

Then a short plan: 4 to 6 named colours with roles, the faces and what each does, the layout idea in one sentence, and the tell IDs deliberately refused. For each choice, say where it came from; a choice with no source in the product's world was taken off a list.

**Anti-default gate.** For every line ask: would I have arrived here for any similar product? If yes, change it and say what changed. Compare against the second-order defaults and against the last few directions in the log. When a person is present, show the audit, the direction and one alternative, and wait before editing.

## Design contract

Record the direction as configuration so the next screen and the next agent are checked against it mechanically. A `DESIGN.md` at the repo root (or wherever the project keeps design docs):

```markdown
# Design contract

## Direction
Product: ...
Character: ...
World: ...
Moments: ...
Signature: ...
Profile: marketing | app | component
Foundation: <the kit and stack chosen in the foundation decision, docs/ui/foundations.md>
Reference: <the product it should look and feel like, and the traits taken from it>

## Tokens (source of truth: <path to token file>)
Colours (role: value, why): canvas, raised, well, rule, ink, ink-2, muted, accent, accent-ink, focus, ok, warn, error
Type: families and roles; scale; weights
Spacing scale; control heights; row heights
Radius by role; shadow policy (which surfaces, which tier); gradient policy
Motion: durations, easings, what never animates
Themes: light | dark | both

## Decisions that override the tells
- <tell ID>: kept because <reason tied to the product>

## Waivers (screen-specific)
- waive <gate id>: <evidence>; <reason about this screen>

## Direction log
- <date>: <one-line summary of the direction taken>
```

Once a palette is declared, the question inverts: flag colours and radii **off** the declared system (drift), and stop flagging the brand's own choices. Put allow-listed brand values in `.slopscan.json` so `slop-scan` stops reporting them.

## 4. Fix in passes, in order

**Pass 0, correctness first.** Broken tasks, misleading state (STA-2), rendered layout defects (LAY-1) and missing states (STA-1, CMP-1). Nothing visual matters while a task is broken or a screen lies.

Then the visual passes. Finish each across the whole screen before starting the next:

1. **Spacing.** Everything reads differently once the rhythm is right.
2. **Colour.** Tokens, ramp, one accent; remove glows and gradients.
3. **Icons.** One set, one size; emoji and symbol glyphs out.
4. **Copy.** Before type and layout, because a heading's length decides its size and place.
5. **Type.** Scale, roles, case, numerals.
6. **Layout.** Alignment, hierarchy, proportions; keep sections and their order unless asked.
7. **Details.** Radii, states, badges, tables, charts.
8. **Visuals.** The one rich moment; real product or real data, never filler.
9. **Motion.** Last: it should fit a screen that already works still.

Then code cleanup (the `cut-complexity` skill).

Rules while fixing:
- Never break working code, props, routing, data flow or accessibility.
- Never invent facts; leave a marked gap.
- Never replace removed decoration with new decoration, or swap one trend for another (glass, grain, neon, bento).
- Keep the product's real brand.
- Work in the project's own framework and components; reuse existing primitives and tokens before adding new ones.
- Re-screenshot after each pass.

## 5. Verify in a real browser

Source cannot tell you what was painted. A token value is not the colour on screen once translucent layers composite; a class string is not the rendered size once something overrides it.

- Render at 1440, 1280, 1024, 768 and 390 (and 1920 for capped layouts), in each shipped theme, with webfonts awaited (`document.fonts.ready`), and screenshot. Capture and measure through the same path (device-metrics emulation): headless window sizing can lie about narrow layouts.
- Measure with `tools/render-audit.js` and axe-core (WCAG 2.2 A/AA) in both themes: horizontal scroll, text overlap, clipped and squeezed text, text sizes, contrast against the painted background, tap targets, row alignment, distinct sizes, weights, colours, radii and durations. Overlap needs a rectangle-intersection pass; contrast needs compositing.
- Tab through every screen and screenshot focus states; force loading, empty and error states with mocks; toggle `prefers-reduced-motion` and JavaScript off; feed worst-case data (long names, huge numbers, empty strings, many rows).
- Look at it: silhouette test (reduced to blocks, could this be any product?), squint test (does the hierarchy survive?), palette count (more than ~3 hues competing with no job each?).
- Budget it: one batched inspection, one fix batch, at most one confirming round per review. Render a handful of times, not dozens.

## 6. Review in fresh context

The thread that built a screen is its weakest reviewer. Hand a separate reviewer only the screenshots, the source and [gates.md](gates.md), not the reasoning. Its first word decides:

- `recapture`: the screenshots are wrong or missing a width, theme or state;
- `rebuild`: the direction is wrong;
- `fix`: ranked findings, at most about eight;
- `ship-check`.

Fix what is real, recapture, and score each finding yourself: `resolved`, `partial`, or `unresolved` with a reason. For a polish of an existing screen ask one narrower question: does anything here still read as machine-made?

## 7. Encode decisions; do not just write them down

- Turn every enforceable rule into a check (a lint, a regex in CI, a test, a token type) whose message names the replacement. Delete the prose rule once the check exists and has been seen to fail on a real violation. Prose rules decay; checks do not.
- Wire `node tools/slop-scan.js` into the project's check command or CI so P0 tells fail the build.
- When the same design correction comes up twice, write it into the design contract as a rule, then into a check.
- Keep the direction log so the next run does not converge on the same look.
- Write component behaviour as contracts ([contracts.md](contracts.md#contract-format)) with a verification map.

## 8. Report

State the profile, the direction, the audit count before and after, a few lines per pass on what changed, every claim or figure that needs confirming, every slot left for real material, and the gates waived with their reasons. A fabricated pass is itself slop.
