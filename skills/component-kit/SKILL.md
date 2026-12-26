---
name: component-kit
description: 'Replace hand-rolled interface components (home-made dialogs, menus, tooltips, tabs, selects, toasts, switches, date pickers) with a standard component kit for the stack, such as shadcn/ui on Base UI for React, shadcn-vue, shadcn-svelte, Web Awesome or native HTML, themed to the app''s tokens, one primitive type at a time. Use for "component kit", "Base UI", "shadcn", "replace custom components", "standardise the UI", "use a UI library", "neu", "neumorphic", "stop hand-rolling modals", or the Kit pass of a vibe-check.'
---

# component-kit

Swap the app's hand-made interactive pieces for one standard kit, keeping every feature, behaviour and word. The kit brings correct keyboard, focus, ARIA and dismissal; the app's tokens keep the look.

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo (`docs/...` when working inside vibe-check itself). Rules live in `$KIT/docs`, tools in `$KIT/tools`. Read `$KIT/docs/ui/kits.md` first (choosing, mapping, theming, migration), then `$KIT/docs/ui/foundations.md` (the decision this skill carries out).

**This skill and `component-contract`.** `component-kit` replaces primitives with a kit's. `component-contract` checks and fixes how one primitive behaves against `$KIT/docs/ui/contracts.md`. Use both: this skill swaps a primitive, then the contract is the acceptance check for the swap. Behaviour a kit does not cover (a hand-built combobox kept on purpose, the app's own overlay manager) stays with `component-contract`.

## Steps

1. **Read the decision.** The foundation decision is at the top of `vibe-check/report.md` and in `DESIGN.md` ("Foundation"). Do not choose again. If there is none:
   - inside a vibe-check run, stop and ask the two questions in `foundations.md` (or, told not to ask, take the recommended option and say so);
   - used on its own, take the recommendation from `node $KIT/tools/inspect.js . --survey` (`kit.foundation`, `kit.recommended`) and state the choice and why in one line, for example: "Vue app with no kit: shadcn-vue on Reka UI, the same system as shadcn ported to Vue."
   - Decision D ("layouts only"): stop; nothing to do here. Decision C ("entirely new stack"): the new codebase gets the kit at set-up (step 3) and screens are built with it; skip step 5 in the old app.
2. **Inventory the hand-rolled primitives.** Run `node $KIT/tools/slop-scan.js` and keep CMP-16 to CMP-22 (plus CMP-10 for `alert`, `confirm`, `prompt`). Then read the code for what a regex misses: absolute popups toggled by click, `.active` tab swapping, div-based selects and comboboxes, custom date pickers, accordions, command palettes, a second copy of a primitive in another file. For each site write one line: file, what it is, its kit replacement (mapping table in `kits.md`), and its current behaviour (opens on, closes on, focus on open and close, scroll lock, events, what tests assert).
3. **Install the kit** for the decision (exact versions pinned; a new dependency is recorded in the commit message with the reason):

   | Decision | Commands |
   |---|---|
   | React or Next.js, shadcn on Base UI | follow `docs/ui/kits.md`, "Installing shadcn/ui on Base UI without surprises" (Tailwind 4 and the `@/` alias first; `init -b base -t vite -p <preset> -y`; `add -y -o <components>`; then clean what it generates) |
   | React, keep shadcn on Radix | nothing to install; `npx shadcn@latest add <component>` stays on Radix; move a component to Base UI only when you touch it |
   | React, neu (soft, tactile; on Radix) | follow `docs/ui/kits.md`, "neu: the soft, tactile option for React" (`init -b radix`, then the theme and each component by address; then its theme block and gate fixes) |
   | React Aria | `npm i react-aria-components` |
   | Vue, shadcn-vue on Reka UI | `npx shadcn-vue@latest init`, then `npx shadcn-vue@latest add <components>` |
   | Nuxt UI | `npx nuxi module add ui` |
   | Svelte, shadcn-svelte on Bits UI | `npx shadcn-svelte@latest init`, then `npx shadcn-svelte@latest add <components>` |
   | Solid, Kobalte | `npm i @kobalte/core` |
   | Angular, Angular Aria and the CDK | `ng add @angular/cdk && npm i @angular/aria` (Spartan: its CLI, per its docs) |
   | No framework, native plus Web Awesome | the pinned `<link>` and `<script type="module">` from `kits.md`, or a vendored bundle of only the components used |
   | Rebuild in React (from another stack) | first `plan-change`: page order, the preview switch (a route prefix or a flag, so old and new pages run side by side), the parity check per page. Then set up React with Vite (or Next.js when the app needs server rendering), `npx shadcn@latest init`, and the app's tokens. One page per change; the old page is deleted when its replacement ships. |

4. **Theme it from the tokens, before any swap.** Map the kit's theme variables to the app's tokens (`kits.md`, "Theming"): shadcn's `--background`, `--primary`, `--radius` and the rest; neu's `--neu-surface` and shape tokens; Web Awesome's `--wa-*` and `::part`; headless kits use the app's own classes and the kit's state attributes. Use `DESIGN.md` from `ui-direction` (which takes the reference product from the foundation decision); with no `DESIGN.md`, run `ui-direction` first. Light and dark both. Commit: `vibe-check: kit tokens`.
5. **Swap one primitive type at a time, in this order:** buttons and inputs; dialogs and sheets; menus and popovers; tooltips; tabs and segmented controls; selects and comboboxes; toasts; switches and checkboxes; date pickers. For each type:
   - move every instance of the type in one change, through the app's existing call site where there is one (`openModal`, `toast`, `ask` keep their names; their insides change);
   - keep behaviour, copy and structure; note in the commit any behaviour the kit changes on purpose (focus trap, scroll lock, close on select, portal) and accept it only when it matches `contracts.md`;
   - **delete the hand-rolled version in the same change**: markup, CSS, its Escape, outside-click and focus code, its z-index rules;
   - run the project's checks; screenshot the affected screens at 1440, 1024 and 390 in each theme (`node $KIT/tools/render-audit.js <url> --widths 1440,1024,390 [--theme dark]`) and compare with the previous set; walk the primitive with the keyboard against its block in `contracts.md` (`component-contract`, audit mode);
   - commit: `vibe-check: kit <type> (<n> sites)`. A swap that breaks the checks is fixed or reverted before the next type.
6. **Lock it in.** Keep CMP-16 to CMP-22 at their default severity in `.slopscan.json` so a new hand-rolled copy fails `slop-scan --strict`; waive a site only with a reason under `why` (for example a combobox kept because the kit's is paid). Add a line to `AGENTS.md` Project facts naming the kit and where its components live.

## Exit criteria
- `slop-scan` reports no CMP-16 to CMP-22 and `inspect.js` no CMP-23, except waivers recorded with a reason.
- Every swapped primitive meets its block in `docs/ui/contracts.md` (checked with the keyboard and in tests by role and name).
- The project's own checks pass after every swap; no hand-rolled copy of a swapped type is left in the code.
- Before and after screenshots compared for every affected screen, in each theme; no screen lost a feature, a word or its layout.
- One kit in the app; its theme comes from the app's tokens.
