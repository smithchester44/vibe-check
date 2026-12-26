# Component kits

Generated interfaces tend to hand-roll the same dozen interactive pieces: dialogs, slide-over panels, popovers, menus, tooltips, tabs, selects, comboboxes, toasts, switches, checkboxes and date pickers. Each copy gets keyboard handling, focus, ARIA and dismissal slightly wrong, and each copy is wrong in a different way. A component kit replaces them with one tested implementation per primitive. Your tokens still decide the look; the kit decides the behaviour.

This page says which kit to use for which stack, how each hand-rolled pattern maps to a kit component, how to theme a kit to the app's tokens, and how to migrate without breaking anything. The `component-kit` skill follows it; the choice itself is made up front in the foundation decision ([foundations.md](foundations.md)). Behaviour that a kit does not cover is still checked against [contracts.md](contracts.md).

Versions and dates are as of December 2026. Kits move fast: check the release page before pinning, and pin exact versions.

Contents:

- [Choosing the kit](#choosing-the-kit)
- [neu: the soft, tactile option for React](#neu-the-soft-tactile-option-for-react)
- [Do not adopt](#do-not-adopt)
- [No framework, no build step](#no-framework-no-build-step)
- [Mapping hand-rolled patterns to kit components](#mapping-hand-rolled-patterns-to-kit-components)
- [Theming a kit to the app's tokens](#theming-a-kit-to-the-apps-tokens)
- [Migration method](#migration-method)
- [Keeping tests green](#keeping-tests-green)

---

## Choosing the kit

One kit per app. Pick by the stack the app runs on (or, after the foundation decision, the stack it is moving to).

| Stack | Default | Choose something else when | Install |
|---|---|---|---|
| **React or Next.js** | **shadcn/ui on Base UI.** Base UI (MIT, by the MUI team, stable since 1.0 in December 2025) is the behaviour layer; shadcn/ui copies styled components into your repo, so you own and theme them. Since July 2026 `shadcn init` uses Base UI by default. | The app already runs shadcn on **Radix**: keep Radix (it is not deprecated; every shadcn component ships in both flavours) and move a component to Base UI only when you touch it. Accessibility, internationalisation or date and time fields dominate the product: **React Aria Components** (Adobe, Apache-2.0), which has the strongest screen-reader and locale record and the most complete date pickers. No Tailwind and you want a batteries-included styled kit: **Mantine**. The person wants a soft, tactile look: **neu** (shadcn on Radix), [below](#neu-the-soft-tactile-option-for-react). | `npx shadcn@latest init`, then `npx shadcn@latest add dialog popover dropdown-menu tooltip tabs select combobox sonner switch checkbox accordion calendar` (`init -b radix` keeps Radix). React Aria: `npm i react-aria-components`. |
| **Vue 3** | **shadcn-vue on Reka UI** (Reka UI was Radix Vue; MIT; has calendar, date picker, toast and combobox). Same copy-in model as shadcn. | You need widgets Reka lacks (colour picker, tour, file upload): **Ark UI for Vue**. | `npx shadcn-vue@latest init`, then `npx shadcn-vue@latest add ...` |
| **Nuxt** | **Nuxt UI v4** (Reka UI plus Tailwind; MIT; every component free since v4). | You prefer owning the component code: shadcn-vue. | `npx nuxi module add ui` |
| **Svelte 5 or SvelteKit** | **shadcn-svelte on Bits UI** (MIT; date picker, range picker, combobox and command palette included; toasts come from svelte-sonner). | Exotic widgets: **Ark UI for Svelte**. | `npx shadcn-svelte@latest init`, then `npx shadcn-svelte@latest add ...` |
| **SolidJS** | **Kobalte** (headless, covers the whole list including calendar, date picker and toast; note it went from 0.13 to 2.x in late 2026). | Ark UI for Solid. | `npm i @kobalte/core` |
| **Angular** | **Angular Aria plus the CDK** (`@angular/aria` for combobox, select, listbox, menu, tabs, toolbar, accordion, tree, grid; `@angular/cdk` for dialogs, overlays and tooltips). | You want the shadcn model: **Spartan** (`@spartan-ng/brain` headless plus styled "helm" components). | `ng add @angular/cdk && npm i @angular/aria` |
| **No framework, no build step, or server-rendered pages** | **Native HTML first** (`<dialog>`, the `popover` attribute, `<details>`), plus the **free core of Web Awesome** (MIT web components, the successor to Shoelace) for the hard widgets: menus, tabs, selects, tooltips, toasts, switches. Details below. | The look must be styled with the app's own utility classes everywhere and a bundler is acceptable: **Zag.js** vanilla adapter plus **Floating UI** (light DOM, every widget, you write the markup). | One stylesheet and one module script from a CDN, pinned; see below. |
| **Several frameworks, one behaviour** | **Ark UI** (Zag.js state machines; React, Vue, Svelte, Solid and a vanilla adapter; the widest widget coverage of any headless kit). | | `npm i @ark-ui/react` (or `/vue`, `/svelte`, `/solid`) |

**Already on a decent kit?** Keep it. Mantine, Chakra UI v3, HeroUI v3 and Headless UI apps do not need to switch; the work is removing the hand-rolled copies that sit beside the kit. Headless UI is fine to keep but thin (no toast, tooltip or date picker) and slow-moving; do not choose it for new work.

**Why one kit.** Two kits means two focus managers, two layering systems and two sets of state attributes. Overlays from different systems stack in the wrong order and Escape closes the wrong layer.

## Installing shadcn/ui on Base UI without surprises

Found by running it unattended on real apps (December 2026). Do these in order and the CLI never stops to ask:

1. **Tailwind 4 first.** shadcn's current components are written for Tailwind v4; on v3 the build breaks. Upgrade with `npx @tailwindcss/upgrade` (or install `tailwindcss @tailwindcss/vite` and replace the v3 config with `@import "tailwindcss";` in the main CSS), and check the app still builds before going on.
2. **The `@/` path alias.** Add `"paths": { "@/*": ["./src/*"] }` to `tsconfig.json` (or `jsconfig.json` in a JavaScript project) and `resolve.alias` `'@'` to `src` in the Vite config. The CLI writes its imports through it.
3. **Init without prompts:** `npx shadcn@latest init -b base -t vite -p <preset> -y` (`-t next` for Next.js). `-y` alone still asks for a preset; the presets are visual styles (as of December 2026: nova, vega, maia, lyra, mira, luma, sera, rhea; mira is compact and dense, suits data apps; maia is soft and rounded). Set `"iconLibrary": "lucide"` in `components.json` before adding components if the app uses Lucide.
4. **Add without prompts:** `npx shadcn@latest add -y -o <components...>`. Without `-o` the CLI stops to ask about overwriting a file it already wrote (often `button.tsx`); with it, re-apply step 5 to the files it rewrote.
5. **Clean what it generates** (the copied components are yours to own, and some carry tells vibe-check flags):
   - `transition-all` in button, badge, tabs, toggle, switch: replace with the named properties (`transition-[color,background-color,border-color,box-shadow,opacity,transform]`), MOT-2;
   - `backdrop-blur-*` on the dialog and sheet overlays: remove, COL-9;
   - `sonner.tsx` imports `next-themes`: outside Next.js, read the app's own theme instead (or drop the file and its dependency);
   - check every component imports `cn` from the project's `@/lib/utils`; a CLI run that resolves the alias wrongly can write `from "cn"`, and npm then installs an unrelated package of that name;
   - `chart.tsx` injects its colour config with `dangerouslySetInnerHTML` (code-scan ENG-X2): static, never data; mark that line `vibe-ok: ENG-X2 ...` with the reason.
6. **Token names:** shadcn's theme uses `--background`, `--foreground`, `--primary`, `--muted`, `--accent`, `--border`, `--ring`, `--radius` and friends. When the kit comes in, those names win: map the app's own tokens (and DESIGN.md's) onto them, and rename any app token of the same name that means something else (an app `--accent` that is a brand orange becomes `--brand`).
7. If the page shares a document with an older stylesheet that is not in a cascade layer (a partial migration), import Tailwind with `important` or put the old CSS in a layer; layered utilities lose to unlayered CSS.

## neu: the soft, tactile option for React

[neu](https://neu.beyondtheinnovation.com) (MIT, by Beyond The Innovation) is a shadcn registry of about 50 neumorphic components: buttons, fields and panels moulded from the page's own surface, raised when idle and sunk when pressed, selected or editable. The components keep shadcn's names and props and sit on **Radix**; what changes is the surface. Every shadow, face, text colour and focus ring is worked out from one colour, `--neu-surface`.

**When.** The person picked it, or asked for soft, tactile or neumorphic, and the app is React or being rebuilt in it. It suits roomy screens with few controls: settings, players, timers, calculators, device and smart-home panels, small consumer apps. It does not suit dense tables, queues or long forms, where every raised row competes; say so and recommend the default. There is no version for other frameworks.

**It is the app's one kit.** Set shadcn up on Radix, not Base UI, and do not mix the two. An app already on Base UI would have to move every overlay to Radix first: tell the person that before they choose. Use the plain shadcn Radix component only for a piece neu lacks (chart, for example).

### Install

1. Needs React, Tailwind 4 and the shadcn CLI: steps 1 to 4 of the section above, with `init -b radix` in place of `-b base`.
2. The theme, then the components you use, by address (there is no install-everything item):

   ```sh
   npx shadcn@latest add -y -o https://neu.beyondtheinnovation.com/r/neu-theme.json
   npx shadcn@latest add -y -o https://neu.beyondtheinnovation.com/r/neu-button.json https://neu.beyondtheinnovation.com/r/neu-dialog.json
   ```

   They land in `components/ui/neu/`, imported as `@/components/ui/neu/button`. Combobox, date picker and data table are recipes, not components: `neu-combobox-demo`, `neu-date-picker-demo`, `neu-data-table-demo`.
3. It is a third party's code from an address with no version in it: read the diff before committing, and put the date fetched in the commit message.
4. Put `neu-ground` on the page's root element so the page and its controls share one surface.
5. Never put `shadow-*`, `ring-*` or `transition-*` utilities on a neu element: depth, focus and press are its own.

### Theme

neu does not read shadcn's variables, so point it at them once, unlayered, after its theme:

```css
:root {
  --neu-surface: var(--background);   /* a mid-light tint: on pure white the light shadow has nowhere to go */
  --neu-radius: var(--radius);
  --neu-distance: 6px;                /* the default 12px / 24px is showroom depth */
  --neu-blur: 12px;
}
.dark { --neu-surface: var(--background); }
```

- The stock surface, `oklch(0.92 0.005 250)`, left as it is counts as an untouched default (COL-3).
- Set these on `:root`, not on a wrapper: dialogs, menus and tooltips render in a portal outside the wrapper and would miss them.
- Shape: `--neu-light-angle`, `--neu-shade` (strength), `--neu-face` (curve). Keep one light angle for the whole app.

### Where it meets vibe-check's gates

Neumorphism's known fault is controls that melt into the page. neu solves its text colours for contrast (7.2:1, muted 4.6:1), but its resting buttons and cards have no border in normal contrast mode. Do these with the theme, then measure:

| Gate | What to do |
|---|---|
| G9 field edges at 3:1 (floor, no waiver) | `.neu-field { border-color: var(--neu-text-muted); }`, unlayered. Same for the unchecked checkbox, radio and switch if their edge measures under 3:1. |
| G25, G11 one obvious first action | The default button is the page's own colour. Give the one primary action the accent: `style={{ '--neu-surface': 'var(--primary)' }}`, wrapped once as a variant in `button.tsx`; its text colour follows. |
| G50 raised lighter than the canvas in dark (floor) | Raised cards share the canvas colour, so set a `--neu-surface` a few points lighter on them under `.dark`. |
| G57, COL-15 three surface levels | One surface everywhere is one level. Give the sidebar a slightly darker `--neu-surface` and leave the canvas flat. |
| G21, CMP-3 no card in a card | Depth goes on controls and one level of panel. Rows, table cells and text blocks stay flat. |
| Browser floor | Chrome 119, Safari 16.4, Firefox 128. Older browsers lose the shadows, so check who uses the app. |

With the feel layer below, keep its feedback (`useFeedback`, `Swap`, `nudge`) and leave out its surfaces (`feel-raised`, `feel-stage`, `feel-solid`, `feel-control`) on neu elements. Delete the two `[data-slot="button"]` press rules from the app's copy of `feel.css`: neu's buttons already sink, and those rules would override it.

## Do not adopt

| Kit | Why |
|---|---|
| PrimeVue 5, PrimeReact 11, PrimeNG 22 | No longer MIT since July 2026: a source-available licence that is free only for small organisations and needs a licence key above that. Do not put it in an app whose owner has not agreed to the terms. |
| Shoelace 2 | Sunset: no active development; it became Web Awesome. Migrate (`prefix`/`suffix` slots became `start`/`end`, `help-text` became `hint`). |
| Material Web (`@material/web`) | In maintenance mode since June 2024; no planned work. |
| Tippy.js | Unmaintained (last release 2021). Use the kit's tooltip, or Floating UI for positioning. |
| Park UI | Its styled layer has not been released since late 2024; use Ark UI directly. |
| Melt UI for Svelte 4 (`@melt-ui/svelte`) | No release since early 2025; use Bits UI. Its successor `melt` is still pre-1.0. |
| A second kit beside the first | See "Why one kit". |

---

## No framework, no build step

A no-build or server-rendered app (plain HTML and JavaScript, maybe a utility CSS file, pages served as they are) has three routes:

1. **Native platform primitives.** Zero bytes, light DOM, your CSS styles everything.
2. **A web-component kit.** One script tag; standard keyboard behaviour; Shadow DOM.
3. **Headless vanilla libraries** (Zag.js, Floating UI). Light DOM, but you write the markup and in practice need a bundler.

The recommendation is native for anything that is mostly show and hide, and Web Awesome's free core for the widgets whose keyboard behaviour is hard.

### What native HTML gives you

| Feature | Use it for | Safe to rely on (Dec 2026) |
|---|---|---|
| `<dialog>` with `showModal()` | Modals, slide-over panels (styled to an edge), confirmations | Yes, in every current browser. Top layer, focus kept inside, Escape and an inert background for free. |
| `<dialog closedby="any">` | Click outside to close | Not in Safari. Add a ten-line outside-click handler or a polyfill. |
| `popover` attribute with `popovertarget` | Popovers, the surface of a menu, a toast layer | Yes. Top layer and light dismiss. A menu still needs arrow-key focus and ARIA roles from you. |
| Invoker commands (`commandfor`, `command`) | Opening dialogs and popovers without script | Newly supported everywhere (late 2025); polyfill for older browsers still in use. |
| CSS anchor positioning | Placing a popover next to its trigger | Too new to depend on alone; use Floating UI or a polyfill. |
| `popover="hint"`, `interestfor` | Hover tooltips without script | Not in every browser. Do not rely on them. |
| Customisable `<select>` (`appearance: base-select`) | Styled selects | Progressive enhancement only; it falls back to an ordinary select, which is acceptable. |
| `<details name="group">` | Accordions, exclusive disclosure | Yes. |
| `inert` | Disabling the page behind something | Yes. |

What native does not give you: accessible tabs, a menu with roving focus and type-ahead, a combobox, a toast queue that announces itself, and a date picker beyond `<input type="date">`. Those are exactly the pieces generated apps get wrong, so take them from a kit.

### Web Awesome, free core

Web Awesome (MIT core; a paid Pro tier) is a set of web components built on Lit. The free core covers dialog, drawer, popover, dropdown, tooltip, tab group, select, toast, switch, checkbox, radio, details, slider, number input and more. **Combobox, date picker, date input and data grid are Pro only.** For those use `<input type="date">` and `<input list>` with `<datalist>` for simple cases, or a free alternative such as Lion's combobox or Zag's combobox machine (bundled), or keep a hand-rolled one and fix it against the combobox contract in [contracts.md](contracts.md).

Load it pinned. Where a content security policy blocks the default CDN host, the page renders unstyled without any error, so use the jsDelivr build:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@awesome.me/webawesome@3.16.0/dist-cdn/styles/webawesome.css">
<script type="module" src="https://cdn.jsdelivr.net/npm/@awesome.me/webawesome@3.16.0/dist-cdn/webawesome.loader.js"></script>
```

The loader imports each component the first time the page uses it. To serve no third-party host at runtime, bundle only the components you use: `npm pack @awesome.me/webawesome`, an entry file importing `dist-cdn/components/<name>/<name>.js` for each, then `npx esbuild entry.js --bundle --minify --format=esm`. About fourteen components came to roughly 85 KB gzipped, Lit included.

Things to know before adopting it:

- **Shadow DOM.** Utility classes do not reach inside a component. Style through its `--wa-*` tokens, its own custom properties, `::part(...)` and `:state(...)`. Keep all part styling in one CSS block.
- **Cascade layers.** Web Awesome declares its own layers; unlayered app CSS wins over them. Do not load its reset into an app with its own base styles: load the theme file rather than the all-in-one stylesheet if the reset fights yours.
- **Light and dark.** It switches with `.wa-light` and `.wa-dark`. Set the class on `<html>` from the same code that sets the app's own theme.
- **Fonts.** Its default theme uses system fonts; point `--wa-font-family-body` and `--wa-font-family-heading` at the app's.
- **Focus.** `document.activeElement` is the component's host, not the inner button. Code that restores focus, or keyboard shortcuts that ignore keys "while typing", must look inside `shadowRoot.activeElement` and treat `wa-input` and `wa-select` as typing targets.
- **Events.** Components emit `wa-*` events (`wa-show`, `wa-after-hide`) and standard `change` and `input` on form controls. Event delegation on click still works on the host; targets from inside are retargeted to the host.
- **Churn.** Minor releases arrive monthly and some deprecate parts. Pin the exact version and upgrade on purpose.
- **Tests in a simulated DOM.** Stub `showModal`, `close`, `showPopover` and `hidePopover` if your test DOM lacks them; wait for `customElements.whenDefined(...)` and the component's `updateComplete`; assert on host attributes (`open`, `value`, `checked`) and events, not on internals.

---

## Mapping hand-rolled patterns to kit components

Find the left column in the code (the `slop-scan` rules CMP-16 to CMP-22 point at the common ones); replace it with the component in your kit's column. Kobalte, Angular Aria and the CDK, Spartan and Nuxt UI mostly use the WAI-ARIA pattern names below; check their docs for the exact export.

| Hand-rolled pattern | Base UI | shadcn on Radix | React Aria | Ark UI | Reka UI (Vue) | Bits UI (Svelte) | Web Awesome (free) | Native HTML |
|---|---|---|---|---|---|---|---|---|
| A `div` modal with a backdrop and its own Escape and focus code | `Dialog` | `dialog` | `Modal` + `Dialog` | `Dialog` | `Dialog` | `Dialog` | `<wa-dialog>` | `<dialog>` + `showModal()` |
| "Are you sure?" (`confirm()` or a custom one) | `AlertDialog` | `alert-dialog` | `Dialog role="alertdialog"` | `Dialog role="alertdialog"` | `AlertDialog` | `AlertDialog` | `<wa-dialog>` with two buttons | `<dialog>` + `<form method="dialog">` |
| Slide-over panel or side sheet | `Drawer` | `sheet` or `drawer` | `Modal` styled as a sheet | `Drawer` | `Drawer` | `Dialog` styled | `<wa-drawer>` | `<dialog>` styled to an edge |
| An absolutely positioned box toggled on click | `Popover` | `popover` | `Popover` + `DialogTrigger` | `Popover` | `Popover` | `Popover` | `<wa-popover>` | `popover` + `popovertarget` + Floating UI |
| Action menu ("..." button) | `Menu` | `dropdown-menu` | `MenuTrigger` + `Menu` | `Menu` | `DropdownMenu` | `DropdownMenu` | `<wa-dropdown>` + `<wa-dropdown-item>` | none: popover plus your own arrow-key focus |
| Right-click menu | `ContextMenu` | `context-menu` | `Menu` with a manual trigger | `Menu` (context trigger) | `ContextMenu` | `ContextMenu` | `<wa-dropdown>` placed by hand | none |
| A `title=` tooltip or a div shown on hover | `Tooltip` | `tooltip` | `TooltipTrigger` + `Tooltip` | `Tooltip` | `Tooltip` | `Tooltip` | `<wa-tooltip for="id">` | `title` (poor) |
| Rich preview on hover | `PreviewCard` | `hover-card` | `Popover` on hover | `HoverCard` | `HoverCard` | `LinkPreview` | `<wa-popover>` | none |
| Tab bar that swaps an `.active` class | `Tabs` | `tabs` | `Tabs` | `Tabs` | `Tabs` | `Tabs` | `<wa-tab-group>` + `<wa-tab>` + `<wa-tab-panel>` | none |
| Segmented control | `ToggleGroup` | `toggle-group` | `ToggleButtonGroup` | `SegmentGroup` | `ToggleGroup` | `ToggleGroup` | `<wa-radio-group>` with button appearance | styled radio inputs |
| A select made of divs | `Select` | `select` | `Select` | `Select` | `Select` | `Select` | `<wa-select>` + `<wa-option>` | `<select>` |
| Type-ahead or autocomplete input | `Combobox` / `Autocomplete` | `combobox` (popover + command) | `ComboBox` / `Autocomplete` | `Combobox` | `Combobox` | `Combobox` | Pro only | `<input list>` + `<datalist>` |
| Command palette | `Dialog` + `Combobox` | `command` | `Autocomplete` + `Menu` in a `Modal` | `Combobox` in a `Dialog` | `command` (shadcn-vue) | `Command` | `<wa-dialog>` + a list you build | `<dialog>` + a list you build |
| Toast or snackbar on a timer | `Toast` | `sonner` | `UNSTABLE_Toast` (still marked unstable) | `Toast` | `Toast` | svelte-sonner | `<wa-toast>` | a `popover="manual"` region with `role="status"` |
| Toggle switch built from a checkbox and a sliding knob | `Switch` | `switch` | `Switch` | `Switch` | `Switch` | `Switch` | `<wa-switch>` | `<input type="checkbox" role="switch">` |
| Checkbox, including indeterminate | `Checkbox` | `checkbox` | `Checkbox` | `Checkbox` | `Checkbox` | `Checkbox` | `<wa-checkbox indeterminate>` | `<input type="checkbox">` + `.indeterminate` |
| Collapsible sections | `Accordion` / `Collapsible` | `accordion` / `collapsible` | `Disclosure` / `DisclosureGroup` | `Accordion` / `Collapsible` | `Accordion` / `Collapsible` | `Accordion` / `Collapsible` | `<wa-details>` | `<details name="group">` |
| Date picker | none: use shadcn `calendar` or React Aria | `calendar` + `popover` | `DatePicker` / `DateRangePicker` | `DatePicker` | `DatePicker` / `DateRangePicker` | `DatePicker` / `DateRangePicker` | Pro only | `<input type="date">` |
| Number stepper | `NumberField` | an input | `NumberField` | `NumberInput` | `NumberField` | none | `<wa-number-input>` | `<input type="number">` |
| A clickable `div` or `span` | `Button` (or a real `<button>`) | `button` | `Button` | a `<button>` | a `<button>` | `Button` | `<wa-button>` | `<button type="button">` or `<a href>` |

---

## Theming a kit to the app's tokens

The kit must look like the app, not like the kit's demo site. Set its theme once from the app's tokens (or from `DESIGN.md`, written by `ui-direction` from the foundation decision); never edit each component's styles one by one.

- **Headless kits** (Base UI, Radix, React Aria, Ark, Reka, Bits, Kobalte, Zag, Angular Aria): there is no theme to set. Style with the app's own classes and tokens, and use the kit's state attributes for states: `data-[open]`, `data-[highlighted]`, `data-[disabled]` in Base UI; `data-[state=open]` in Radix; `data-[focus-visible]`, `data-[selected]` in React Aria; `data-state`, `data-highlighted` in Ark and Zag.
- **shadcn and its ports** (shadcn-vue, shadcn-svelte, Spartan): its CSS variables are the theme (`--background`, `--foreground`, `--primary`, `--primary-foreground`, `--muted`, `--accent`, `--border`, `--input`, `--ring`, `--radius` and the rest). Point them at the app's tokens rather than leaving the generated values:

  ```css
  :root {
    --background: var(--surface);
    --foreground: var(--ink);
    --primary: var(--accent);
    --primary-foreground: var(--accent-ink);
    --border: var(--rule);
    --ring: var(--focus);
    --radius: var(--radius-control);   /* 0 for a square design */
  }
  .dark { /* the same mapping to the dark tokens */ }
  ```

  The untouched shadcn defaults (`--radius: 0.625rem`, a stock neutral base colour) are themselves a tell (`slop-scan` COL-3).
- **Web Awesome:** map the `--wa-*` tokens once, in an unlayered block after its theme so it wins, and style parts in the same block. Check token names against the theme file of the version you pinned: names have changed between minor releases.

  ```css
  :root, .wa-light, .wa-dark {
    --wa-font-family-body: var(--font-sans);
    --wa-font-family-heading: var(--font-sans);
    --wa-border-radius-scale: 0;            /* square design */
    --wa-color-brand-fill-loud: var(--accent);
    --wa-color-brand-on-loud: var(--accent-ink);
    --wa-color-focus: var(--focus);
  }
  wa-dialog::part(dialog) { background: var(--surface); box-shadow: none; }
  ```
- **Styled kits** (Mantine, Chakra, HeroUI, Nuxt UI): use their theme object or variables, generated from the same token file. Never fork component CSS.
- **Dark mode:** drive the kit's theme switch from the code that already switches the app's theme, on the root element, never per component.

---

## Feel: depth and motion on top of the kit

A kit's defaults are flat on purpose: one tone, no texture, fades. Once the kit's tokens are in, add the feel layer so the app has depth that points the eye and feedback that keeps it ([craft.md](craft.md#depth-and-texture), [craft.md](craft.md#motion)). Copy [`templates/ui/feel.css`](../../templates/ui/feel.css) and [`templates/ui/feel.tsx`](../../templates/ui/feel.tsx), set the dark selector at the top of `feel.css` to the app's, import the CSS after the kit's tokens, then wire it in once, in the shared components, never page by page:

1. **Button** (`components/ui/button.tsx`): call `useFeedback({ quiet, confirm })` and pass `onClick` through its `wrap`; set `data-feel` and `aria-busy` from its state; an icon-sized button wraps its children in `<Swap>` with a spinner and a check. Give the filled variant `feel-solid` and the outlined one `feel-control`; replace the kit's 1px press translate with the scale in `feel.css`. Add `quiet` (no flourish: approve, next, keyboard-driven actions) and `confirm` (a sync action whose result is otherwise invisible: copy, save in place) props.
2. **Call sites:** a handler that does async work returns its promise (`onClick={() => save()}`, not `onClick={() => void save()}`), so the button can show busy and done. A button that already shows its own spinner keeps its handler as it is.
3. **Sheet and drawer:** add `clip-path` to the popup's transition and start it from the side it enters (`inset(0 0 0 100%)` for a right sheet) with `clip-path: inset(0)` at rest; exit by fading only. Use `--feel-shadow-float` for the popup and `--feel-dim` for the backdrop. Popovers, menus and dialogs take `--feel-shadow-float` and the float surface.
4. **Layout:** the sidebar is `feel-chrome`, the page `feel-canvas`, list panes and table blocks `feel-raised`, the open object `feel-stage`, the open row `feel-selected`. A list-and-detail view is a `feel-focus-host` with the list as `feel-focus-target` and the detail as `feel-focus-work`.
5. **Icons that change:** `<Swap>` for every conditional icon (copy and copied, sort direction, play and pause); a disclosure is one chevron with `feel-turn`.
6. **Keyboard navigation:** call `nudge(listElement, dir)` when j, k or an arrow key is pressed at the first or last item.
7. **No `//` outside a comment in the built stylesheet.** Some hosts that serve an app's HTML treat it as a line comment and drop the rest of the line, which in a minified stylesheet is most of it (every icon button then shows its hidden spinner and tick). Percent-encode it in URLs (`%2F%2F`), fail the build on it, and if the app is served by such a host, serve it the same way in the test harness so screenshots show what production shows.
8. **Check it** in both themes at 2x slow motion (DevTools, Animations), with reduced motion on, and with `tools/render-audit.js` (COL-15).

## Migration method

The aim is the same app with better parts: same features, same behaviour, same words, same page structure. Each step is small enough to review and revert.

1. **Inventory.** Run `slop-scan` (rules CMP-16 to CMP-22) and read the code for the rest: `role="dialog"` without `<dialog>`, fixed full-screen backdrops, click-toggled absolute popups, hover tooltips, `.active` tab swapping, divs pretending to be selects, `setTimeout` toasts, checkbox-and-knob switches, `alert(`, `confirm(`, `prompt(`. For each site record what it does today: what opens it, what closes it (Escape, outside click, a button), where focus goes on open and on close, scroll lock, stacking, events fired, what the tests assert. That record is the behaviour to keep.
2. **Adopt the kit's tokens first.** Install the kit, set its theme from the app's tokens (above), and change nothing else. Commit. Every later swap then looks right on arrival.
3. **Swap one primitive type at a time**, in this order: buttons and inputs; dialogs and sheets; menus and popovers; tooltips; tabs and segmented controls; selects and comboboxes; toasts; switches and checkboxes; date pickers. Move all instances of a type in one change, so overlays of one family share one layering system.
4. **Keep the call sites.** If the app has `openModal(id)`, `toast(message)` or `ask(question)`, keep those names and change their insides to the kit. Callers do not move; behaviour is centralised.
5. **Delete the hand-rolled version in the same change**: its markup, CSS, Escape and outside-click handlers, z-index rules. Left in place, the two fight.
6. **Watch for deliberate behaviour changes.** Kits trap focus and lock scroll in modals (a layout may have relied on the page scrolling); close menus on selection and outside press; render overlays in a portal or the top layer (CSS that depended on a parent selector stops applying); fire their own open-change events at different moments; do not show tooltips on touch. Note each change you accept in the commit message.
7. **After each swap:** run the project's checks, take screenshots of the affected screens in each theme and width and compare with the previous ones, and walk the primitive with the keyboard against its block in [contracts.md](contracts.md).
8. **Lock it in.** Once a type is migrated, its `slop-scan` rule stays at its default severity in `.slopscan.json` so a new hand-rolled copy fails the check.

## Keeping tests green

- Query by role and accessible name (`getByRole('dialog', { name: 'Edit invoice' })`), not by class names the kit replaces. Rewrite brittle queries before the swap, not after.
- Overlays render in a portal or the top layer: search `document.body`, not the component's container.
- Simulated DOMs lack layout (positions come back as zero), may lack `showModal` and the Popover API (stub them), have partial pointer events (kit menus open on pointer down: use a user-event library rather than a bare click event) and no `ResizeObserver` (stub it).
- Web components: wait for definition and for the component to finish updating before asserting.
- Run an accessibility checker (for example axe) on every screen in each theme before and after a swap. A swap should remove violations; one that adds any is not finished.

Sources and licences for every kit named here: [../sources.md](../sources.md), "Component kits".
