# Review gates

A pass/fail audit for a finished screen. Run at 1440, 1280, 1024 and 390 wide (plus 768, 320, and 1920 for capped layouts), in every theme that ships.

## Tiers and checks

| Tier | Meaning |
|---|---|
| **F** floor | never ships failing; cannot be waived |
| **R** reflex | fix, or waive with a written reason that names this screen |
| **P** polish | answer it; never blocks |

| Check | How it is settled |
|---|---|
| **M** mechanical | regex or lint (`node tools/slop-scan.js`) |
| **B** browser | measurement in a real browser (`tools/render-audit.js`, axe-core, screenshots) |
| **J** judgement | a reviewer looking at the rendered screen |

## Waivers

Kept beside the code (or in the design contract), one line each:

```
waive <gate id>: <evidence the guard holds>; <reason about this screen>
```

- A waiver naming a floor gate is rejected.
- A waiver with no evidence or a generic reason ("brand choice") is rejected.
- The same gate waived on three screens is a house style: move it into the design contract and stop waiving it.

## Calibration

Report a screen as clean when fewer than about three P0/P1 tells co-occur and every floor gate passes. A clean audit is a valid result; do not manufacture findings.

---

## Honesty and content
| # | Tier/Check | Gate | Tells |
|---|---|---|---|
| G1 | F/J | No invented metric, testimonial, logo, rating, trend or sample data presented as real. | CPY-1, VIZ-5 |
| G2 | F/J | No success state without a real request and answer; optimistic changes roll back on failure. | STA-2 |
| G3 | R/J | Swap test: no heading or subhead survives unchanged with a competitor's name swapped in. | CPY-2 |
| G4 | R/M | No hype vocabulary, greeting headline or exclamation mark in interface text. | CPY-3, CPY-4, CPY-11 |
| G5 | R/M | No placeholder identities (lorem ipsum, Jane Doe, Acme, avatar and photo placeholder services). | CMP-12 |
| G6 | P/M | No dashes, raw `...`, trailing periods on labels or Title Case labels. | TYP-9, TYP-12, CPY-9 |

## Colour and surface
| # | Tier/Check | Gate | Tells |
|---|---|---|---|
| G7 | F/M | No colour or font-family literal outside the token block. | COL-3, DRK-5 |
| G8 | F/M | No hue-to-hue gradient; no gradient text. | COL-1, COL-2 |
| G9 | F/B | Body text at least 4.5:1; large text, icons, focus rings and field edges at least 3:1; measured against the painted background, in every theme. | DRK-1, COL-13 |
| G10 | R/M | No coloured glow shadow, blurred blobs, aurora or radial washes behind content; no text shadows. | COL-4, COL-14 |
| G11 | R/B | Accent covers under ~5% of any viewport; one primary-filled control per local group. | COL-7, CMP-8 |
| G12 | R/M | Neutrals tinted; no pure black or white surfaces; not the framework's default palette or radius. | COL-3, COL-5, COL-6 |
| G13 | R/J | Not a second-order default (cream + terracotta + serif, near-black + acid accent, emerald as purple-avoider, editorial costume) without a stated reason. | COL-11, LAY-13 |

## Type
| # | Tier/Check | Gate | Tells |
|---|---|---|---|
| G14 | F/M | No tracked uppercase labels or eyebrows at 15px or under; no one-accented-word headings. | TYP-1, TYP-2 |
| G15 | R/B | At most ~8 font sizes, 3 weights and 2 families (plus one single-role outlier) in running use. | TYP-3, TYP-4 |
| G16 | R/B | No running text under 12px, no functional text under 11px; prose measure 45 to 75ch; leading at least 1.3. | TYP-7 |
| G17 | R/B | Every comparable number in tabular figures, one format per column. | TYP-6 |
| G18 | R/M | Heading levels not skipped. | TYP-13 |
| G19 | P/B | Declared fonts actually loaded; no visible fallback. | TYP-11 |

## Layout and spacing
| # | Tier/Check | Gate | Tells |
|---|---|---|---|
| G20 | F/B | No horizontal page scroll, overlapping, clipped or squeezed text at any tested width. | LAY-1 |
| G21 | F/M | No card inside a card. | LAY-2 |
| G22 | R/M | Spacing on the 4px scale (at most three documented optical nudges). | LAY-5 |
| G23 | R/B | Equal things equal: one row height and gap per list, one padding per card row, footers aligned in equal rows, icons in one column. | LAY-7, LAY-4 |
| G24 | R/B | Headings at least twice as far from what precedes them as from what they head; gaps grow with grouping level. | LAY-6 |
| G25 | R/J | One obvious first thing (squint test); not the stock template shape. | LAY-3, LAY-8 |
| G26 | R/B | At 1920 the container is capped and grids keep their column count; at 390 nothing important is hidden and tables keep name and action columns. | LAY-9, LAY-12 |
| G27 | P/J | Consistent with the other screens: radius, buttons, nav, type and colour identical across routes. | LAY-11 |

## Components and icons
| # | Tier/Check | Gate | Tells |
|---|---|---|---|
| G28 | F/M | No emoji or symbol characters as icons; one icon set, one size per role, icons in text colours. | ICN-1, ICN-2, ICN-4 |
| G29 | F/B | Every interactive element has a visible, instant focus-visible ring at 3:1; nothing removes an outline without a replacement. | CMP-1, MOT-9 |
| G30 | F/B | Every control has an accessible name (axe `button-name`, `link-name`, `label` pass); decorative SVG hidden. | ICN-7 |
| G31 | F/B | Hit targets at least 24x24 everywhere and 44x44 on touch for primary controls (visual size may be smaller). | |
| G55 | F/B | Every action shows a visible change within 400ms; one still waiting past 400ms shows it is working on the control that started it; no artificial waits. | STA-6, STA-10 |
| G56 | R/J | Each work area's primary action is its largest control and sits beside the object it acts on; at most about five visible actions per toolbar, one primary. | CMP-8, CMP-24, CMP-25 |
| G32 | R/B | All eight states present on every control type on the screen; controls in a row share height; loading and selection never change size or weight. | CMP-1, CMP-9, CMP-14 |
| G33 | R/M | No stock effect-library components, fake window chrome or traffic-light dots. | CMP-6, CMP-7 |
| G34 | R/J | Radius by role, nested radii concentric; one edge language per surface (border or shadow). | CMP-2, CMP-3 |
| G35 | R/J | Badges and dots only for real, changing state; no icon coins. | CMP-4, CMP-5 |
| G36 | R/J | Nothing essential is reachable only on hover; every action works by keyboard and on touch. | STA-9 |
| G37 | P/J | Undo instead of confirm for reversible actions; confirm with the object's name for irreversible ones. | CMP-10, STA-8 |

## States and data
| # | Tier/Check | Gate | Tells |
|---|---|---|---|
| G38 | F/J | Every data region has loading, empty, error and full states, each drawn and reachable in a test harness. | STA-1, CPY-10 |
| G39 | R/B | No layout shift when a state changes (error text, spinner, status icon, focus). | STA-3 |
| G40 | R/J | Charts use the right form, flat marks, one accent on what matters, zero baselines, a table view or tooltip, text in ink not series colour. | VIZ-2 to VIZ-8 |
| G41 | R/J | No KPI wall: stats are label, figure and change-with-baseline only. | VIZ-1, CPY-7 |

## Overlays and interaction
| # | Tier/Check | Gate | Tells |
|---|---|---|---|
| G42 | F/B | Escape closes only the topmost layer; focus returns to the opener; backdrop dismissal needs press and release on the backdrop. | |
| G43 | R/B | Floating layers are never clipped by an ancestor and flip at edges. | |
| G44 | R/B | Tooltips: delayed on hover, immediate on focus, hoverable, Escape-dismissible. | MOT-9 |
| G45 | R/J | Toasts only for failures and invisible effects; errors persist with a retry. | CMP-11 |

## Motion
| # | Tier/Check | Gate | Tells |
|---|---|---|---|
| G46 | F/M | Every animation has a `prefers-reduced-motion` fallback; content is visible with JavaScript off. | MOT-1, MOT-8 |
| G47 | F/M | No `transition: all`; no animation of width, height, top, left, margin or padding. | MOT-2 |
| G48 | R/M | No decorative loops (pulse, ping, shimmer, float), no bounce or overshoot on state, no per-card hover lift, no count-up figures, no animation on keyboard-initiated or high-frequency actions. | MOT-3 to MOT-7, MOT-11 |
| G49 | R/B | At most ~4 distinct durations and one easing family on the screen. | MOT-10 |
| G53 | R/J | Success shows on the element that was pressed (it grows, a ring spreads), never by swapping it out; icons crossfade with a blur; keyboard navigation rubber-bands at its ends; occasional arrivals wipe in; the rest dims while the work area is edited. | MOT-12 to MOT-16 |
| G54 | R/M | No interface motion of 500ms or longer outside loaders. | MOT-17 |

## Phones
Rules and reasons: [mobile.md](mobile.md). At 390x844 and 320 wide, with touch on.

| # | Tier/Check | Gate | Tells |
|---|---|---|---|
| G58 | F/B | Text fields are at least 16px on touch, zoom is never blocked, and nothing takes focus by itself. | MOB-2, MOB-3 |
| G59 | R/B | Fixed and sticky bars together take at most a quarter of a phone screen (a third at 320 wide); app shells use `dvh`, not `100vh`. | MOB-4, MOB-5 |
| G60 | R/J | The first screen shows the work: real content starts in the top third, and the main action is in reach of a thumb. | MOB-6 |
| G61 | R/J | Parts changed shape, not just width: one pane at a time, filters behind one button, dialogs and menus as sheets, a question and its answer on one screen. Nothing important was dropped. | MOB-6 |
| G62 | F/J | The main job was done by tapping, in a browser with touch on: no control under another element, Back returns to the same place, no field or button behind the keyboard. | |
| G63 | R/B | Headings keep their order at 390: no lower heading is larger than the one above it. | MOB-7 |

## Dark mode (when shipped)
| # | Tier/Check | Gate | Tells |
|---|---|---|---|
| G50 | F/B | Both themes pass G9 and G20; no `filter: invert`; raised surfaces lighter than the canvas in dark. | DRK-1 to DRK-3 |
| G57 | R/B | At least three surface levels with jobs in every shipped theme (chrome sunk, canvas, the work raised; the open object staged); texture only in the chrome. | COL-15 |
| G51 | R/B | No hard-coded white or black surfaces or chart colours that disappear in one theme; no flash of the wrong theme on load; browser surfaces themed. | DRK-5, DRK-6 |

## Process
| # | Tier/Check | Gate |
|---|---|---|
| G52 | F/J | A fresh-context review (a reviewer that did not build the screen, given only screenshots, source and this list) has returned `ship-check`, or every finding it raised is resolved or answered. |

## Report format

One line per failing gate:

```
G<n> <tier> <screen or file:line>  <what fails, measured value if any>  <fix or waiver>
```

Then: gates passed, gates waived (with the waiver lines), floor gates failing (must be zero to ship).
