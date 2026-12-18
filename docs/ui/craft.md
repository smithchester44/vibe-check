# Craft rules

Positive rules for a designed interface. Numbers are starting points; a project's own good values win, and once recorded in its design contract they are the values to check against. Tells referenced by ID are in [tells.md](tells.md); interactive behaviour is in [contracts.md](contracts.md).

## Tokens first

- Every colour, font family, radius, shadow, duration, easing and spacing value comes from a token declared once (`:root` and one block per theme). No literals in components. This is what makes every other rule enforceable.
- Token names describe roles, not values: `--surface`, `--surface-raised`, `--ink`, `--ink-2`, `--muted`, `--rule`, `--accent`, `--accent-ink`, `--focus`, `--ok`, `--warn`, `--error`; never `--blue-500` in a component. When a component kit is adopted, its token names win (shadcn: `--background`, `--foreground`, `--primary`, `--muted`, `--accent`, `--border`, `--ring`, `--radius`): map these roles onto them and rename any of yours that collide with a different meaning (`docs/ui/kits.md`, step 6 of the shadcn install).
- Pair each surface with its text colour (`--surface` / `--surface-ink`, `--accent` / `--accent-ink`) so no rule paints a background without choosing its foreground.
- A CSS framework's utilities map onto the tokens; the framework's raw palette is not available to markup.
- Build ramps in OKLCH (or another perceptual space) so steps look even; 9 to 10 steps per hue.
- Variants of a component come from a variant map (one object of named variants and sizes), not ad-hoc class strings.

## Type

- One interface family, plus at most one partner with exactly one role (a display face for large heads, or a mono for code and ids). A third family only for a wordmark.
- A modular scale: apps 1.125 to 1.2 (for example 12, 13, 14, 16, 18, 20, 24, 30); marketing 1.2 to 1.25 from a 16px body. Fixed sizes in apps; fluid `clamp()` only for display heads.
- Body 14 to 16px in apps, 16px in prose and on mobile inputs; labels one step smaller in the same face; nothing functional under 11px; line-height 1.4 to 1.6 for body (a little more for a serif body), 1.0 to 1.15 for display.
- Two or three weights, far apart (400 and 600, or 400 and 500 with 600 for rare emphasis); none under 400; headings 500 to 600. Hierarchy from size, colour and placement before weight. Never change weight on hover or selection.
- Letter-spacing 0 under 16px; negative only for display (about -0.02em from 40px, -0.03em from 56px, never below -0.04em).
- Sentence case everywhere; capitals only for a wordmark or a deliberately uppercase display system.
- `text-wrap: balance` on headings, `pretty` on paragraphs; measure 45 to 75ch for prose.
- `font-display: swap`, a metric-matched fallback, only the weights used, subset files, preload above-the-fold fonts, `font-synthesis: none`, `-webkit-text-size-adjust: 100%`.
- Heading levels follow the outline; size comes from the scale, not the tag.

## Spacing and layout

- A 4px grid: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128. Inside a control 4 to 12; related items 4 to 8; groups 12 to 24; sections 32 to 64 (marketing sections 80 to 128).
- Start with too much space and remove it; separate with space, then background tints, then hairlines, before borders.
- Same thing, same size: every row in a list one height and gap; every card in a row one padding.
- Gap for siblings, padding for insets, margin only to break the flow. Logical properties (`margin-inline-start`) so right-to-left works.
- Grid for page structure, flex inside components; shrinking children `min-width: 0`; icons and images `flex-shrink: 0`; image tracks `minmax(0, 1fr)`. Let CSS size things; do not measure in JS what CSS can lay out.
- Padding follows density: compact panels ~16, cards 20 to 24, page edges 24 to 32.
- App shell: top bar 56 to 64 tall; sidebar 240 to 280 only when there are more than about seven destinations; content capped ~1440 to 1600; nav rows 32 to 36 with 2 to 4 between; section labels closer to their items (about 8 below) than to the section above (about 24).
- No empty grid cell and no single orphan on the last row: change the column count.
- Every desktop side column collapses into a menu or disclosure under ~60rem; tables keep the identifying column and the action column in view on a phone (stack rows as labelled blocks or pin the first column).
- Respect safe areas on mobile; no stray scrollbars; check mobile, laptop and ultra-wide (zoom out to 50%).

## Colour roles

- One neutral ramp, tinted very slightly toward the product's world: canvas, raised, sunken or well, hairline, three text roles (primary, secondary, muted). In apps the surfaces stay essentially neutral; colour lives in the accent, the data and the one or two content moments.
- One accent, a signal not a fill: primary action, current selection, focus, the key number or series. Under ~5% of any viewport. A paired `--accent-ink` that reaches 4.5:1 on it.
- Focus colour on the accent's hue, at 3:1 against every surface it is drawn over.
- Semantic colours (positive, warning, negative, info) toned to sit in the palette, hue-consistent across their states, always paired with an icon or word.
- Contrast: body 4.5:1 (aim for 7:1), large text, icons, focus rings and field edges 3:1, measured against the painted background. APCA is a useful second opinion.
- Text on a coloured surface is a tinted version of that surface's hue, never neutral grey.
- Gradients: none, or one tonal shift inside one hue; never hue to hue; at most three stops.
- Design in greyscale first: if the hierarchy does not hold without colour, colour will not save it.

## Borders, shadows, elevation

- Climb a ladder and use the lowest rung that works: whitespace, then a hairline (`--rule`, roughly ink at 6 to 10%, crisp and semi-transparent), then a tinted well with no border, then a card (border or shadow, never both at full strength). Declare each surface's elevation once.
- Cards only for content that is independently interactive or of a different kind. Never a card in a card; never a white card on a tinted page by reflex.
- Shadows neutral, offset and small, ideally two layers (a tight darker one and a large soft one): something like `0 1px 2px rgb(0 0 0 / .05)` for raised, `0 8px 24px rgb(0 0 0 / .06)` for floating. More elevation means larger offset and blur. Only floating layers (menus, popovers, dialogs, toasts) get the larger one.
- Perceived and actual order agree: what looks higher is the higher layer. One z-scale: base, raised, dropdown, sticky, overlay/modal, toast, tooltip. The app root gets `isolation: isolate` so page z-indexes cannot interleave with portalled layers.
- Focus and selection rings are not elevation: they trace the owning shape (a `box-shadow` ring follows the radius), never a shadow tier.
- Radii by role and concentric when nested (child radius = parent radius minus padding, never larger); one shape character across the system.

## Depth and texture

The ladder above keeps a screen from being noisy. Its opposite failure is the flat screen: canvas, sidebar, list, open item and buttons all on one tone, nothing lit and nothing lifted, so nothing says where to look (tell COL-15). A working app needs at least three surface levels, each with a job, in every theme it ships:

| Level | What sits there | Light | Dark |
|---|---|---|---|
| Sunken | chrome: sidebar, rails, the list behind a queue | a step darker than the canvas, a fine grain | darker than the canvas, a fine grain |
| Canvas | the page behind the work | a hair off white | the theme's background |
| Raised | the surfaces being worked in: a list pane, a table block, a record | the card colour, a lit top edge, a small two-layer shadow | a step lighter than the canvas, a faint lit top edge, a darker shadow |
| Stage | the one object being worked on now (the open email, the record in the panel) | raised, with a longer soft shadow | lighter again, a deeper shadow |
| Float | menus, popovers, dialogs, toasts | the largest shadow | lightest, the deepest shadow |

- Depth points the focus: the brightest, most lifted surface is read first. Spend it on the work, never on decoration or on every card (CMP-3 still holds: one edge language per surface, large shadows only for what floats).
- Lightness carries the order in dark mode (each step up is lighter), shadows support it; in light mode shadows and the lit edge carry it, the lightness steps support it.
- Material on controls: a filled primary has a lit top edge, a faintly shaded bottom and a sheen of the same hue (a white-alpha gradient, never a hue-to-hue one); an outlined control has a raised face. Pressed controls sink (scale 0.97).
- The open row is a surface of its own: an accent tint, a 2px bar on its leading edge, the lit edge. Hover stays one quieter signal.
- Texture lives in the chrome only: a grain under 5% visible, as a layer below its content, never over content or fixed to the viewport (ICN-6), plus a top-lit tonal gradient. Content surfaces stay clean so text keeps its contrast.
- Every contrast target is checked on each level, not only the canvas.
- Reference implementation: [`templates/ui/feel.css`](../../templates/ui/feel.css) (classes `feel-chrome`, `feel-canvas`, `feel-raised`, `feel-stage`, `feel-selected`, `feel-solid`, `feel-control`).

## Density and alignment

- Density is the design in tools: controls 32 to 40px tall; rows 32 compact, 36 default, 40 to 44 touch.
- Visual size and target size are separate: hit targets at least 24px everywhere and 44px (48 on coarse pointers) for primary touch controls, extended with a pseudo-element rather than visual size.
- Fixed-height and content-sized controls in one row share a baseline and apparent height.
- Things line up: icons in one column with a fixed box width, labels on one line, numbers right-aligned in one column; adjust 1px optically where perception beats geometry.
- Tables before cards for anything with more than a few records.

## Hierarchy

- Each screen has one thing that is obviously first (the squint test: blur to 25% and the order survives).
- Each local action group has one primary; secondary and tertiary actions get progressively less weight; destructive is not automatically big and red unless deleting is the view's main job.
- De-emphasise secondary content (lighter colour, smaller, lighter weight) rather than shouting the primary.
- Adjacent text roles differ visibly (size, weight, colour or position), not by one pixel.
- A heading's space above is at least twice its space below.
- Richness goes to content, not chrome: one bright moment per screen (a real chart, a figure set large, the product's own object).

## Working apps versus marketing pages

- In a working app the product's world lends four things only: type, palette, density and one named signature detail. Layout, navigation model and controls stay the platform's standard ones (tables with sortable headers, tabs, selects).
- A grey screen with one accent is not restraint; it is the category default without the category's polish. Spend the richness on the content moment.
- Design comps with realistic data and units, and at least one real non-happy state (an alert, a degraded row, an empty filter).
- A headline number that moves over time shows its recent history.
- Marketing gates (hero, fold, word budget) step aside on app screens; legibility, density and states lead.

## States

Every control, all eight:

| State | Treatment |
|---|---|
| Default | base styling |
| Hover (inside `@media (hover: hover)` or a JS hover flag) | one signal: a colour or surface step; overlays combine with the surface rather than replacing it |
| Focus-visible | ring 2px solid `--focus`, offset 2px (inset on inputs), instant, 3:1 |
| Active/pressed | one step darker, or a 1px drop, or scale 0.97 to 0.98; clears on release; never persists |
| Disabled | attribute or `aria-disabled` + reduced emphasis + `cursor: not-allowed`; no hover or pressed response; focusable with a reason when it needs to explain itself |
| Loading | inline spinner, `aria-busy`, label still readable, dimensions unchanged |
| Error | error colour on the edge, message, `aria-invalid`, never colour alone |
| Success | the result itself, from the server; no toast when visible |

Data regions add: loading (a skeleton mirroring the final layout), empty, error, partial or stale, no permission, full. Design the sparse and the dense case too.

## Tables

- Horizontal rules only, no outer border or card around the table, no zebra unless rows are very wide.
- Sentence-case header cells at the label size that never wrap, not uppercase.
- Numeric columns right-aligned with tabular figures; units in the header, not in every cell.
- Row height from the density scale; hover, selected and focused rows distinguishable.
- Sorting shown on the `th` (`aria-sort`); filters and sort state in the URL.
- Low-priority columns hide at narrow widths; the row's name and its action stay.
- Every table has empty, loading (skeleton rows) and error states; long tables paginate or virtualise.

## Numbers and charts

- `tabular-nums` on every number that compares; one locale-aware formatter per kind (currency, percent, count, date) via `Intl`.
- One precision per column; a change always names its baseline; units with a non-breaking space; large numbers abbreviated consistently.
- Real figures only; a gap is marked as a gap.
- Choose the form from the question: a single value is a stat; a few values compared are bars; change over time is a line; parts of a whole are one stacked horizontal bar or a list with thin bars; two units are two small charts, never two y-axes. More than about seven categories becomes a table.
- A stat card is a label, a figure and a change with its baseline. No icon coin, sparkline or arrow unless it carries data.
- Colour: one accent on the series or point that matters, others in neutral steps; multi-series as a lightness ramp of one hue in a fixed order; series also distinguishable without colour.
- Marks flat: bars at most ~24px thick, rounded only at the data end and at most 2px; 1px solid gridlines, 3 to 5 of them; bars start at zero, a zoomed axis is annotated.
- Text in ink or muted, never in series colours; a swatch beside each label; label lines directly instead of a distant legend; muted axis labels in sentence case at the label size (the SVG keeps `max-width` at its viewBox, or text is HTML).
- Every chart has a tooltip and a table view or data-table equivalent.

## Dark mode

- A second designed rendering of the same tokens, never an inversion. Canvas 12 to 18% lightness, ink 92 to 96%, hue unchanged, accent chroma down and lightness up a little.
- Elevation by lightness (raised surfaces lighter than the canvas), a faint lit top edge and inset hairlines; shadows deeper than in light mode but supporting, never carrying the order alone ([Depth and texture](#depth-and-texture)).
- Every contrast target holds in both themes; hairlines checked against raised surfaces, not only the canvas.
- Optionally reduce body weight slightly (light on dark reads heavier).
- `color-scheme`, `<meta name="theme-color">`, themed selection, caret and scrollbar, an SVG favicon that follows `prefers-color-scheme`; the theme read before first paint.
- Choose light, dark or both from where the product is used, not from its category.

## Motion

Should it animate at all:

| Frequency | Rule |
|---|---|
| Used dozens or hundreds of times a day (command palette, shortcuts, menus opened from the keyboard, list edits, context menus) | no animation |
| Used often | reduce or remove |
| Occasional (dialogs, drawers, toasts) | standard motion |
| Rare or first-time | delight is allowed |

Never animate keyboard-initiated actions or theme switches. Every animation has a job: spatial continuity, state change, explanation, feedback, or softening a jarring change. Otherwise cut it.

Durations (three or four tokens per app):

| Use | Duration |
|---|---|
| Press feedback, colour, tick | 100 to 160ms (~120) |
| Hover, tooltip, small popover | 125 to 200ms |
| Menu, dropdown, select | 150 to 250ms |
| Dialog, drawer, accordion, one entrance | 200 to 450ms (most UI under 300) |
| Toast enter | ~400ms |

Exits run at 60 to 75% of the entrance. Stagger 30 to 60ms (up to 80), at most about six items, once, never blocking interaction.

Easing:
- Enter and exit: ease-out (a strong one such as `cubic-bezier(0.23, 1, 0.32, 1)` or `cubic-bezier(0.22, 1, 0.36, 1)`). Never ease-in on UI arrivals.
- Movement on screen and toggles: ease-in-out (strong: `cubic-bezier(0.77, 0, 0.175, 1)`); a drawer can use `cubic-bezier(0.32, 0.72, 0, 1)`.
- Hover and colour: `ease`. Progress and constant motion: linear.
- No bounce or overshoot on state (0 to 0.3 only for playful or drag-to-dismiss).

Mechanics:
- Only `transform` and `opacity` (plus colour, background, border for hover; `clip-path` and small `filter` blur when cheap). Never `transition: all`; no per-frame layout.
- Use transitions, which retarget mid-flight, for anything that can be toggled quickly; keyframes restart from zero.
- Never enter from `scale(0)`: start at `scale(0.95)` and `opacity: 0`. Popovers scale from the trigger (`--transform-origin`), modals from centre. Press: `:active { transform: scale(0.97) }` with a 160ms ease-out transition. Scale effects stay proportional to the element.
- Enter with `@starting-style` (a `data-mounted` attribute as fallback); a 2px blur can hide an imperfect crossfade; keep blur under 20px.
- Asymmetric timing: slow when the user is deciding (hold-to-confirm ~2 s linear), fast when the system responds (~200ms ease-out).
- Two clocks: a discrete change (which item) uses a timed ease; continuous input (pointer position, drag) uses a spring or direct tracking. Hit areas are tested against the rest position, never the animated one, so hover never flickers.
- Loops only for loaders or live state; stop off-screen; pause on hover and focus; a pause control past 5 s.
- Reduced motion: keep opacity and colour changes, drop movement, scale and position; busy states still read as busy without motion.
- Anchor-scroll with an offset for sticky headers; restore scroll on Back.
- Review at 2 to 5x slow motion, and again the next day.

Feedback that keeps the eye (reference: [`templates/ui/feel.tsx`](../../templates/ui/feel.tsx) and `feel.css`):
- **Confirm success on the element that was pressed.** It grows a little and a ring spreads from it (about 500ms), then settles. Never swap it for another element ("Done" text, a different button, a toast): the eye loses the place (MOT-12). An action that removes its own row needs no flourish; the row leaving is the answer.
- **Icons crossfade with a blur**, never a hard swap: both stay mounted, the old one fades, blurs and shrinks while the new one sharpens in, about 200ms (MOT-13). A hard swap reads as a glitch; a blur reads as a morph. A disclosure turns one chevron rather than swapping two.
- **Rubber-band past the edge.** Moving past the first or last item (a key, a swipe, a drag) gives a few pixels and comes back; a scroll container keeps the platform's elastic overscroll (MOT-14). A dead stop feels broken; resistance feels real.
- **Reveal with mass.** Fades are fine for small things; an occasional arrival that matters (a side panel, a toast, a new row, an expanding section) enters with a wipe from the side it comes from (`clip-path`), with a short fade (MOT-15). Never for what is used all day.
- **Stage the focus.** One thing loud at a time: while a person edits in the work area, the rest dims (opacity and saturation down, back on hover, never a trap); an overlay dims what is behind it (MOT-16). If everything is loud, nothing is.
- **Frequency decides how much.** The more often an action is used, the less it animates: keyboard-started actions and actions done dozens of times a day get the state change and nothing else (MOT-11).

## Interaction laws

- **Doherty threshold:** every action answers within 400ms. Show the change at once (optimistic, with rollback, STA-2); when the real answer takes longer, the control that started it shows it is working, in place, from 400ms (a spinner crossfaded into its icon, or a sweep along its foot). Never an artificial wait, and never a spinner flashed for less than that (STA-6, STA-10).
- **Fitts's law:** time to hit a target grows with distance and shrinks with size. The primary action of a work area is the largest control there and sits next to the thing it acts on (the approve control beside the draft, not across the screen); frequent actions sit close together, destructive ones a little apart; hit areas at least 24x24, 44x44 on touch (CMP-24).
- **Hick's law:** decision time grows with the number of choices. One primary per area, at most about five visible actions in a toolbar, the rest in an overflow menu; long lists of options get search or grouping (CMP-25).

## Content and copy

- Write from the user's side, active voice, the same name for the same action everywhere (verb plus object).
- Inline help before tooltips; explanations behind an info affordance, content never hidden.
- Empty states prompt the first action; errors say what happened, why if known, and what to do.
- Typographic quotes, a real ellipsis, non-breaking spaces between number and unit, no dashes in UI copy.
- Locale-aware dates, numbers and currency; the document `<title>` reflects the context.

## Performance that shows

- Virtualise long lists; reserve image space with width and height; preload above-the-fold fonts and images.
- Move heavy work off the main thread.
- A write should answer in under ~500ms; otherwise show progress where the action happened and update optimistically with rollback.
