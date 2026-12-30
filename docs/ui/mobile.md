# Phones

How an interface changes shape on a small touch screen. [gates.md](gates.md) has the checks (G58 to G63), [contracts.md](contracts.md) the behaviour of each part, and the `phone-fit` skill applies this page. Numbers are starting points; a project's own good values win once they are in its design contract.

A layout that merely stacks on a phone is not finished. It fits, nothing scrolls sideways, and the page is twelve screens long with the answer three screens below the question. Judge a phone screen by what a thumb can do without scrolling, not by whether it fits.

## Start here

- Write down the one job people do on a phone, and what must be on the first screen for it. On most tools that is reading one item and answering it.
- Count two things on every screen at 390x844: how far down the first piece of real content starts, and how many screens long the page is. They are the numbers to bring down.
- Spend the first screen on content. Title, tabs, filters and counts are the frame.

## When to change shape

- Break where the content stops fitting, not at a device's width. Set queries in `rem`, so larger text moves them too.
- Only the page shell asks the viewport. A component asks its container (`@container`), so a card behaves the same in a sidebar and on a phone.
- Change size with fluid values (`clamp()` with a `rem` part, the largest no more than about 2.5 times the smallest). Change structure with a query. In a working app, text in controls stays one size.
- Never detect a phone by user agent or touch by width. Ask for the ability: `(pointer: coarse)`, `(hover: hover) and (pointer: fine)`.
- Draw one tree where you can. Two copies of a part, one hidden per width, drift apart and are read out twice unless the hidden one is `display: none`.

## What each part becomes

| On a desktop | On a phone |
|---|---|
| Sidebar | A bar of tabs at the bottom: five at most, icon with a word, the current one marked. The rest behind the last tab, in a sheet that also searches |
| Page heading with buttons | One bar that stays at the top: way back, short title, the one main action, a menu for the rest |
| List beside detail | One at a time. Opening an item replaces the list; Back returns to the same scroll position, filters kept |
| Table | Rows of two or three lines: the name, the one or two values people compare, the state. Not every column with its label |
| Row of filters | Search, and one Filter button that shows how many are on. What is filtered is written above the list, with Clear |
| Toolbar | The main action stays out; the others go in a menu. The main action never goes in the menu |
| Three columns about one record | One column, the next action first, with a bar that jumps to each part and shows which one is on screen |
| Dialog | A sheet from the bottom edge, its main button full width and above the keyboard |
| Menu or select | A sheet with rows of 48px, or the native `<select>` |
| Long list of choices in a form or demo | The native `<select>`, or two across, so the choice and its result share a screen |
| Two-column form | One column; short pairs (amount and currency, a date and a time) stay side by side |
| Tooltip | Text that is always there, or a tap. Never a tooltip alone |
| Prose sections on a marketing page | The same words, tighter: 56 to 80px between sections, headings that still rank |

Nothing important is dropped to make room. If a phone does not need it, ask whether a desktop does.

## Reach and touch

- Frequent actions go in the bottom third, where a thumb is. The top corners are for going back and for what is rarely pressed. Destructive actions sit apart from frequent ones.
- 44x44px for anything pressed by itself, 8px between neighbours. Extend a small-looking control with a pseudo-element. Links inside a sentence are exempt.
- `touch-action: manipulation` on controls. A press shows at once, in the project's own colour (`-webkit-tap-highlight-color`), because there is no hover to confirm it.
- A swipe may be a shortcut, never the only way. Do not start one within about 20px of the screen edge: the system uses it for Back.
- A row that scrolls sideways must show it: cut an item at the edge or fade it. More than about six tabs become a select.

## Edges, heights and bars

- App shells use `100dvh`; a hero uses `svh` or a minimum height that follows its words. Bare `100vh` is taller than the visible screen while the browser's bar is showing.
- To paint under the notch, set `viewport-fit=cover` and pad every edge-hugging bar with `env(safe-area-inset-*)`, added to or `max()`ed with the design's own padding. Do both or neither.
- Everything fixed or sticky together takes at most a quarter of a phone screen, and a third on the smallest one. Turned sideways (844x390) the same bars must leave room to work.
- One scrolling area a screen. Sheets and menus use `overscroll-behavior: contain`, so the page behind stays put.
- Never block zoom (`user-scalable=no`, `maximum-scale=1`).

## The keyboard

It covers about 40% of the screen, and most layouts are never looked at with it open.

- Fields are at least 16px on touch, or iOS zooms the page. Right `type`, `inputmode`, `autocomplete` and `enterkeyhint`.
- No autofocus on touch: the keyboard hides what the person opened the screen to read.
- `interactive-widget=resizes-content` in the viewport tag makes Android shrink the page. iOS does not: read `window.visualViewport` and lift the sheet or action bar by the difference.
- While someone types, put the tab bar away and keep the field and its button in view.

## Words

- Headings keep their order. If section headings shrink on a phone, the headings under them shrink more; a fixed 36px sub-heading under a 28px section heading is a common result of making only the big one fluid.
- Numbers, dates and names do not break; long addresses may (`overflow-wrap: anywhere`). Give flex and grid children `min-width: 0`.
- Cutting text with an ellipsis is fine for a second line in a list, never for the only copy of something.

## Check it

- Widths 320, 360, 390 and 430, plus 844x390 on its side, with touch on. `node tools/render-audit.js <url> --widths 390,320` opens narrow widths as a phone and checks targets, fields, fixed bars, heading order and page length.
- Do the main job by tapping. A tap lands where a thumb would, so it finds a button lying under another element, which a screenshot does not.
- Open every sheet, menu and form; press Back from a record; turn it sideways.
- An emulated phone has no notch, no real keyboard and no browser bar that comes and goes. Say plainly what was not tried on a real one.
