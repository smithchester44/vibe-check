# The tells

A catalogue of the marks that make an interface read as machine-made, each with why it reads that way, the fix, and how to detect it. Framework-agnostic: where a detection example names Tailwind, a component kit or a CSS property, that is because generated code usually contains it, not because the rule depends on it.

## Three ideas under everything

1. **A tell is a default nobody chose.** It is evidence of an unmade decision, not proof a model wrote it, and not automatically wrong. Fix it; never accuse.
2. **Judge clusters, not single hits.** One gradient is not slop. A violet gradient plus the default font plus three icon cards plus a pill badge plus fade-up-on-scroll is a template. Below roughly three co-occurring P0/P1 tells, report nothing and say the screen is fine.
3. **Quiet chrome, rich content.** Generated UI spreads colour and effects over the chrome (backgrounds, buttons, borders, labels). Designed UI keeps the chrome neutral and spends its richness on one or two pieces of real content: a chart drawn with care, a figure set large, the product's own object.

The brief and the brand win. A brand that really is violet keeps its violet; a requested centred hero is built well. Record such decisions in the design contract (see [process.md](process.md#design-contract)) so they stop being flagged.

## How to read an entry

Each entry: **what it looks like**, *why it reads as generated*, **Fix**, **Detect**. `[P0]` marks the most damaging tells (a layperson notices, or it is a correctness or access failure); unmarked entries are P1 unless they say otherwise. Strongest first within each group.

Detection conventions:
- `src~` a regex over source (CSS, markup, JSX/templates, class strings). A hit is a candidate; confirm by rendering.
- `dom:` a check over `getComputedStyle` and layout in a real browser.
- `judge` needs a human or reviewer looking at the rendered screen.

`node tools/slop-scan.js [paths...]` runs the `src~` checks; `tools/render-audit.js` runs the computable `dom:` checks (contrast, target size, tabular numerals, horizontal overflow, focus-visible, fonts loaded, and the phone checks under 600px).

---

## Colour and surface

**COL-1 `[P0]` Hue-to-hue gradient**, especially violet/indigo to blue or pink, or cyan glow on near-black. On hero backgrounds, buttons, active nav items, logos.
*The single most recognised generated look; the training-set average of "modern SaaS".*
**Fix:** one flat ground; if a gradient is wanted, a tonal shift inside one hue (stops within about 20 to 40 degrees of hue), used once.
**Detect:** `src~ (linear|radial|conic)-gradient\(` then parse stops; flag two stops more than ~40 degrees of hue apart or in 240 to 330; `src~ \b(from|via|to)-(indigo|violet|purple|fuchsia|pink)-\d{2,3}\b`; `dom:` `backgroundImage` contains `gradient(` with chromatic stops far apart.

**COL-2 `[P0]` Gradient text.** A headline, number or wordmark filled with a gradient.
*Pure decoration on the element that most needs to be read.*
**Fix:** solid ink; emphasis from size, weight or a line break. Never a gradient fill on `::selection` either.
**Detect:** `src~ background-clip:\s*text` near `(color|-webkit-text-fill-color):\s*transparent`; `src~ \bbg-clip-text\b.*\btext-transparent\b`; `dom:` `backgroundClip` or `webkitBackgroundClip === "text"`.

**COL-3 `[P0]` The framework's untouched palette.** Stock `slate/zinc/neutral` greys, `indigo-500/600` primary, the component kit's default `--primary`, `--radius: 0.5rem`, `baseColor: "zinc"`.
*No palette decision was made; it is identical across thousands of apps.*
**Fix:** a palette mixed for this product (tinted neutrals, one accent with a reason), applied through tokens.
**Detect:** `src~ "baseColor"\s*:\s*"(zinc|slate|neutral|gray|stone)"`; `src~ --radius:\s*0\.(5|625)rem`; `src~ \b(bg|text|border|ring)-(indigo|violet)-(4|5|6|7)00\b`; compare `:root` token values with the kit's published defaults.

**COL-4 Coloured glow and wash.** Saturated `box-shadow` with zero offset and large blur, `drop-shadow` on icons, blurred orbs or aurora meshes behind content, radial spotlights, neon borders.
*Light from nowhere; it signals "AI product" and costs contrast.*
**Fix:** delete; depth from surface lightness steps and hairlines; shadows neutral, offset, small. Decorative glow that must stay never captures pointer events (`pointer-events: none`).
**Detect:** `src~ box-shadow:[^;]*0(px)?\s+0(px)?\s+\d{2,}px[^;]*(rgba?\(|#)` with a chromatic colour; `src~ \bshadow-(indigo|violet|purple|fuchsia|pink|blue|sky|cyan|emerald|teal)-\d+`; `src~ filter:\s*blur\(\s*[3-9]\d|\bblur-(2xl|3xl)\b` on absolutely positioned decoration; `dom:` boxShadow colour with chroma and blur of 16px or more.

**COL-5 Pure black or pure white as designed surfaces or text.** `#000`, `#fff`, `oklch(0% ...)` scattered through components.
*Untinted absolutes look raw next to anything else and make dark mode glare.*
**Fix:** tint paper and ink a little toward the anchor hue (OKLCH chroma about 0.005 to 0.015). White stays fine for text on a filled control.
**Detect:** `src~ #(000|fff)(000|fff)?\b|rgb\(\s*(0,\s*0,\s*0|255,\s*255,\s*255)\s*\)` outside the token block.

**COL-6 Zero-chroma greys beside a chromatic accent.**
*The neutrals and the accent come from two different worlds.*
**Fix:** tint the whole neutral ramp toward the anchor hue, at saturation low enough that a surface never reads as a colour.
**Detect:** token parse: neutrals with chroma 0 while an accent token exists.

**COL-7 Accent everywhere.** Coloured headings, icons, tinted cards, accent borders, accent badges, all at once.
*When everything is highlighted nothing is.*
**Fix:** one accent, a few percent of any viewport: the primary action, the current selection, focus, the one number or series that matters.
**Detect:** `dom:` sum the painted area of elements whose background or text colour equals the accent; over ~5% of the viewport is a smell, over ~8% a clear fail.

**COL-8 Many near-identical text tints.** Five slightly different lavenders or greys for body, meta, labels.
*Values typed one at a time.*
**Fix:** three text roles (primary, secondary, muted) from one ramp.
**Detect:** `dom:` distinct computed `color` on text nodes; more than ~6 is a smell, clusters within a small delta-E are the tell.

**COL-9 Glassmorphism by reflex.** `backdrop-filter: blur` plus translucent card plus white inner highlight, over a gradient.
*A trend applied where nothing passes underneath.*
**Fix:** a plain raised surface with a hairline; blur only where content really scrolls beneath (a sticky bar).
**Detect:** `src~ backdrop-filter:[^;]*blur|\bbackdrop-blur(-\w+)?\b`; `dom:` `backdropFilter !== "none"` on non-sticky elements.

**COL-10 Coloured accent stripe on cards.** A 2 to 4px left or top border in the accent on every card or alert, often on a rounded box.
*Shorthand for "this card is important"; it ranks nothing.*
**Fix:** drop it; rank with position, size and weight. A status needs an icon or a word, not a stripe.
**Detect:** `src~ border-(left|top):\s*[2-9]px\s+solid` with a chromatic colour; `src~ \bborder-[lt]-(2|4|8)\b` near a coloured `border-*` class.

**COL-11 Second-order defaults (the "tasteful" template).** Cream paper plus terracotta or clay accent plus high-contrast serif; near-black plus one acid green or vermilion; emerald or teal chosen only to avoid purple; orange plus serif.
*The anti-slop advice became training data. Swapping indigo for terracotta is the same unmade decision.*
**Fix:** derive the palette from the product's world ([process.md](process.md#3-direction)); if one of these is genuinely right, write down why.
**Detect:** token parse: paper with lightness over 90 and hue 55 to 105 plus an accent with hue 15 to 55; `src~ \b(bg|text|border|ring)-emerald-\d{3}\b` as the primary; compare with earlier runs' recorded palettes.

**COL-12 Red and green as the only signal.** Status shown by colour alone.
*Fails colour-blind users; reads as unconsidered.*
**Fix:** colour plus an icon, a word or a shape; semantic colours toned to sit inside the palette.
**Detect:** judge; `dom:` status elements whose only differing property between states is `color` or `background-color`.

**COL-13 Grey text on a coloured fill.** Neutral grey secondary text on a tinted or accent surface.
*Grey on colour looks dirty and usually fails contrast.*
**Fix:** secondary text on a coloured surface is a tinted, lower-emphasis version of that surface's own hue; every rule that paints a dark or coloured surface sets its text colour in the same rule.
**Detect:** `dom:` text whose colour has near-zero chroma over a background with chroma.

**COL-14 Text shadows and hard offset shadows.** `text-shadow` on UI text; solid offset block shadows (`4px 4px 0 #000`) as a style.
*Effects borrowed from posters and from a passing trend.*
**Fix:** none on text; elevation from the surface ladder ([craft.md](craft.md#borders-shadows-elevation)).
**Detect:** `src~ text-shadow:(?!\s*none)`; `src~ box-shadow:\s*-?\d+px\s+-?\d+px\s+0(px)?\s` with a non-zero offset and zero blur.

**COL-15 Flat and monotonal.** Sidebar, canvas, list, the open item and the buttons on one tone; no surface lifted, no edge lit, the selected row a faint tint; a screen that reads as a wireframe in both themes.
*The opposite failure to COL-4: decoration was stripped and nothing was put in its place, so nothing tells the eye where to look.*
**Fix:** at least three surface levels with jobs (chrome sunk with a fine grain, canvas, the work raised, the open object staged, floating layers highest), material on controls (lit top edge, pressed controls sink), the open row as its own surface; designed for each theme ([craft.md](craft.md#depth-and-texture), `templates/ui/feel.css`).
**Detect:** `dom:` no raised surface (a non-inset shadow) outside floating layers and the large regions of the screen within 8 points of lightness (L*) of each other (`tools/render-audit.js`); `judge` in each theme.

## Typography

**TYP-1 `[P0]` Tracked uppercase micro-labels and eyebrows.** Small capitals with wide letter-spacing above headings ("OUR FEATURES"), on table heads, nav, tags, stat labels ("PAID THIS MONTH"); kicker chips above a hero heading.
*The most reliable visual fingerprint of generated pages; it announces the next heading instead of saying anything.*
**Fix:** sentence case, the body face one step smaller, letter-spacing 0 to 0.01em. Delete an eyebrow that carries no fact; keep only a real label (a `<th>`, `<label>`, a date, a filename).
**Detect:** `src~ text-transform:\s*uppercase` in a rule that also has `letter-spacing:\s*0?\.[0-9]+(em|rem)|[1-9]px`; `src~ \buppercase\b.*\btracking-(wide|wider|widest|\[)`; `dom:` `textTransform === "uppercase"` and `letterSpacing > 0.03 * fontSize` and `fontSize <= 15px`.

**TYP-2 The one accented word.** One word in a heading set apart by colour, italic, a different face, weight, a highlighter band or underline ("Ship *faster*").
*After the eyebrow, the most common generated heading.*
**Fix:** a heading is one weight, one style, one colour; stress through a line break or a second line at a second size.
**Detect:** `src~ <h[1-3][^>]*>[^<]{0,200}<(span|em|i|mark|strong)\b[^>]*>[^<]{1,40}</\1>`.

**TYP-3 The default face as the only face.** Inter, Roboto, Arial, `system-ui` or the framework's bundled font (for example Geist on a Next.js starter) everywhere, at 400/500/600.
*Nobody picked it; a flat scale in one family has no voice.*
**Fix:** on marketing surfaces, a display face chosen for the product's character plus a body face. In dense apps a familiar sans is legitimate: what matters is a real scale and roles. Watch the "tasteful free font" set too (Space Grotesk, Geist, Syne, Sora, Instrument Serif, Fraunces, Plus Jakarta): fine faces, but first answers. An italic serif display face is the same reflex.
**Detect:** `src~ font-family:\s*['"]?(Inter|Roboto|Arial|Helvetica|system-ui)` as the first family; `src~ next/font/google[\s\S]{0,200}\bInter\(`; `dom:` distinct first `fontFamily` entries; one family with weights only in {400, 500, 600} is the tell.

**TYP-4 Too many sizes and weights, or heavy headings.** 800/900 headings, a dozen font sizes, weight doing all the hierarchy; or the opposite, a flat hierarchy where adjacent roles differ by one pixel.
*Hierarchy by shouting, or none; values typed as needed.*
**Fix:** a type scale (ratio about 1.125 to 1.2 in apps, 1.2 to 1.25 for marketing); at most three weights in running use; hierarchy from size and colour first.
**Detect:** `dom:` distinct computed `fontSize` on text nodes (more than ~8 is a smell), distinct `fontWeight` (more than 3), any heading at weight 800 or more, adjacent text roles within 1px and the same colour.

**TYP-5 Mono as costume.** Monospace on labels, captions, meta rows and table heads where the content is not code, an identifier or a measured figure.
*Borrowed "technical" texture.*
**Fix:** body face for labels; mono only for code, ids and aligned figures (and figures usually want the body face with tabular numerals).
**Detect:** `dom:` `fontFamily` matches a mono stack on elements whose text has no digits and no code characters.

**TYP-6 Figures without tabular numerals, or in mixed formats.** Columns of numbers that jiggle; `$48,210` beside `$124,860.40`; `07` beside `7`.
*Numbers are the product in most apps; mixed formats look assembled.*
**Fix:** `font-variant-numeric: tabular-nums` on every number that compares; one locale-aware formatter per kind of value; numeric columns right-aligned.
**Detect:** `dom:` cells and stat elements matching `/^[\d$£€.,%+\-\s]+$/` whose `fontVariantNumeric` lacks `tabular-nums`; inconsistent decimals within one column in the rendered text.

**TYP-7 Text that strains.** Running text under 12px, functional text under 11px, multi-line prose leaded under 1.3, prose measure over ~75 characters.
*Small grey text is how generated UIs fake density.*
**Fix:** body 14 to 16px in apps (16px on marketing and on mobile inputs), line-height 1.4 to 1.6, measure 45 to 75ch.
**Detect:** `dom:` `fontSize < 12px` on text; `lineHeight / fontSize < 1.3` on blocks over two lines; rendered line length over ~88 characters.

**TYP-8 Negative tracking on small text; tight leading on wrapped caps.** `tracking-tight` on 13px labels; uppercase display heads with `line-height` under 1.0 that collide when they wrap.
*Display settings applied at the wrong sizes.*
**Fix:** letter-spacing 0 under 16px; negative tracking only from about 40px, never below -0.04em; wrapped uppercase heads at line-height 1.0 or more.
**Detect:** `dom:` `letterSpacing < 0` and `fontSize < 16px`.

**TYP-9 Title Case Everywhere.** Buttons, headings, tabs and menu items in Title Case.
*Template voice; sentence case reads as a person.*
**Fix:** sentence case for everything except proper nouns.
**Detect:** rendered text of buttons and headings where every word over three letters starts with a capital.

**TYP-10 Italic for emphasis; italic display systems.** Random italic words, synthesised italics.
*Emphasis without a system.*
**Fix:** colour or weight for emphasis in UI; italic only for titles and quotations; `font-synthesis: none`.
**Detect:** `src~ <(em|i)\b` inside headings and buttons; `dom:` `fontStyle === "italic"` outside quotes.

**TYP-11 Fonts declared but not shipped.** A family named in CSS with no `@font-face` or link, silently falling back.
*The design you reviewed is not the one users see.*
**Fix:** load the files, `font-display: swap`, a metric-matched fallback; await fonts before screenshots.
**Detect:** `document.fonts.check('16px "Family"')` false for a declared family; compare the declared first family with the loaded set in `document.fonts`.

**TYP-12 Typographic punctuation left raw.** `--` or em/en dashes in UI copy (including a dash used as a label prefix), `...` for an ellipsis, straight quotes in prose, units split across lines.
*Small but cumulative; dashes in particular are a known generated-copy signal.*
**Fix:** commas, colons or full stops instead of dashes; a real ellipsis; curly quotes in prose; a non-breaking space between number and unit.
**Detect:** `src~ \s--\s|\u2014|\u2013` in visible strings; `src~ \.\.\.` in visible strings.

**TYP-13 Skipped heading levels.** `h1` then `h4` because the h4 looked the right size.
*Visual size chosen through semantics; the outline breaks for assistive tech.*
**Fix:** heading levels follow the document outline; size comes from the type scale, not the tag.
**Detect:** `dom:` walk headings in order and flag a jump of more than one level.

**TYP-14 Labels that add nothing.** "Date: Jan 4", "Email: a@b.com", a label above content that already says what it is.
*Form-thinking applied to display.*
**Fix:** let the value speak when its format makes it obvious; keep a label only where the value is ambiguous. (A form field always keeps its visible label.)
**Detect:** judge; `src~ >(Date|Email|Name|Status|Phone):\s*<` in display markup.

## Layout, spacing and composition

**LAY-1 `[P0]` Rendered layout defects.** Horizontal page scroll, text overlapping text, text clipped by its own box, text squeezed into a sliver (one word per line), content escaping the viewport at a common width.
*A page visibly broken at one width is worse than a generic one that works. These survive review because they appear at one breakpoint only.*
**Fix:** `min-width: 0` on flex and grid children that must shrink, `minmax(0, 1fr)` tracks, `overflow-wrap: break-word` on long tokens, `min-height` instead of fixed `height`, `overflow-x: clip` (not `hidden`, which breaks `sticky`) on html and body, never `100vw` widths.
**Detect:** `dom:` `documentElement.scrollWidth > innerWidth` at 1440, 1280, 1024, 768, 390; text rectangles intersecting by more than ~18% of the smaller; `scrollHeight > clientHeight` with `overflow: hidden` and no ellipsis; an element with 8+ characters, content width under 3x its font size, spanning 4+ lines.

**LAY-2 `[P0]` Card inside a card.** A bordered or shadowed box holding more bordered or shadowed boxes; a bordered box inside a tinted well.
*Containment as a reflex; it multiplies edges and eats space.*
**Fix:** one containment layer; group with space and hairlines first.
**Detect:** `dom:` an element with a non-transparent border or a box-shadow containing a descendant (not a control) with its own border or shadow and a different background.

**LAY-3 `[P0]` The marketing template shape.** Pill badge, centred H1, centred subhead, two centred buttons, then three equal icon-topped feature cards, logo strip, stats strip, testimonials, pricing with a "Most popular" ring, FAQ, email band, four-column footer. Also the hero-metric template (big number, small label, stat row, accent).
*It is the average page; swap the name and it fits any product.*
**Fix:** build from what this product's category actually shows (the menu, the record, the queue, the product itself); left-align long heads; one protagonist in the hero.
**Detect:** `src~ grid-cols-3|repeat\(\s*3\s*,` with 3+ `<svg` siblings each above a heading; a badge or pill class within ~400 characters before a centred `<h1>`; stock section names (hero, logos, features, how-it-works, testimonials, stats, pricing, FAQ, CTA): 5+ present is the tell.

**LAY-4 Equal tiles with equal content.** Rows of same-width cards, each with the same mini chart or icon-title-line, used as page structure.
*Template grids encode nothing about importance.*
**Fix:** rank: one wide primary item beside a narrow list, or compact stats above one large chart; vary width by importance.
**Detect:** `dom:` 3+ siblings of identical size and identical child structure; judge.

**LAY-5 Off-scale spacing.** `mt-[13px]`, `py-[11px]`, 7, 15, 22px values scattered through components.
*Typed per element, not chosen from a system.*
**Fix:** a 4px-based scale (4, 8, 12, 16, 24, 32, 48, 64, 96); a 2px step only for optical nudges inside controls; at most a handful of off-scale exceptions, each a nudge.
**Detect:** `src~ \b[mp][trblxy]?-\[\d+px\]|\bgap-\[\d+px\]`; `src~ (margin|padding|gap)[^;]*\b(1[13579]|2[1357]|[357])px`; `dom:` padding, margin or gap not divisible by 4.

**LAY-6 Uniform gaps, no grouping.** The same gap between a label and its field as between two sections; section labels equidistant from the content above and below.
*Space is not showing what belongs together.*
**Fix:** gaps grow with grouping level: inside a control 4 to 12, related items 4 to 8, groups 12 to 24, sections 32 to 64; a heading sits at least twice as far from what precedes it as from what it heads.
**Detect:** `dom:` for each h2 to h4, space above divided by space below under 0.75 is a crowded head; judge the rest.

**LAY-7 Misaligned rows and columns.** Card footers at different heights in an equal row; icons not in one column; numbers left-aligned; labels nudged with stray `translate`.
*The most common thing that makes a careful screen look amateur, and no style rule catches it.*
**Fix:** cards as flex columns with the body `flex: 1` so footers align; a fixed icon box width and icon-to-label gap; numeric columns right-aligned; optical adjustment of 1px where perception beats geometry.
**Detect:** `dom:` 3+ equal-size siblings whose last text child has different `top`; icons in a list with differing `left`.

**LAY-8 Everything centred.** Headline, paragraph, buttons and image on one centre axis; long multi-line headings centred.
*Centre is the default, not a choice.*
**Fix:** pick a primary axis; centre only one or two short elements; left-align anything over two lines.
**Detect:** `dom:` `textAlign === "center"` on blocks over two rendered lines.

**LAY-9 One container width everywhere, or no cap.** `max-w-7xl mx-auto` on every section; or no max width, so lines and grids stretch at 1920.
*No relationship between content kind and measure; or a layout that falls apart on big screens.*
**Fix:** cap the app shell around 1440 to 1600, prose at 45 to 75ch, tables may run wider; grids hold their column count above ~1440 and gutters grow instead.
**Detect:** `src~ max-w-(7xl|6xl|screen-xl)` 3+ times with `mx-auto` 3+ times; `dom:` at 1920 a text block wider than ~90ch or a container with no max width.

**LAY-10 Dead bands and thin sections.** Large empty bands under a short hero; a narrow column with half the screen empty; a section that is only a heading and one line.
*Small things scattered on a wide canvas read as unfinished.*
**Fix:** mass, not more words: a bigger real visual, a wider body, a merged section, or a statement set large.
**Detect:** `dom:` vertical gaps over ~160px between painted content inside one section; body width under 75% of the container below the hero.

**LAY-11 Design drift across screens.** Different radius, font, palette, nav or button style page to page.
*The strongest sign that each screen was generated separately.*
**Fix:** one token file and one component set; decisions in the design contract, linted.
**Detect:** `dom:` collect computed radius, font family and primary button background across every route and diff.

**LAY-12 App shrunk into a narrow centred card; marketing chrome in an app.** A dashboard rendered as a 960px card on a coloured backdrop; heroes and section rhythm inside a tool.
*Landing-page reflexes applied to a screen someone works in.*
**Fix:** the shell fills the viewport; a sidebar only when there are more than about seven destinations (240 to 280 wide), otherwise a top bar; content fluid and capped.
**Detect:** judge; `dom:` main content under ~60% of a 1440 viewport with nothing beside it.

**LAY-13 Editorial costume.** Broadsheet or magazine layouts (column rules, drop caps, newspaper mastheads) on a product that is not a publication.
*A second-order default: "not a SaaS template" became its own template.*
**Fix:** borrow the product's world for type, palette, density and one signature detail; keep the layout, navigation and controls the platform's standard ones.
**Detect:** judge.

## Components

**CMP-1 `[P0]` States missing or invisible.** No `:focus-visible`, outline removed with nothing instead, no hover, active or disabled state, disabled shown by opacity alone.
*An unfinished control and an accessibility failure.*
**Fix:** every control in all eight states ([craft.md](craft.md#states)); focus ring 2px, offset 2px, at least 3:1 against both the control and the page, appearing instantly.
**Detect:** `src~ outline:\s*(none|0)` without a `:focus-visible` rule in the same component; a file with `<button|<a |<input|onClick` and no `focus-visible|:focus\b|focus:`; `dom:` tab through and screenshot; a focused element with `outlineStyle === "none"` and unchanged `boxShadow`.

**CMP-2 Pills everywhere.** Search fields, buttons, cards, tags and badges all fully rounded; or one radius on every element regardless of role.
*Shape carries no meaning.*
**Fix:** radius by role (tags 4 to 6, controls 6 to 10, cards 12 to 16, panels 14 to 20, or a deliberately sharp system); nested radii concentric (inner = outer minus padding, never below ~4); full rounding only for avatars, switches and dots.
**Detect:** `src~ rounded-full|border-radius:\s*(9999|999|50%)` on non-avatar elements; `dom:` distinct `borderRadius`: one value everywhere, or radius at least half the height on containers.

**CMP-3 Radius plus shadow on every surface.** `rounded-2xl shadow-lg` on every card, panel and button; a 1px border under a wide soft shadow.
*Elevation without hierarchy; everything floats.*
**Fix:** one edge language per surface: a hairline border or a small neutral shadow, never both at full strength; large shadows only for things that float (menus, dialogs).
**Detect:** `src~ rounded-(xl|2xl|3xl)` within ~300 characters of `shadow-(md|lg|xl|2xl)`; `dom:` a visible border plus a box-shadow with blur of 24px or more.

**CMP-4 Icon in a tinted rounded square.** A small coloured coin holding a line icon above every feature, stat or heading.
*The stock feature-card glyph.*
**Fix:** drop the coin; an inline icon at text size, or no icon.
**Detect:** `src~ rounded-(md|lg|xl|2xl)` near `bg-\w+-\d{2,3}/(5|10|15|20)` near `(h|w|size)-(8|9|10|11|12|14)` wrapping an `<svg`.

**CMP-5 Badge soup.** `PRO`, `New`, `Beta` with emoji, glowing count pills, status chips on every row with no state behind them, decorative coloured dots before labels.
*Badges as decoration instead of information.*
**Fix:** a badge only for a real, changing state; counts as plain muted text; shortcuts as small keycaps.
**Detect:** count pill-styled elements per screen; `src~ \b(New|Beta|Pro|PRO|NEW|BETA)\b` near emoji or `rounded-full`; dots: `src~ (h|w|size)-(1\.5|2)\b.*rounded-full` before text with no status logic.

**CMP-6 Fake chrome.** Hand-drawn browser bars with traffic-light dots, fake OS title bars, phone or laptop frames around styled divs pretending to be the product.
*Imitation standing in for a real screenshot.*
**Fix:** a real screenshot in a `<figure>`, the real component at full fidelity, or nothing.
**Detect:** `src~ #ff5f57|#febc2e|#28c840`; three small coloured circles in a row in a header strip.

**CMP-7 Stock effect-library components.** Spotlight, beams, meteors, shimmer buttons, border beams, number tickers, sparkles, aurora backgrounds, retro grids, typewriter text, magic cards.
*Lifted wholesale; the same effects on every generated site.*
**Fix:** none, or one effect that belongs to this product.
**Detect:** `src~ \b(Spotlight|BackgroundBeams|AnimatedBeam|ShimmerButton|NumberTicker|BorderBeam|Meteors|SparklesCore|AuroraBackground|RetroGrid|TypewriterEffect|MagicCard|ShineBorder|RainbowButton|MovingBorder)\b`.

**CMP-8 More than one primary per area.** Two filled buttons side by side; three or more buttons in a hero; every toolbar action filled.
*Emphasis spread evenly is no emphasis.*
**Fix:** one filled primary per local group (a dialog is its own page); secondaries outlined or plain; destructive actions secondary unless deleting is the one job of that view.
**Detect:** `dom:` within one container, count buttons whose background equals the primary fill.

**CMP-9 Controls of mismatched height.** A 38px input beside a 44px button; a select and a button in one row at different heights; a spinner that changes button width.
*Rows that do not line up read as assembled.*
**Fix:** one control-height scale (for example 32/36/40 in apps); inputs match the button beside them; loading keeps width.
**Detect:** `dom:` sibling controls in a flex row with different `offsetHeight`; measure a button before and during loading.

**CMP-10 Modal for everything.** Confirm dialogs for reversible actions; modals where inline editing or a disclosure would do.
*Interrupting by default.*
**Fix:** reversible actions run at once with Undo (5 to 10 s); a modal only for focused tasks or irreversible actions (and those ask the user to type the object's name).
**Detect:** judge; count `confirm(` or confirm dialogs on reversible actions.

**CMP-11 Celebration toasts.** A toast for an effect the user can already see ("Saved!", "Copied!", confetti).
*Noise; teaches users to ignore the toasts that matter.*
**Fix:** silent success; the changed thing is the feedback, shown next to its trigger (a "Copied" label swap for 2 to 3 s). Toasts for failures and invisible effects only.
**Detect:** judge; `src~ toast\.(success)\(` after actions whose result is visible.

**CMP-12 Placeholder identities and media.** Dicebear or pravatar avatars, picsum images, grey `aspect-video` boxes, `Jane Doe`, `Acme`, `example@email.com` in shipped UI.
*The prototype never got real content.*
**Fix:** real data, real screenshots, or remove the slot; in a sample, values that read as samples.
**Detect:** `src~ dicebear|pravatar|boring-avatars|ui-avatars|robohash|randomuser\.me|placehold\.co|via\.placeholder|picsum\.photos|unsplash\.com/random`; `src~ \b(Jane|John) Doe\b|\bAcme\b|Lorem ipsum`.

**CMP-13 Builder fingerprints left in.** `lovable-tagger`, `v0.dev`, `bolt.new`, `<meta name="generator">`, starter README text in the UI.
*Evidence of tooling; harmless to design but worth removing from production.*
**Fix:** remove. Repo-level signs such as agent instruction files prove tooling, not bad design: mention, never accuse. (P2.)
**Detect:** `src~ lovable-tagger|lovable\.dev|gpt-engineer|v0\.(dev|app)|bolt\.new|<meta\s+name=["']generator`.

**CMP-14 Weight change on hover or selection.** A nav item or tab turning bold when hovered or selected.
*The label widens and everything beside it shifts.*
**Fix:** one weight across states; mark state with colour, a surface or an indicator.
**Detect:** `src~ (hover|aria-selected|\[data-(active|selected)\]|\.active)[^{]*\{[^}]*font-weight`; `dom:` measure width before and after hover or selection.

**CMP-15 Dead zones in lists.** Gaps between list items or menu rows where the pointer hits nothing.
*Clicks fall through between rows; hover flickers.*
**Fix:** pad the items, not the gaps; rows abut so the hit area is continuous.
**Detect:** `dom:` vertical gaps between interactive siblings in a list or menu greater than 0.

### Hand-rolled primitives

*A generated app builds its own dialog, menu, tooltip and toast for each screen; each copy gets keyboard, focus and dismissal wrong in its own way.* The fix for all of them is the stack's component kit ([kits.md](kits.md)), applied by the `component-kit` skill in the order the foundation decision ([foundations.md](foundations.md)) chose; [contracts.md](contracts.md) says what correct behaviour is. The `src~` rules below stay quiet in a file that imports a kit.

**CMP-16 Hand-rolled dialog.** `role="dialog"` or `aria-modal` on a `div` or `section`, with no `<dialog>` and no kit; its own Escape, focus and scroll code.
**Fix:** the kit's Dialog, or native `<dialog>` with `showModal()`; delete the hand-rolled focus and Escape handling.
**Detect:** `src~ <(div|section|aside|article|form)\b[^>]*\s(role=["'](alert)?dialog|aria-modal=)` in a file without `<dialog|showModal(` or a kit import.

**CMP-17 Hand-made modal backdrop.** A `fixed inset-0 bg-black/50` div (or `position: fixed; inset: 0; background: rgba(0,0,0,.5)`) laid behind a modal.
**Fix:** the kit's backdrop or `dialog::backdrop`; one layering system for every overlay.
**Detect:** `src~` a class string holding `fixed`, `inset-0` and a translucent black or grey background, or a CSS block with fixed position, zero inset and a translucent black background.

**CMP-18 Custom hover tooltip.** An element classed or named `tooltip` shown from `mouseenter` or `mouseover`.
*Keyboard users never see it; it covers what it explains; it never closes on Escape.*
**Fix:** the kit's Tooltip (opens on focus too, Escape closes it, describes its trigger), and only for supplementary text.
**Detect:** `src~ (class|id)=["'][^"']*tooltip` in a file with a mouse-enter or mouse-over handler and no kit.

**CMP-19 Hand-rolled menu.** A `role="menu"` or `.dropdown` list toggled by a click handler.
**Fix:** the kit's Menu: arrow keys, type-ahead, Escape, focus back to the button, closes on selection.
**Detect:** `src~ role=["']menu["']|class=["'][^"']*\bdropdown` in a file with a click handler and no kit.

**CMP-20 Clickable div or span.** `onClick`, `onclick`, `@click` or `on:click` on a `div` or `span` with no role.
*Not focusable, not announced, Enter and Space do nothing.*
**Fix:** `<button type="button">` for an action, `<a href>` for navigation, or the kit's Button.
**Detect:** `src~ <(div|span)\b[^>]*\s(onClick|onclick|@click|on:click)=` without `role=` in the tag.

**CMP-21 Checkbox-and-knob switch.** A hidden checkbox with a sibling knob moved by `peer-checked:translate-x` or `:checked + .slider { transform: translateX }`. (P2.)
**Fix:** the kit's Switch, or `<input type="checkbox" role="switch">` styled.
**Detect:** `src~ peer-checked:(after:)?translate-x-|:checked\s*\+\s*\.?(slider|switch|toggle)` with a `translateX`.

**CMP-22 Timer toast.** A fixed container classed or named `toast` or `snackbar`, filled and emptied with `setTimeout`. (P2.)
*Not announced, gone before it is read, errors vanish with it.*
**Fix:** the kit's toast (a live region, pauses on hover and focus, errors persist with a retry).
**Detect:** `src~ (class|id)=["'][^"']*(toast|snackbar)` in a file with `setTimeout` and a fixed position, and no kit.

**CMP-23 No component kit.** The app has an interface, no kit in its dependencies (or loaded from a CDN, or shadcn's `components.json`), and at least one of CMP-16 to CMP-22. Reported once for the project.
**Fix:** the foundation decision, then `component-kit`.
**Detect:** `tools/inspect.js` (project-level).

**CMP-24 The primary action small and far (Fitts's law).** The approve or send control is an icon the size of its neighbours across the screen from the draft it acts on; frequent actions scattered; targets under 24px.
*Time to hit a target grows with distance and shrinks with size: every use pays for it.*
**Fix:** the area's primary action is its largest control and sits beside the object it acts on; frequent actions together, destructive ones a little apart; hit areas at least 24x24, 44x44 on touch.
**Detect:** `dom:` the primary button's size against the others in its area and its distance from the edited field; `judge`.

**CMP-25 Too many choices at once (Hick's law).** A toolbar of eight equal buttons, every row action always visible, a settings page with every option open.
*Decision time grows with the number of choices.*
**Fix:** one primary per area, at most about five visible actions, the rest in an overflow menu; progressive disclosure for options; search or grouping for long lists.
**Detect:** `dom:` more than five visible buttons in one toolbar or row; `judge`.

## Icons, emoji, imagery

**ICN-1 `[P0]` Emoji as interface icons.** Emoji in nav, buttons, headings, list bullets, status, counts, greetings.
*The clearest sign of an undesigned interface; renders differently per OS and cannot be themed.*
**Fix:** one SVG icon set at one size and stroke, or no icon.
**Detect:** `src~ [\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]` (with the `u` flag) in visible strings; `dom:` text matching `/\p{Emoji_Presentation}|\uFE0F/u`.

**ICN-2 Symbol characters as icons.** Arrows, crosses, check marks, stars, envelope and phone glyphs, `&times;`, `&rarr;` used as icons or glued to labels ("Learn more" plus an arrow).
*Typographic shortcuts that misalign and change with the font.*
**Fix:** SVG icons with an accessible name where they act; in prose, words.
**Detect:** `src~ [\u2190-\u21FF\u2713-\u2717\u00D7\u2605\u2606\u260E\u2709\u27A4\u279C]|&(times|rarr|larr|check|hellip);` in markup; visible strings ending in an arrow character.

**ICN-3 Sparkles as "AI".** A sparkle glyph or icon on every AI feature.
*Usability testing found people do not read "AI" from sparkles; it is decoration.*
**Fix:** words that say what the feature does.
**Detect:** `src~ \u2728|\u2726|\u2727|\bSparkles\b`.

**ICN-4 Mixed icon sets, sizes, strokes and colours.** Two libraries; 14, 16, 20 and 24px icons in one list; icons in their own colours.
*Assembled from snippets.*
**Fix:** one set (a second only for brand marks), one size per role (for example 16 or 18 with a 1.5 stroke in text-sized UI), icons in the colour of their text role.
**Detect:** imports from 2+ icon packages; `dom:` distinct `svg` widths in one list; `svg` `stroke` or `fill` differing from the parent text colour.

**ICN-5 The worn generic set.** Zap, Rocket, Shield, BarChart, CheckCircle, Star, ArrowRight as feature icons.
*Chosen for availability, not meaning.*
**Fix:** an icon only where it aids recognition; otherwise none.
**Detect:** `src~ import\s*\{[^}]*\b(Zap|Rocket|Shield|BarChart3|CheckCircle2|Sparkles|Star)\b[^}]*\}\s*from\s*['"]lucide`.

**ICN-6 Decorative filler visuals.** Glossy 3D blobs, orbs, nebulas, floating cubes, glowing brains, robots, circuit lines; hand-drawn SVG "illustrations" of objects; empty gradient boxes where a picture should be; grain over the whole page; sparklines and progress rings as filler.
*Says nothing about the product.*
**Fix:** the product itself (a real screenshot or the real component), a real photograph, or type at scale; in apps, the rich moment is a real chart or figure, not an image.
**Detect:** large absolutely positioned elements with blur or gradient and no text; inline `<svg>` over ~120px with many paths and no `role="img"` or label; `src~ noise|grain` overlays fixed to the viewport. A fine grain as a layer under the chrome's own content is texture, not this tell ([craft.md](craft.md#depth-and-texture)).

**ICN-7 Decorative SVG without a name or `aria-hidden`.** Icons read aloud as "image" or as path data; icon-only controls with no label.
*An accessibility defect generated code makes constantly.*
**Fix:** decorative `aria-hidden="true"`; meaningful SVG `role="img"` plus a label; icon-only buttons get `aria-label`.
**Detect:** `dom:` `svg` without `aria-hidden` and without an accessible name; `button` or `a` with an empty accessible name (axe `button-name`, `link-name`).

## Copy and microcopy

**CPY-1 `[P0]` Invented proof.** Made-up metrics, testimonials, logo walls, star ratings, "Trusted by 10,000+ teams", round-number stat strips (`99.9%`, `10x`, `4.9`), trend arrows nobody measured.
*Dishonest, and readers can tell; the round numbers give it away.*
**Fix:** the real figure with its unit and source, a marked gap to fill, or nothing.
**Detect:** `src~ \b\d{1,3}(,\d{3})*\+|\b\d{2}(\.\d)?%|\b\d\.\d\s*(/\s*5|stars?)|\b\d{1,3}[kKM]\+` in visible copy; `src~ (Trusted|Loved|Used) by`.

**CPY-2 `[P0]` The swap test fails.** Headings and subheads that would fit any competitor ("Elevate your workflow", "The all-in-one platform for", "Build the future of", "Supercharge your").
*Says nothing true about this product.*
**Fix:** what it does, for whom, in the product's own nouns; section heads say what the reader will see, never a category label ("Features", "Why us").
**Detect:** `src~ (Elevate|Supercharge|Unleash|Unlock|Transform|Reimagine|Revolutioni[sz]e) (your|the)\b|all-in-one|Build the future|next[- ]generation`; then swap another product's name into every heading.

**CPY-3 Hype vocabulary.** seamless, robust, powerful, effortless, cutting-edge, world-class, best-in-class, game-changing, blazing fast, magic, AI-powered on everything.
*Superlatives in place of facts.*
**Fix:** a number, a verb or a claim that could be false.
**Detect:** `src~ \b(seamless(ly)?|robust|powerful|effortless(ly)?|cutting-edge|world-class|best-in-class|game-?changing|blazing(ly)? fast|next-level|state-of-the-art|revolutionary|mission-critical|future-proof|empower|leverage|AI-powered)\b` (case-insensitive).

**CPY-4 Greeting headlines and exclamation marks.** "Welcome back, Alex!" with a waving hand as the page title; "Great job!!"; "Oops!".
*Chatty template voice where a title should name the context.*
**Fix:** the page or period as the title ("Pipeline", "October 2026"); no exclamation marks in interface text. The document `<title>` reflects the context too.
**Detect:** `src~ Welcome back|Hey there|Oops`; `src~ ![!"'<]` in visible strings; `dom:` visible text containing `!`.

**CPY-5 Generic action labels and welded arrows.** "Get started", "Learn more", "Submit", "Click here", "Continue"; an arrow glyph appended to every link.
*Labels that do not name the action or its object.*
**Fix:** verb plus object ("Export CSV", "Book a call"), the same name for the same action everywhere; the arrow, if any, is an icon with spacing, not glued text.
**Detect:** `src~ >\s*(Get started|Learn more|Submit|Click here|Read more)\s*<`; visible strings ending with an arrow character.

**CPY-6 Template punctuation.** Meta strings joined with middle dots (`A · B · C`), `WORD - fragment` labels, decorative `01 / 02 / 03` numbering on things that are not sequences, tricolon slogans ("Faster. Smarter. Simpler.").
*Generated-page punctuation.*
**Fix:** line breaks, columns or hairlines; number only real sequences; one concrete claim.
**Detect:** `src~ \u00B7[^\u00B7]{1,40}\u00B7` (two or more middle dots in one string); `dom:` 3+ visible tokens matching `/^0[1-9]$/`; `src~ \b(\w+(er|ly|est))\.\s+\w+(er|ly|est)\.\s+\w+(er|ly|est)\.`.

**CPY-7 Unanchored changes.** `+12%`, `3 less`, a green arrow, with no comparison.
*A number with no baseline means nothing.*
**Fix:** say what it compares to: "+12% vs last month".
**Detect:** `src~ [+\-]\d+(\.\d+)?%(?!\s*(vs|versus|from|since|on))`.

**CPY-8 Wordy and instructional placeholders.** "Search anything...", "Enter your email address here".
*Filler; a placeholder used as a label disappears on typing.*
**Fix:** a short placeholder showing a format, or nothing ("Search"); a visible label above every field.
**Detect:** `src~ placeholder=["'][^"']{25,}["']`; inputs with a placeholder and no `<label>` or `aria-label`.

**CPY-9 Trailing periods on labels; inconsistent case.** "Save changes." on a button; mixed Title and sentence case.
*Inconsistency reads as unedited.*
**Fix:** no full stop on labels, buttons, headings or list items; full stops on sentences. (P2.)
**Detect:** `src~ <(button|label|th|h[1-6])[^>]*>[^<]*\.\s*</`.

**CPY-10 Errors and empty states that say nothing.** "Something went wrong", a bare "No results", "Oops!".
*The states generated code never designs.*
**Fix:** error: what happened, why if known, what to do. Empty: what belongs here, why it matters, one action that fills it.
**Detect:** `src~ Something went wrong|No (results|data|items)( found)?\.?\s*<`.

**CPY-11 Machine prose in UI and docs.** "delve", "crucial", "pivotal", "showcase", "testament", "serves as", "not just X, it's Y", trailing "-ing" clauses that add nothing ("...ensuring a smooth experience").
*Text-level slop inside interface copy, help text and empty states.*
**Fix:** plain words, active voice, one idea per sentence, written from the user's side; "is" instead of "serves as".
**Detect:** `src~ \b(delve|crucial|pivotal|showcase|testament|underscore|vibrant|foster|landscape|serves as|stands as|not just)\b`.

**CPY-12 Long explanations exposed in the chrome.** Paragraphs of instructions on cards and toolbars; every section with a descriptive subtitle.
*Generated UI explains itself instead of being obvious.*
**Fix:** short labels; explanations behind a small info affordance or tooltip; content (a message, a note, an error) is never hidden.
**Detect:** `dom:` words per 900px viewport band; small muted paragraphs over ~20 words directly under headings.

## Motion and effects

**MOT-1 `[P0]` Motion without a reduced-motion path.** Keyframes, transforms and transitions with no `prefers-reduced-motion` fallback.
*An accessibility defect, not taste.*
**Fix:** under `prefers-reduced-motion: reduce` keep opacity and colour changes, drop movement, scale and position; state still changes.
**Detect:** a file with `@keyframes|animation:|transition:|framer-motion|gsap|data-aos` and no `prefers-reduced-motion|useReducedMotion`.

**MOT-2 `transition: all`; animating layout properties.** `transition-all`; animating `width`, `height`, `top`, `left`, `margin`, `padding`.
*Janky, and transitions properties nobody intended (focus rings, colours on theme switch).*
**Fix:** name the properties; animate `transform` and `opacity` (colour, background, border for hover); height reveals via `grid-template-rows: 0fr` to `1fr` or `interpolate-size`.
**Detect:** `src~ transition(-property)?:\s*all|\btransition-all\b|transition:\s*[\d.]+m?s\b`; `src~ transition:[^;]*(width|height|top|left|margin|padding)`; `dom:` `transitionProperty` includes `all` with non-zero duration.

**MOT-3 Looping decoration.** `animate-pulse` or `animate-ping` on things that are not live, breathing glows, shimmer on headings, floating elements, marquees that will not pause.
*Motion with no job; draws the eye away from content.*
**Fix:** static; a loop only for real progress or a live state, paused off-screen and on hover or focus, with a visible pause control past 5 s.
**Detect:** `src~ \banimate-(pulse|ping|bounce|spin)\b|animation:[^;]*infinite` outside loaders.

**MOT-4 The same fade-up on every section; everything flies in.** `whileInView` or `data-aos="fade-up"` on every block; cards entering from different sides.
*The page performs instead of reading.*
**Fix:** at most one entrance: a short fade with a 6 to 12px rise, staggered 30 to 60ms, once; content visible without JavaScript.
**Detect:** count `whileInView|data-aos|fadeInUp|animate-fade-up`: 3+ is the tell.

**MOT-5 Bounce and overshoot on UI state.** `easeOutBack`, elastic, springs with overshoot on menus, toggles, buttons.
*Playful physics where a decisive response is wanted.*
**Fix:** one ease-out curve (for example `cubic-bezier(0.22, 1, 0.36, 1)`), no overshoot on state.
**Detect:** `src~ easeOutBack|easeInOutBack|elastic|animate-bounce`; parse `cubic-bezier(x1,y1,x2,y2)` and flag `y1 > 1 || y2 > 1 || y1 < 0 || y2 < 0`.

**MOT-6 Hover lift and scale on every card.** `hover:scale-105`, `hover:-translate-y-1` with a bigger shadow on every card; images zooming on hover; hover effects on non-interactive elements.
*One effect copied everywhere; static content looks clickable.*
**Fix:** one hover signal per interactive element (a colour or surface step), on the container not the image; non-interactive things do not react.
**Detect:** `src~ hover:(scale|-?translate-y)`; `dom:` elements with a hover style that are not links, buttons or `[role]` controls.

**MOT-7 Count-up numbers and cursor glows.** Stats ticking up from zero on load; a glow following the cursor; parallax.
*Spectacle around the data instead of the data.*
**Fix:** show the real number; animate a number only when it changes, from the previous value, announcing only the final value.
**Detect:** `src~ CountUp|NumberTicker|useCountUp|mousemove[^]{0,200}(radial-gradient|--x|--mouse)`.

**MOT-8 Content hidden at rest.** Reveal classes that set `opacity: 0` and depend on a script to show content.
*A failed script ships a blank page; screenshots and crawlers see nothing.*
**Fix:** visible by default; hide only under a `.js` class the script adds, or animate from visible with `@starting-style`.
**Detect:** `src~ opacity:\s*0` in reveal-like selectors not scoped under `.js`; render with JavaScript disabled.

**MOT-9 Focus ring that fades in; tooltip focus delay equal to hover delay.**
*Keyboard users wait for feedback that should be immediate.*
**Fix:** focus ring appears instantly (never transitioned); tooltips about 500 to 1000ms on hover, 0 on focus.
**Detect:** `src~ transition[^;]*(outline|box-shadow)` inside `:focus` rules; tooltip components with a single delay prop.

**MOT-10 Scattered timings.** Ten durations and five easings across one screen.
*Micro-interactions with no shared language.*
**Fix:** the duration and easing tokens in [craft.md](craft.md#motion).
**Detect:** `dom:` distinct `transitionDuration` and `transitionTimingFunction` values: more than ~4 is the smell.

**MOT-11 Animating what is used all day.** Animated menus opened from the keyboard, a command palette that eases in, animation on theme switch, on list edits, on context menus.
*Delay added to the actions people repeat most.*
**Fix:** no animation for keyboard-initiated actions, theme switches or anything used dozens of times a day; occasional surfaces (dialogs, drawers, toasts) animate.
**Detect:** judge; `src~ transition` on `html`/`:root` colour properties without a guard that disables transitions during a theme switch.

**MOT-12 Success that swaps the element out.** The pressed button disappears and "Saved" text, a check icon in another place or a toast appears instead; the eye loses where it was.
*The interface answers somewhere the person is not looking.*
**Fix:** confirm on the same element: it grows a little and a ring spreads from it, then settles; an action that removes its own row needs nothing more ([craft.md](craft.md#motion), `useFeedback` in `templates/ui/feel.tsx`).
**Detect:** `judge`: press each action and watch where the answer appears; `src~` a conditional that renders a different element in the button's place on success.

**MOT-13 Icons swapped hard.** `{open ? <ChevronDown/> : <ChevronRight/>}`, `{copied ? <Check/> : <Copy/>}`: one icon replaced by another in a single frame.
*A hard swap looks like a glitch.*
**Fix:** crossfade with a blur (both mounted, about 200ms; `Swap` in `templates/ui/feel.tsx`); a disclosure turns one chevron; a sort arrow turns one arrow.
**Detect:** `src~ \?\s*<([A-Z]\w*)[^<>]*/>\s*:\s*<([A-Z]\w*)[^<>]*/>` between two different components (P2).

**MOT-14 A dead stop at the edge.** `overscroll-behavior: none` on scrolling content; keyboard or swipe navigation that does nothing at the first or last item.
*A hard stop feels broken; resistance feels real.*
**Fix:** keep the platform's elastic overscroll (`overscroll-behavior: contain` stops scroll chaining without killing it); at the ends of keyboard navigation, nudge the list a few pixels and back (`nudge` in `templates/ui/feel.tsx`).
**Detect:** `src~ overscroll-(x-|y-)?none|overscroll-behavior(-x|-y)?:\s*none` (P2); `judge`: press the next key on the last item.

**MOT-15 Every arrival a fade.** Panels, toasts, new rows and expanding sections all appear by opacity alone, or pop in.
*Nothing has weight, so nothing reads as arriving.*
**Fix:** occasional arrivals that matter enter with a wipe from their side (`clip-path` inset to 0 with a short fade, under 300ms, `feel-wipe`); small things keep the fade; what is used all day keeps neither (MOT-11).
**Detect:** `judge`.

**MOT-16 Everything loud at once.** While someone edits a draft, the list, counters, badges and banners around it stay at full strength; overlays with no dim behind them.
*If everything is loud, nothing is.*
**Fix:** stage the focus: dim the rest while the work area is being edited (back on hover), dim behind overlays ([craft.md](craft.md#motion), `feel-focus-host` in `feel.css`).
**Detect:** `judge`.

**MOT-17 Slow interface motion.** Transitions and animations of 500ms or more on state changes, menus and controls.
*The interface makes the person wait for it (Doherty threshold, 400ms).*
**Fix:** the duration tokens in [craft.md](craft.md#motion): press about 120ms, swaps about 200ms, entrances under 300ms.
**Detect:** `src~ duration-(5|6|7|8|9)\d\d|duration-\d{4}|transition[^;]*\b(0?\.[5-9]\d*s|[1-9]\d*s|[5-9]\d\dms|\d{4,}ms)` (P2); loaders and progress excepted.

## Data visualisation

**VIZ-1 The KPI wall.** Six to eight equal stat cards, each with an icon, a sparkline and a coloured trend arrow; gauges; donuts.
*A dashboard template, not an argument about the data.*
**Fix:** fewer, truer figures: one hero figure, one supporting chart, one table. A stat card is a label, a figure and a change with its baseline, nothing else.
**Detect:** `dom:` 5+ equal sibling cards each containing an `svg` and a large number.

**VIZ-2 Rainbow series.** Every bar a different hue in a single series; eight categorical colours; every series loud.
*Colour without meaning; nothing leads.*
**Fix:** one accent on the series or point that matters, others in neutral steps; multi-series as a lightness ramp of one hue in a fixed order; more than about seven categories becomes a table.
**Detect:** chart config with a colour per data point in a single series; more than 5 distinct fills in one chart.

**VIZ-3 Wrong form.** Pie and donut for parts of a whole, a one-bar chart for a single value, dual y-axes.
*Library defaults, not choices.*
**Fix:** single value: a stat. Few values compared: bars. Over time: a line. Parts of a whole: one stacked horizontal bar or a list with thin bars. Two units: two small charts, never two y-axes.
**Detect:** `src~ PieChart|DoughnutChart|type:\s*['"](pie|doughnut)['"]|yAxisID|secondaryAxis`.

**VIZ-4 Decorated marks.** Gradients in bars, glowing lines, shadows, 3D, rounded pill bars, heavy dashed gridlines, uppercase day labels.
*Effects over the data.*
**Fix:** see [craft.md](craft.md#numbers-and-charts).
**Detect:** chart props with `gradient`, `shadow`, `radius` over 4; `stroke-dasharray` on gridlines.

**VIZ-5 Truncated or invented axes.** Bars not starting at zero; fabricated series as placeholder.
*Exaggerates deltas; a fake series is worse than an empty slot.*
**Fix:** bars at zero; annotate any zoomed axis ("axis starts at 94%"); real data or a marked gap.
**Detect:** bar chart `domain` or `min` not 0; hard-coded arrays of round numbers in chart components.

**VIZ-6 Text in data colours; legends far away.** Labels and values dyed in their series colour; a legend under the chart.
*Hard to read, colour-dependent.*
**Fix:** text in ink or muted; a swatch beside the label; label lines directly where possible.
**Detect:** `dom:` chart text whose `fill` equals a series colour.

**VIZ-7 No table view, no tooltip, no non-colour cue.** Charts readable only by colour and hover.
*Inaccessible and unverifiable.*
**Fix:** every chart has a tooltip, a table view or a data-table equivalent, and series distinguishable without colour.
**Detect:** chart components without an accessible table or summary.

**VIZ-8 Chart text that scales with the SVG.** A responsive `viewBox` chart whose axis text grows to 20px on a wide card.
*Text size should be a type role, not a side effect of the viewport.*
**Fix:** keep the SVG `max-width` at its viewBox, or render text in HTML; axis text at the label size.
**Detect:** `dom:` chart `text` with computed font size more than ~1.25x the UI label size.

## States

**STA-1 `[P0]` Only the full state exists.** Regions that load data show nothing, a spinner forever, or a bare "No data" when empty or failed.
*A build that draws only the happy path has drawn a quarter of the screen.*
**Fix:** four states per data region: loading (a skeleton in the shape of what is coming), empty (what belongs here and the action that fills it), error (what broke and what to do, with retry), full. Plus partial, stale and no-permission where they exist.
**Detect:** judge per region; force them with mocked slow, empty and failing responses and screenshot each.

**STA-2 `[P0]` The fake success.** "Sent!", "Saved", "You're on the list" printed with no request behind it, or before the server answered; optimistic changes that never roll back.
*An invented outcome is as dishonest as an invented metric.*
**Fix:** success only from the server's answer; optimistic updates roll back with feedback and a retry on failure; a form not yet wired says so.
**Detect:** submit handlers that set a success state without awaiting a request; `src~ setSuccess\(true\)` not after an `await`.

**STA-3 Layout shift on state change.** Error text pushing the form down, a spinner widening a button, a status icon overlapping input text, a border thickening on focus.
*Jumpy, and a sign states were bolted on.*
**Fix:** reserve the helper line (`min-height: 1lh`), keep border width constant (state through colour or outline), a fixed end slot in fields, loading keeps dimensions; skeletons mirror the final layout; images reserve their space (width and height).
**Detect:** `dom:` measure bounding boxes before and after toggling each state.

**STA-4 Disabled without a reason; disabled by opacity alone.** Greyed buttons that cannot be focused and do not say why; submit disabled at rest.
*Users are left guessing.*
**Fix:** disabled through three channels (the attribute or `aria-disabled`, reduced emphasis, `cursor: not-allowed`); keep a control focusable with `aria-disabled` when it must explain itself; submit stays enabled until a request is in flight, and a failed submit points to the first invalid field. No tooltip on a truly disabled button (it cannot be hovered or focused reliably).
**Detect:** `src~ opacity-50` on buttons with no `disabled` or `aria-disabled`; `src~ disabled=\{!isValid\}`.

**STA-5 Validation on the first keystroke.** Fields turning red while the user is still typing.
*Hostile, and form libraries often default to it.*
**Fix:** see the field contract in [contracts.md](contracts.md#fields-and-forms).
**Detect:** `src~ mode:\s*['"]onChange['"]` in form setup; judge.

**STA-6 Spinners for everything.** Full-page spinners, spinners where the content's shape is known, a spinner flashing for 50ms.
*Hides structure and flickers.*
**Fix:** skeletons for lists, tables and cards; a spinner only inside a button or small region, shown after 150 to 300ms and kept at least ~300ms; a word ("Loading") after ~2 s.
**Detect:** judge; spinners rendered at page level.

**STA-7 Selection, focus and hover indistinguishable in lists and tables.** Hover tint equals selection tint; keyboard focus invisible on rows.
*Users lose their place.*
**Fix:** header, hover, selected and focused rows each readable apart; selection by more than colour (a check, a marker).
**Detect:** `dom:` compare computed backgrounds of hovered, selected and focused rows.

**STA-8 Undo-less destructive actions, or confirm on everything.**
**Fix:** reversible actions run immediately with Undo in a toast; irreversible ones confirm with the object's name.
**Detect:** judge.

**STA-9 Hover-only affordances.** Row actions, copy buttons or controls that exist only on `:hover`; hover styles that stick on touch.
*Touch and keyboard users never find them.*
**Fix:** every action reachable by keyboard focus and visible on touch; hover styles only under `@media (hover: hover) and (pointer: fine)` or a JS hover flag (see [contracts.md](contracts.md#press-and-hover)); no autofocus on touch; replace the iOS tap highlight with your own pressed state.
**Detect:** `src~ :hover[^{]*\{[^}]*(display|visibility|opacity)` revealing controls without a matching `:focus-within`; `dom:` controls with `opacity: 0` at rest inside rows.

**STA-10 No answer within 400ms (Doherty threshold), or an invented wait.** A press that shows nothing until the server replies seconds later; or `await sleep(800)` before showing a result "so it feels like work".
*Past 400ms people lose the thread and press again; a fake wait is a lie about the system.*
**Fix:** show the change at once (optimistic, with rollback); from 400ms with no answer, the pressed control shows it is working in place (`useFeedback` in `templates/ui/feel.tsx`); never an artificial delay.
**Detect:** `src~ await\s+(sleep|delay|wait)\(\s*\d{3,}|new Promise\(\s*\(?(\w+)\)?\s*=>\s*setTimeout\(\s*\2\s*,\s*\d{3,}` (P2; a retry's back-off is not this tell); `dom:` time from press to first visual change.

## Phones

The desktop page in one column. Reasons and replacements are in [mobile.md](mobile.md). `render-audit.js` runs these at widths under 600, with touch on.

**MOB-1 Fingertip targets.** Icon buttons, text buttons and list links sized for a mouse, under 44x44.
*Mis-taps, and the wrong thing opened.*
**Fix:** 44px for anything pressed by itself, through padding or a positioned pseudo-element; links in a sentence are exempt.
**Detect:** `dom:` box, label or pseudo-element under 44x44 where the pointer is coarse.

**MOB-2 The page that jumps when you type.** Fields with 13 to 15px text.
*iOS zooms in on focus and leaves the page off centre.*
**Fix:** 16px on touch.
**Detect:** `dom:` text field, textarea or select under 16px.

**MOB-3 `[P0]` Zoom taken away, or a keyboard nobody asked for.** `user-scalable=no`, `maximum-scale=1`, no viewport tag; `autofocus` on the first field.
*People who need larger text cannot get it; the keyboard hides the screen that was just opened.*
**Fix:** `width=device-width, initial-scale=1` and nothing that limits zoom; no autofocus on touch (P1).
**Detect:** `dom:` the viewport tag; a text field focused on load.

**MOB-4 `100vh`.** Shells, heroes and sheets sized to a height the phone does not have.
*The bottom button sits under the browser's own bar.*
**Fix:** `100dvh` for shells, `svh` or a height that follows the words for heroes.
**Detect:** `dom:` a matching style rule left with `100vh` and no later `dvh` or `svh`.

**MOB-5 More frame than picture.** Header, tabs, filter bar, action bar and tab bar all staying put.
*The work is read through a slot.*
**Fix:** one bar at the top holding title, back and the main action; at most a quarter of the screen fixed in all.
**Detect:** `dom:` share of rows covered by fixed and sticky bars.

**MOB-6 Stacked, not reshaped.** Every column, filter and card of the desktop page, one under another, for ten screens or more.
*It passes every overflow check and is still unusable: the answer is three screens below the question.*
**Fix:** the table of shapes in [mobile.md](mobile.md#what-each-part-becomes).
**Detect:** `dom:` more than ten screens long (P2); judge where the first real content starts.

**MOB-7 Headings out of order.** The big headings shrink on a phone and the ones under them do not.
*A sub-heading outranks its own section.*
**Fix:** scale every heading step together.
**Detect:** `dom:` a heading larger than the nearest higher-level heading above it.

## Dark mode

**DRK-1 `[P0]` Text below contrast thresholds.** Muted text, placeholders and disabled labels under 4.5:1 (3:1 for large text, icons, focus rings, field edges), worst on dark themes and tinted surfaces.
*The most common objective failure in generated themes; the token value is not what gets painted once translucent layers composite.*
**Fix:** move one stop along the same ramp; check against the painted background, in both themes.
**Detect:** axe-core `color-contrast`; `dom:` composite every translucent ancestor background and compute the ratio; tokens named `muted|subtle|placeholder|secondary-foreground` checked against their surfaces.

**DRK-2 Inverted, not designed.** Dark mode made by flipping greys or `filter: invert()`; pure `#000` canvas with `#fff` text.
*Glare, broken images, wrong elevation.*
**Fix:** re-derive each token (values in [craft.md](craft.md#dark-mode)); images never inverted.
**Detect:** `src~ filter:\s*invert`; dark tokens equal to `#000` or `#fff`.

**DRK-3 Shadows on dark; cards darker than the canvas.** Drop shadows that read as glow; raised surfaces darker than their ground ("holes").
*Light-mode elevation copied over.*
**Fix:** elevation by lightness steps (each level a few percent lighter) and hairlines; shadows off or minimal.
**Detect:** `dom:` in the dark theme, a card whose background is darker than its parent's.

**DRK-4 Dark mode nobody asked for.** A dark default chosen because it looks "techy", or light/dark chosen by category instead of where and when the product is used.
*A reflex; dark-by-default doubles the work and often ships half done.*
**Fix:** pick light or dark on purpose from the real use scene; if both, design both from one token system.
**Detect:** judge.

**DRK-5 Fixed colours that break in one theme.** Hard-coded `bg-white`, `text-black`, chart fills or SVG strokes that vanish in the other theme.
*Literals outside the token system.*
**Fix:** every colour through a token; surfaces never literally white.
**Detect:** `src~ \bbg-white\b|\btext-black\b|#fff\b|#000\b` in components; screenshot both themes and diff.

**DRK-6 Browser surfaces unthemed; flash of the wrong theme.** Native scrollbars, form controls and selection in light colours on a dark page; the page flashing light before a script applies dark.
**Fix:** `color-scheme: light dark`, `<meta name="theme-color">` matching the page, themed `::selection`, `caret-color`, `scrollbar-color`; read the stored theme in an inline script in `<head>` before first paint.
**Detect:** `src~ color-scheme` absent; load the page with a stored dark preference and capture the first frame.
