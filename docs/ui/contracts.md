# Component behaviour contracts

Implementation-ready contracts for interactive primitives, in vanilla-DOM terms: elements, attributes, events and CSS. A framework component that wraps these must still satisfy every item. Keyboard and ARIA behaviour follows the WAI-ARIA Authoring Practices (APG) unless a line says otherwise; timings are defaults to put in tokens.

Every item is observable and testable. Each block lists what every member of the family MUST do; where a choice is allowed, it says so.

Contents:

- [Contract format](#contract-format)
- [Shared overlay machinery](#shared-overlay-machinery)
- [Press and hover](#press-and-hover)
- [Buttons](#buttons)
- [Action groups and toolbars](#action-groups-and-toolbars)
- [Popover](#popover)
- [Menu and menu button](#menu-and-menu-button)
- [Select](#select)
- [Combobox and search](#combobox-and-search)
- [Dialog and alert dialog](#dialog-and-alert-dialog)
- [Tooltip](#tooltip)
- [Tabs and segmented controls](#tabs-and-segmented-controls)
- [Disclosure and accordion](#disclosure-and-accordion)
- [Toasts and status messages](#toasts-and-status-messages)
- [Fields and forms](#fields-and-forms)
- [Tables and lists](#tables-and-lists)
- [Navigation and links](#navigation-and-links)
- [Layout primitives and regions](#layout-primitives-and-regions)
- [Motion and interruption](#motion-and-interruption)

---

## Contract format

When a project writes its own contract for a component family, use this shape so a reviewer or a test can hold the code to it:

- **Membership:** which components belong to the family.
- **Invariants (MUST):** behaviour every member shares, each observable.
- **Allowed variation:** what members may differ in (size, density, icon, label).
- **Verification map:** for each invariant, the test that fails when a member forks the behaviour.

Build the shared behaviour once (one state machine per widget; the DOM is a projection of its state) and have every member use it. Code copied into the repo is owned; parts carry a stable attribute (`data-part="item"`, `data-slot="dialog-content"`) so parents can style children without classes.

---

## Shared overlay machinery

Popovers, menus, selects, dialogs and tooltips all sit on the same five services. Build them once.

### Anatomy
- `Trigger` (a real `<button>`) then `Portal` (appended to `<body>`, or the platform top layer) then optional `Backdrop`, then `Positioner` (the placed element; owns side, align, collision), then `Popup` (the visible surface; owns focus and animation), then optional `Arrow`, `Title` (`h2`), `Description` (`p`), `Close` (`button`).
- Positioner and Popup are separate elements: the positioner gets `top`/`left`/`transform` for placement, the popup gets the scale and opacity animation, so the two never fight over `transform`.
- The app root has `isolation: isolate` so page z-indexes cannot interleave with portalled layers.
- Prefer the top layer where supported: `<dialog>.showModal()` and the `popover` attribute escape every `overflow`, `z-index` and `transform` ancestor without a portal.

### Open state and change reasons
- One `open` boolean changed through a single function `setOpen(next, reason, event)`.
- Reasons are a closed vocabulary so callers can veto selectively: `trigger-press`, `trigger-hover`, `trigger-focus`, `outside-press`, `escape-key`, `close-press`, `focus-out`, `item-press`, `list-navigation`, `sibling-open`, `window-resize`, `imperative-action`.
- The change detail offers `cancel()` (veto), `allowPropagation()` (let Escape reach a parent layer) and `preventUnmountOnClose()` (the caller removes the node after its own animation).
- An `openChangeComplete(open)` callback fires after the exit animation ends, not when the state flips.
- Record the input modality of the opening event (`pointerType` of `mouse|touch|pen`, or keyboard) and pass it to the focus and animation decisions.

### State on the DOM
State lives on attributes so CSS can style every phase; never only in JS. Pick one convention for the whole app (separate attributes as below, or a single `data-state="open|closed"`).
- Trigger: `data-popup-open` while its popup is open; `data-pressed` while pressed; `data-disabled`.
- Positioner, popup, arrow: `data-open` / `data-closed`; `data-side` (`top|bottom|left|right|inline-start|inline-end`, or `none` when a select aligns its item over the trigger); `data-align` (`start|center|end`); `data-anchor-hidden` when the anchor has scrolled out of view; arrow `data-uncentered` when it cannot point at the anchor's centre.
- Animation phases: `data-starting-style` on the first frame after mount, removed the next frame so a transition runs; `data-ending-style` during exit; the node stays until `transitionend` / `animationend` (or `element.getAnimations()` settle), then is removed. `data-instant` (`delay|focus|dismiss|click|trigger-change`) means skip the transition this time.
- Lists: `data-highlighted` (the virtual cursor, distinct from `:hover` and from DOM focus), `data-selected` or `data-checked`, `data-disabled`.

### Positioning
- Inputs: `side` (default bottom; tooltips top), `align` (default center; submenus start), `sideOffset`, `alignOffset`, `collisionPadding` (~5px), `collisionBoundary` (the clipping ancestors), `arrowPadding` (~5px).
- Collision order: offset, then flip side if the requested side does not fit, then shift along the axis to stay in the boundary, then size (expose available space), then arrow, then hide when the anchor is clipped. Side and align may each be `flip`, `shift` or `none`.
- Optional `sticky` (keep the popup visible after the anchor scrolls away, partially by default) and `hideWhenDetached`.
- Track the anchor on scroll, resize and `ResizeObserver`; switch tracking off for static layouts.
- Expose CSS variables on the positioner: `--anchor-width`, `--anchor-height` (a select popup uses `min-width: var(--anchor-width)`), `--available-width`, `--available-height` (`max-height: var(--available-height); overflow: auto` stops off-screen lists), `--transform-origin` (the point nearest the anchor; scale from it), `--positioner-width/height` when animating size.
- Native option: CSS anchor positioning. A popover invoked through `popovertarget` or `commandfor` gets an implicit anchor; `position-area: bottom span-right` places it; `position-try-fallbacks: flip-block, flip-inline` flips; set `margin: 0` to beat the UA `margin: auto`. Keep a JS fallback (a positioning library such as Floating UI) where unsupported.

### Dismissal, layering, focus, scroll lock
- **One layer stack.** Every dismissible layer registers while open; no component-local Escape listeners. Escape and outside presses go to the topmost layer only; it closes or explicitly blocks, and the request never falls through to the layer behind.
- Content may claim Escape first (an open select inside a dialog closes before the dialog). Escape that cancels IME composition never dismisses.
- A press inside a child layer is not "outside" its parent: portalled children register as descendants rather than being tested by DOM containment. Closing a nested menu with an outside press does not also close the host dialog.
- Cancellable hooks for each path: escape-key-down, pointer-down-outside, focus-outside, interact-outside.
- Outside press: `pointerdown` in the capture phase for mouse; for touch dismiss on `click`, so a scroll that starts outside does not close the layer.
- A backdrop dismisses only when the press both started and ended on the backdrop (a text selection dragged out of a dialog does not close it).
- Modal flavours: modal (focus trapped, page scroll locked, outside pointer blocked); trap-focus only; non-modal. Hover-opened layers are never modal. Any trapping layer contains a visible Close button so touch screen-reader users can leave.
- Scroll lock: `overflow: hidden` on `<html>` with `scrollbar-gutter: stable` (or padding equal to the removed scrollbar) so nothing shifts; on touch, keep the page scrollable unless the popup is near full width.
- Inert outside a modal: `inert` on every sibling of the layer's root (`showModal()` does it for you).
- Initial focus: the first tabbable element in the popup; on a touch open, the popup itself (so no keyboard appears); may depend on the open modality. Alternatives: a `tabindex="-1"` title for long content; the least destructive button for an irreversible confirm; the primary button for an information dialog.
- Final focus: back to the trigger or the previously focused element, in its own document, scrolled into view only if partly hidden. If it is gone, the next logical element. A tooltip never moves focus.
- Floating layers render outside clipping ancestors, flip near viewport edges and never appear under content they should cover. Perceived depth equals stacking order; a repositioned layer keeps its place.

---

## Press and hover

**Press**
- Use a native `<button type="button">`. A non-button acting as one: `role="button"`, `tabindex="0"`, Enter activates on `keydown`, Space activates on `keyup` (and `preventDefault` on Space `keydown` to stop scrolling).
- Ignore auto-repeated `keydown` (`event.repeat`), so holding Enter on a trigger does not also select the first menu item.
- Drive press from Pointer Events, not `click` or `:active`: press starts on `pointerdown`, ends on `pointerup`; leaving the target cancels it and re-entering re-arms it; `pointercancel` cancels.
- A `click` with `event.detail === 0` and no preceding pointer or key event is a screen-reader virtual click: treat it as a press.
- On iOS a long press starts text selection: set `user-select: none` on the document during a touch press and clear it shortly after release.
- Set `data-pressed` while pressed so the press style is not the sticky emulated `:active`.

**Hover**
- Apply hover only for mouse and pen: ignore `pointerenter` whose `pointerType` is `touch`.
- iOS fires a synthetic mouse `pointerenter` right after a touch `pointerup`: set a global flag on document-level touch `pointerup`, ignore the next mouse `pointerenter`, clear the flag after ~50ms. Expose `data-hovered`.
- CSS-only fallback: `@media (hover: hover) and (pointer: fine)`, unreliable on hybrid devices.
- Hover is optional feedback; every meaning it carries is also available to keyboard and touch.

**Focus-visible** is computed from the last input modality (keyboard shows the ring, pointer does not), not from `:focus` alone.

---

## Buttons

Members: button, icon button, toggle button, button group.

- [ ] Every button has a non-empty accessible name. Icon-only buttons carry it in `aria-label` and show it in a tooltip; the icon never substitutes for the name.
- [ ] Native `<button type="button">` by default; `type="submit"` only in a form on purpose. Something that navigates is an `<a href>` even if styled as a button.
- [ ] Variants are a closed set with a hierarchy: primary (one per local group), secondary, quiet/ghost, destructive. Sizes are a closed set (sm, md, lg) mapped to the shared control heights; an icon-only button is square at its size.
- [ ] Weight changes, pressed state, loading and icon swaps never change the outer dimensions; labels never wrap at any supported width.
- [ ] Disabled never invokes; disabled styling differs from loading styling.
- [ ] Async actions: `aria-busy`, a spinner in place, the label or purpose still readable, and the action deduplicated while pending (a second click does not fire twice). A persistent toggle may accept a new press and replace the in-flight intent.
- [ ] Toggle buttons expose `aria-pressed`; a new press derives from the current effective (possibly optimistic) state, not a stale committed one.
- [ ] Groups have an accessible label; a connected group shares one surface and one elevation with flat members; a selection group owns the selection state, not its members.
- [ ] Elevation belongs to the element that paints the surface; state changes never change the elevation tier.
- [ ] Press feedback per [craft.md](craft.md#motion); hover only on hover-capable input.

---

## Action groups and toolbars

- [ ] One primary per group; when actions collapse into an overflow menu at narrow widths, the primary stays visible and identifiable.
- [ ] A labelled group: `role="toolbar"` (or `group`) with `aria-label`; roving focus for a connected cluster (one tab stop, arrows move).
- [ ] Hover tint is optional feedback; keyboard and touch paths keep the state meaning without it.
- [ ] Mixed controls in a row align to one baseline and height; when the row wraps, each resulting row is still aligned.

---

## Popover

A non-modal floating panel.

- **Open and close:** a trigger click toggles; optional open-on-hover with a ~300ms open delay and 0 close delay. Hover-opened popovers are never modal.
- **ARIA:** trigger `aria-expanded` and `aria-controls` pointing at the popup; `aria-haspopup="dialog"` only when dialog-like. Popup `role="dialog"` labelled by its title (`aria-labelledby`) and optionally described (`aria-describedby`). A native `popover` element has no role: add one.
- **Focus:** in, to the first tabbable element (the popup itself on touch). Tab past the last element closes it (reason `focus-out`) and continues in page order after the trigger; Escape closes and returns focus to the trigger.
- **Dismiss:** outside press, Escape, Close button, trigger press, focus leaving.
- **Native:** `<div popover="auto">` gives light dismiss, Escape, one-open-at-a-time and focus return; `popover="manual"` never light-dismisses; `beforetoggle` is cancellable, `toggle` fires after.
- **Motion:** scale from ~0.95 to 0.97 plus opacity, from `var(--transform-origin)`, 125 to 200ms ease-out.

---

## Menu and menu button

- **Trigger:** `<button aria-haspopup="menu" aria-expanded aria-controls>`. Enter, Space or ArrowDown opens and highlights the first item; ArrowUp opens and highlights the last. Mouse may open on `pointerdown`.
- **Popup:** `role="menu"`, `aria-labelledby` the trigger, `aria-orientation` when horizontal. Items `role="menuitem" | "menuitemcheckbox" | "menuitemradio"` with `aria-checked` where relevant. Disabled items `aria-disabled="true"`: visible, highlightable, not activatable (a reason shown when useful). Separators `role="separator"`, not focusable. Groups `role="group"` labelled by their group label.
- **Focus model, pick one:** roving tabindex (items `tabindex="-1"`, real focus moves), or `aria-activedescendant` on the menu container (DOM focus stays put; required when an input keeps focus, as in a filterable menu).
- **Keys:** Down/Up move the highlight (wrapping is a per-app choice; be consistent); Home/End first and last; printable characters typeahead (accumulate into a buffer, reset after ~500 to 1000ms of quiet, case-insensitive prefix match on an explicit text value when the label is not plain text); Enter activates and closes; Space on a checkbox or radio item toggles and keeps the menu open; Escape closes this level only and returns focus to its opener; Tab closes all menus and moves on in page order (never traps).
- **Submenus:** the parent item has `aria-haspopup="menu"` and `aria-expanded`; ArrowRight (inline-end in RTL-aware code) opens and highlights the first child; ArrowLeft closes and returns to the parent item; the submenu sits at side `inline-end`, align `start`. Hover opens it after ~100ms, and a safe triangle (prediction cone toward the submenu) keeps it open during diagonal pointer movement.
- **Highlight:** pointer movement highlights; highlight is its own state shared by pointer and keyboard; at most one item highlighted; none over a disabled item or a gap; rows never move while the highlight does; no dead zones between rows.
- **Touch:** the item the finger lifts on acts; sliding off the group cancels; a gesture acts at most once.
- **Order:** destructive items last and styled as destructive.
- **Motion:** none when opened from the keyboard; item stagger at most ~30ms and only for eight or fewer items.

---

## Select

- Prefer the native `<select>`; `appearance: base-select` makes it stylable where supported. Build a custom one only when options truly need custom content.
- **Custom trigger:** `role="combobox"` on a button-like element, `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls` the listbox, labelled by a visible label (a click on the label focuses the trigger without opening it). `data-placeholder` when empty.
- **Popup:** `role="listbox"`; options `role="option"` with `aria-selected="true"` on the current value; focus stays on the trigger and `aria-activedescendant` points at the highlighted option.
- **Keys, closed:** Down, Up, Enter, Space open (Alt+Down opens without moving the highlight); printable characters may typeahead-select without opening.
- **Keys, open:** Down/Up move, Home/End, typeahead, Enter selects and closes, Escape closes without changing, Tab selects the highlighted option and moves on (or just closes; choose one app-wide).
- **Placement:** optionally align the selected item's text exactly over the trigger's text when opened by mouse (`data-side="none"`), falling back to normal placement on touch, when there is no room, or within ~20px of a viewport edge. Scroll arrows that scroll on hover are not rendered on touch. Modal by default (scroll locked).
- **Form:** a hidden `<input name>` (with `required` when needed) carries the value so native forms, `FormData` and validation work; a null option allows clearing.
- **Sizing:** `max-height: var(--available-height)`, `min-width: var(--anchor-width)`.

---

## Combobox and search

- [ ] The list opens below without pushing content; `aria-expanded` mirrors it; arrows cycle; Enter selects; Escape closes; focus stays in the input with `aria-activedescendant` on the highlighted option.
- [ ] Search inputs: `type="search"` or `enterkeyhint="search"`, `autocorrect="off"`, `spellcheck="false"`; the result count announced once after the debounce (~250ms), not per keystroke.
- [ ] Loading means the value is resolving or saving, not that the options are unavailable.
- [ ] Field rules below apply.

---

## Dialog and alert dialog

- **Element:** `<dialog>` with `showModal()`: top layer, `::backdrop`, inert outside, Escape fires `cancel` then `close`, focus moves inside. `closedby="any"` adds light dismiss, `"closerequest"` allows Escape and back only, `"none"` buttons only. `requestClose()` and `<button commandfor="id" command="show-modal|close|request-close">` give declarative control; `<form method="dialog">` closes with `returnValue` set to the button's value.
- **ARIA:** `aria-modal="true"` (implicit with `showModal`), labelled by its visible title (`aria-labelledby`) or `aria-label`; `aria-describedby` optional, omitted when the body is structured (lists, tables).
- **Alert dialog:** `role="alertdialog"`, `aria-describedby` required and pointing at the message; no light dismiss; initial focus on the least destructive action.
- **Focus:** Tab and Shift+Tab cycle inside; initial focus per [the shared rules](#dismissal-layering-focus-scroll-lock); on close, focus returns to the opener. Native return is not guaranteed everywhere: store `document.activeElement` on open and restore it.
- **Shape:** a visible close control; max height about `min(80dvh, 40rem)` with internal scroll. Either the viewport scrolls (the dialog may extend below the fold) or the dialog stays in view and an inner region scrolls; never both.
- **Nested dialogs:** the parent gets `data-nested-dialog-open`, the child `data-nested`, a `--nested-dialogs` depth variable lets CSS scale or offset the parent behind; only the outermost backdrop renders; Escape closes the topmost only.
- **When not to use one:** no modal for a task that needs neither interruption nor protected focus. Reversible destructive actions run at once with Undo; irreversible ones confirm by asking for the object's name.
- **Motion:** scale from 0.95 to 0.97 at `transform-origin: center`, 200 to 300ms ease-out in, shorter out; backdrop fades. Native: transition `opacity, transform, overlay allow-discrete, display allow-discrete` with `@starting-style { dialog:open { ... } }`.

---

## Tooltip

- **Purpose:** a supplementary visual label for sighted mouse and keyboard users. Not on touch. Never the only place essential information lives, never interactive content (use a hover-opened popover for an info tip with links), never on a disabled button.
- **ARIA:** `role="tooltip"`; the trigger has `aria-describedby` pointing at it, or `aria-labelledby` when the tip is an icon button's name (and the trigger has an `aria-label` matching the tip). The tooltip never takes focus.
- **Open:** on hover after ~500 to 1000ms (600 to 700 is typical) and on keyboard focus immediately. Group delay: once any tooltip in the app has been open, the next opens instantly with no animation if within a ~300 to 400ms grace window (`data-instant`).
- **Close (WCAG 1.4.13):** the pointer leaving both trigger and tooltip (moving onto the tooltip keeps it open); blur; Escape without moving focus; a press on the trigger. An unpinned tooltip never steals Escape from a real layer.
- **Layer:** one floating tooltip layer for the app, positioned against the trigger, default side top with a 4 to 8px offset, flipping on collision; fixed colours with 4.5:1 text.
- **Motion:** 125 to 200ms, scale from 0.97; zero animation for instant (grouped) opens.
- **Native option:** `popover="hint"` (does not close `auto` popovers) and interest invokers (`interestfor`) where supported; JS fallback otherwise.

---

## Tabs and segmented controls

- **Which:** tabs switch views within one page; a segmented control switches a view's mode; navigation between pages is links. Do not mix the three.
- **Markup:** container `role="tablist"` (labelled; `aria-orientation="vertical"` when vertical); each tab a `<button role="tab" aria-selected aria-controls>`; each panel `role="tabpanel"` with `aria-labelledby` its tab and `tabindex="0"` when it has no focusable first child.
- **Roving tabindex:** only the active tab is `tabindex="0"`; Tab enters on the active tab and Tab again goes to the panel; focus stays on the tab when the panel redraws.
- **Keys:** Left/Right (Up/Down when vertical; a horizontal list never swallows Up/Down) move focus, wrapping; Home/End; Enter or Space activates. Activation is manual by default; automatic on focus only when panels render instantly with no fetch.
- **Disabled tab:** never initially selected; the next enabled one is.
- **Indicator:** the active tab reads by more than colour (an underline, a surface, weight that does not change width). The indicator moves by `transform` using variables such as `--active-tab-left/-width/-top/-height`, never by animating width; `data-activation-direction` (`left|right|up|down`) drives directional panel transitions; panel height changes via `grid-template-rows`.
- **Overflow and state:** a tab row scrolls horizontally rather than wrapping; the selected tab (and filters) live in the URL when the tab is a view.
- **Counts:** plain numbers, not glowing pills.

---

## Disclosure and accordion

- `<button aria-expanded aria-controls>` toggling a region; accordion headers wrapped in a heading of the right level.
- Native `<details>`/`<summary>` covers the simple case; a shared `name` attribute makes an exclusive accordion.
- Animate height with `interpolate-size: allow-keywords` and `height: auto` transitions, or a measured variable (`--panel-height`); hidden panels use `hidden="until-found"` so find-in-page still reaches the text.

---

## Toasts and status messages

- **When:** only for failures and for effects the page cannot show; never for a visible success.
- **Region:** a viewport `<section role="region" aria-label="Notifications">` with a hotkey (F6 or F8) to jump into it and back. Each toast is a live announcement: `role="status"` / `aria-live="polite"` for background events, `role="alert"` / `aria-live="assertive"` only for urgent user-triggered ones. Announce title and description only.
- **Placement:** one corner; the newest pushes the stack; nothing else on the page repositions.
- **Timing:** 4 to 6 s for information (5 s default; 0 means sticky), paused on hover, on focus inside, and while the window is blurred. An error toast carries one retry or fix action and does not leave on its own. An Undo toast for reversible destructive actions stays 5 to 10 s.
- **Limit:** about three visible; extras stay mounted but `inert` with `data-limited`.
- **Stack hooks:** `--toast-index` (frontmost 0), `--toast-offset-y`, `--toast-height`, `--toast-frontmost-height`; the viewport gets `data-expanded` on hover or focus to fan the stack; `data-behind` on rear toasts.
- **Dismiss:** a Close button; swipe (down and right by default, ~50px threshold) with `data-swiping`, `data-swipe-direction`, `--toast-swipe-movement-x/y`; interactive children opt out of swipe; Escape dismisses the focused toast.
- **Actions:** every action has a non-interactive alternative for screen readers ("Go to Settings to undo"). Updating a toast by id replaces it in place and resets its timer; a promise can drive one toast through loading, success and error.
- **Meaning:** survives colour (an icon or a word); reads the same at every prominence tier (inline quiet, banner solid, toast inverted). Busy indicators keep the affected content's geometry and do not depend on motion.
- **Motion:** ~400ms ease in, shorter out, reduced-motion respected.

---

## Fields and forms

**Parts.** A field wraps a `<label for>`, the native control, a description and an error. `aria-describedby` points at the description, and at the error when shown; `aria-invalid="true"` when invalid; `required` natively.

**State attributes** on every part: `data-disabled`, `data-valid`, `data-invalid`, `data-dirty` (differs from the initial value), `data-touched` (has been blurred), `data-filled`, `data-focused`. Style errors off `data-invalid` with `data-touched`, never on first paint.

**Layout.**
- [ ] A visible label above every field (4 to 8px gap); a label click focuses the control; a placeholder shows a format only.
- [ ] Helper text below in a reserved line (`min-height: 1lh`); the error replaces the helper in the same line.
- [ ] Border width never changes between states; focus is an outline.
- [ ] Inputs match the height of the button beside them; outer width is stable across placeholder, value, busy, error and clear-button states.
- [ ] End controls (clear, spinner, status, disclosure) own reserved, non-overlapping space (~24px); text and caret never paint under them; an absent control leaves no stray space; icons inside inputs are clickable and focus the input.
- [ ] The clear control's tooltip names the action ("Clear"); its accessible name is contextual ("Clear search").

**Input.**
- [ ] Correct `type`, `inputmode`, `autocomplete`, `name`; `spellcheck="false"` for codes and addresses; never block paste; 16px text on mobile so iOS does not zoom; no autofocus on touch.
- [ ] Native select, checkbox and radio where possible (`accent-color` for cheap correct styling); a custom control keeps native keyboard and screen-reader behaviour.
- [ ] `type="button"` on every non-submit button; Enter submits (the fields are in a `<form>`).
- [ ] A focused field stays visible above the on-screen keyboard.

**Validation.**
- [ ] Rejected entries are neither flagged early (mid-typing) nor dropped silently: shown once the entry is complete or on commit, with the invalid state, a visible message and one announcement.
- [ ] Timing: validate on blur once touched (or on submit), then live on every change; debounced change validation for expensive checks.
- [ ] Use native constraint validation (`validity.valueMissing`, `typeMismatch`, `patternMismatch`, `tooShort`, `rangeOverflow` ...) with one message per failing key; custom `validate(value, allValues)` returns a message or null.
- [ ] Server errors map `{ field: message }` onto fields and clear as soon as that field changes.
- [ ] Submit stays enabled until a request is in flight, then is disabled to stop duplicates, shows a spinner and keeps its label; incomplete input is allowed and explained on submit; a failed submit focuses the first invalid field.
- [ ] A disabled field that must explain itself stays focusable (`aria-disabled`) and exposes the reason.
- [ ] Warn before leaving with unsaved changes. Toggles take effect immediately, without a Save.

---

## Tables and lists

- [ ] Semantic `<table>` with `<th scope>`; sortable headers are buttons inside the `th`, with `aria-sort` on the `th`.
- [ ] One row height and gap; hover, selected and keyboard-focused rows visually distinct, selection by more than colour.
- [ ] Row actions reachable by keyboard and visible on touch; bulk selection has a header checkbox with an indeterminate state.
- [ ] Queue-like lists navigate by keyboard (arrows or j/k, the focused row scrolled into view; a focused item can be deleted with Cmd/Ctrl+Backspace where deletion is the list's job), never active while typing in a field or inside a dialog.
- [ ] One rendered record per key: no duplicates.
- [ ] Empty, loading and error states drawn; pagination or virtualisation for long lists; scroll position kept across refreshes.
- [ ] Visual rules in [craft.md](craft.md#tables).

---

## Navigation and links

- [ ] Destinations are links (`<a href>`), actions are buttons. Cmd/Ctrl-click and middle-click work on every link.
- [ ] The current page has `aria-current="page"` on the focusable element.
- [ ] `javascript:` and `data:text/html` URLs never become navigation; external links get `rel="noopener"`.
- [ ] The URL holds view state (tabs, filters, pagination, the open item) so Back, Forward, refresh and share work; scroll is restored on Back.
- [ ] A skip link to the main content; landmarks (`banner`, `navigation`, `main`) assigned explicitly, not assumed from placement.
- [ ] Nav items keep one weight across states; the active state is a colour or soft background, not a filled primary button.

---

## Layout primitives and regions

- [ ] Gap separates items, padding insets content; they are separate props or rules and never stand in for each other.
- [ ] Spacing values come only from the shared scale; per-edge overrides beat axis values beat uniform padding.
- [ ] Regions (header, content, panel, footer) own structure only; scrolling is explicit and local to one region (no double scrollbars).
- [ ] Responsive substitution is explicit: a region is replaced or collapsed by a named rule at a named width, never by accident.
- [ ] Scroll containers either have an explicit height or sit in a flex column all the way up (`display: flex; flex-direction: column` on each ancestor, `flex: 1; min-height: 0` on the scroller).
- [ ] An overflow container that holds absolutely positioned descendants (such as visually hidden text) is itself positioned (`position: relative`), so they cannot stretch the page.

---

## Motion and interruption

- `@media (prefers-reduced-motion: reduce)`: keep opacity and colour changes; drop movement, scale and position.
- Anything that can be toggled quickly uses transitions (they retarget mid-flight), not keyframes.
- Only `transform` and `opacity` (plus `clip-path` and a small `filter` blur when cheap); never `transition: all`.
- No animation on theme switch, on keyboard-initiated actions, or on anything used many times a day.
- Durations, easings and the rest of the motion budget: [craft.md](craft.md#motion).
