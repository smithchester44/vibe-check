# Sources and licences

This kit paraphrases, merges and reorganises ideas from the sources below. It does not reproduce their text or vendor their files. Licences were checked on 2026-12-17, and on 2026-12-30 for the phone rules. If you copy actual files from any of them into your own project, keep their licence text and copyright line alongside.

## Attribution required

**unslop by Damir Sokolovsky (@heydamir)**, https://github.com/heydamir/unslop, licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Portions of [ui/process.md](ui/process.md) (the direction method and the ordered fix passes), [ui/tells.md](ui/tells.md) ("quiet chrome, rich content" and parts of the signs list) and [ui/craft.md](ui/craft.md) (app token starting values) are adapted from it. Changes: paraphrased, merged with other sources, reorganised and extended.

## Interface: anti-slop skills and design systems

| Source | Licence | What it contributed |
|---|---|---|
| [nutlope/hallmark](https://github.com/nutlope/hallmark) | MIT ("Hallmark contributors"); its photo library entries keep their own CC or public-domain licences | The tiered gate model (floor, reflex, finish) with evidence-based waivers, the eight-state table, field and overlay recipes, the surface ladder, motion durations and bans, data-viz and dark-mode derivation rules, app-screen scope, the fresh-context finish review. |
| [heydamir/unslop](https://github.com/heydamir/unslop) | **CC BY 4.0**, credit above | The direction-first method (product, character, world, moments, signature), the nine ordered fix passes, "quiet chrome, rich content", the signs list, app token starting values (ramps, type scale, radius, motion). |
| [SalvatoreCampagnese/unslop-skill](https://github.com/SalvatoreCampagnese/unslop-skill) | MIT | P0/P1/P2 severity and code/render/judgement detectability, regex-level detection, the render audit (overlap, clipping, squeezed text, sideways scroll, painted contrast, row alignment), second-order defaults, cluster-not-single-hit calibration, palette and style config as a contract with drift detection. |
| [cursor/plugins](https://github.com/cursor/plugins), `pstack` plugin by Lauren Tan | MIT | Text-level slop rules for microcopy (machine vocabulary, "serves as", tricolons, dashes, filler); enforceable rules become lints and tests, prose survives only if it proves its value. Also the engineering material listed below. |
| [lucasmarkes/hairline](https://github.com/lucasmarkes/hairline) | MIT | Motion and interaction lessons: hit areas tested against the rest pose, stagger by distance, one highlight at a time, a designed rest state, loops that sleep off-screen, two clocks (tween for discrete, spring for continuous), checking every state small and in both themes. |
| [21st-dev/magic-mcp](https://github.com/21st-dev/magic-mcp) (`21st-ui-review`, `21st-ui-build`, `21st-design-sync`) | ISC | Review priorities split into deterministic defects, design-system drift and labelled subjective suggestions; reuse existing primitives and tokens before adding new ones; light and dark tokens as one theme. |
| [meta/astryx](https://github.com/meta/astryx) | MIT (Meta Platforms) | Component behaviour contracts (buttons, overlay dismissal stack, inputs, action groups, navigation, layout primitives and regions), design principles (colour emphasis, control rhythm, elevation, iconography, motion, non-text contrast, shape, spatial hierarchy, states), the contract format with a verification map, path- and diff-based review gating. |
| [anthropics/skills, `frontend-design`](https://github.com/anthropics/skills/tree/main/skills/frontend-design) | Apache-2.0 | Grounding the look in the subject's world before tokens; the named cliché list (eyebrows, middle-dot meta strings, welded arrows, one accented word, decorative numbering, broadsheet layouts); one orchestrated motion moment. |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | Apache-2.0 | Detector rule ideas (icon tiles, kicker chips, side stripes, text shadow, dash prefixes, skipped headings), the craft floor (grey on colour, offset shadows, tracking limits, browser surfaces), refuse-by-default list, operate mode for working apps, polish order and drift classification, the audit/critique split. |
| [vercel-labs/web-interface-guidelines](https://github.com/vercel-labs/web-interface-guidelines) | MIT | Interaction, animation, layout, content, form, performance and design rules (URL as state, hit targets, phone input and touch rules, optimistic rollback, skeletons, locale formatting, layered shadows, concentric radii, `color-scheme`). |
| [emilkowalski/skills](https://github.com/emilkowalski/skills) | MIT | Whether to animate by frequency of use, duration and easing tables, press scale, never from `scale(0)`, tooltip groups, `@starting-style`, asymmetric timing, slow-motion review; worst-case data and layout-shift checks. |
| Rauno Freiberg, [Web Interface Guidelines](https://interfaces.rauno.me) (raunofreiberg/interfaces) | **No licence stated: cited only, nothing copied** | Ideas referenced: immediate toggles, no dead zones, no weight change on hover, touch rules, focus rings via box-shadow, prediction cone for nested menus, feedback beside its trigger. |
| Refactoring UI (Adam Wathan and Steve Schoger), [refactoringui.com](https://www.refactoringui.com) | **Paid book: principles referenced only, in our own words** | Greyscale first, de-emphasise rather than emphasise, labels as a last resort, start with too much space, constrained scales, two-layer shadows, tinted greys, no grey on colour. |
| Adrian Krebs's design-slop rubric | not stated; cited only | Scoring generated design with Playwright and computed styles. |
| [batuhankarasakal/skills, `responsive-strategy`](https://github.com/batuhankarasakal/skills) | MIT (© 2026 Batuhan Karasakal) | The phone rules in [ui/mobile.md](ui/mobile.md): break where content stops fitting, components ask their container, what each part becomes, `dvh` and `svh`, safe areas, the keyboard and `visualViewport`, asking for abilities rather than devices, test widths. |
| [curiositech/some_claude_skills, `mobile-ux-optimizer`](https://github.com/curiositech/some_claude_skills) | MIT (© 2025 Erich Owens) | Cross-check for the phone rules: thumb reach, sheets, bottom tabs. |
| [funboy322/avoid-ai-design](https://github.com/funboy322/avoid-ai-design) | MIT | A tell catalogue with a scanner (cross-check for the regex approach). |

## Interface: headless primitives and platform references

| Source | Licence | What it contributed |
|---|---|---|
| [Base UI](https://base-ui.com) (mui/base-ui, v1.9.0) | MIT | Overlay anatomy (positioner and popup split), open-change reasons and veto hooks, data-state attributes and animation phases, positioning variables, modal flavours, initial-focus rules, select alignment, toast stacking variables, field state attributes. |
| [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/patterns/) | W3C Document and Software licence | Keyboard and ARIA contracts for menu button, menubar, modal dialog, alert dialog, tabs, combobox and tooltip. |
| [Radix Primitives](https://www.radix-ui.com/primitives) | MIT | Cancellable dismissal paths, `data-state` convention, tooltip skip delay, toast hotkey and swipe. |
| [React Aria](https://react-aria.adobe.com) (adobe/react-spectrum), "Building a button" | Apache-2.0 | Press and hover semantics across pointer types, virtual clicks, iOS quirks, focus-visible from input modality. |
| [Zag.js](https://zagjs.com) / Ark UI | MIT | One framework-free state machine per widget; the DOM as a projection of its state. |
| [Floating UI](https://floating-ui.com) | MIT | Positioning order (offset, flip, shift, size, arrow, hide), anchor tracking, safe polygon for submenus. |
| [shadcn/ui](https://ui.shadcn.com) | MIT | Semantic token pairs with foregrounds, owned copied code, `data-slot` attributes, variant maps. |
| [MDN: Popover API and `<dialog>`](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using) | CC-BY-SA 2.5 (prose) | Top layer, `closedby`, invoker commands, `@starting-style`, CSS anchor positioning. |

## Component kits

Recommended in [ui/kits.md](ui/kits.md) and [ui/foundations.md](ui/foundations.md); facts (versions, licences, coverage) checked in December 2026 against each project's registry entry, release notes and licence file. Nothing is copied from them.

| Kit | Licence | Used for |
|---|---|---|
| [Base UI](https://base-ui.com) (mui/base-ui) | MIT | The default React behaviour layer (stable since 1.0, December 2025). |
| [shadcn/ui](https://ui.shadcn.com) | MIT | The default styled layer for React; Base UI by default since July 2026, Radix still supported. |
| [Radix Primitives](https://www.radix-ui.com/primitives) | MIT | Kept for apps already on shadcn with Radix. |
| [neu](https://neu.beyondtheinnovation.com) (Beyond The Innovation) | MIT per its site | The soft, tactile React option, on shadcn and Radix. Facts from its docs and registry files, December 2026. |
| [React Aria Components](https://react-aria.adobe.com) (adobe/react-spectrum) | Apache-2.0 | The React choice when accessibility, internationalisation or date fields dominate. |
| [Ark UI](https://ark-ui.com) and [Zag.js](https://zagjs.com) | MIT | One behaviour across React, Vue, Svelte, Solid and plain JavaScript. |
| [Reka UI](https://reka-ui.com) and [shadcn-vue](https://www.shadcn-vue.com) | MIT | Vue. |
| [Nuxt UI](https://ui.nuxt.com) | MIT | Nuxt. |
| [Bits UI](https://bits-ui.com) and [shadcn-svelte](https://www.shadcn-svelte.com) | MIT | Svelte. |
| [Kobalte](https://kobalte.dev) | MIT | SolidJS. |
| [Angular Aria](https://angular.dev/guide/aria/overview) and the [Angular CDK](https://material.angular.dev/cdk) | MIT | Angular. |
| [Spartan](https://www.spartan.ng) | MIT | Angular with the shadcn model. |
| [Web Awesome](https://webawesome.com) (shoelace-style/webawesome) | Free core MIT; Pro tier commercial (not recommended here) | No-framework and no-build apps, beside native HTML. |
| [Mantine](https://mantine.dev) | MIT | Named as a styled React kit to keep if present. |
| [Floating UI](https://floating-ui.com) | MIT | Positioning for native popovers. |
| [web-features](https://github.com/web-platform-dx/web-features) (the data behind Baseline) | Apache-2.0 | Browser support of `<dialog>`, `popover`, invoker commands, anchor positioning and the rest. |

Avoid-list facts come from the projects' own pages: the PrimeUI licence file shipped with PrimeVue 5, PrimeReact 11 and PrimeNG 22; the Shoelace site's sunset notice; Material Web's maintenance-mode announcement (discussion 5642); Tippy.js's last release on npm.

The reference products in [ui/foundations.md](ui/foundations.md) (Linear, Attio, Stripe, Notion, Vercel, Apple) are trademarks of their owners, named only so a person can say what look they want. The token descriptions there are this kit's own starting points, not measurements of those products.

## Engineering

| Source | Licence | What it contributed |
|---|---|---|
| [garrytan/gstack](https://github.com/garrytan/gstack) | MIT (© 2026 Garry Tan) | Complete coverage with minimal code, search before building, user sovereignty, honest work, attack the premise, separate before serialising, idempotence, explain the number, speed follows reversibility; the review critical pass and "before clean" checks, the gate-integrity catalogue, the simplification tag set, plan review (scope challenge, two shapes, red flags, test value bar), ship and QA loops with self-regulation caps, careful/freeze/guard hooks, complexity audit of CI and rules, retro. |
| [mattpocock/skills](https://github.com/mattpocock/skills) | MIT (© 2026 Matt Pocock) | Grilling (decision tree, rounds, recommended answers, facts looked up), TDD (seams, vertical slices, tautology and mock-drift anti-patterns), diagnosing (feedback loop first, minimise, falsifiable hypotheses, tagged logs), two-axis code review with a smell baseline, deep modules and the deletion test, spec and ticket slicing (expand, migrate, contract), handoff, ADR format and bar, retro, short instruction files, git guardrails. |
| [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) | MIT per README (no LICENSE file) | Think before coding, simplicity first, surgical changes, goal-driven execution with step-and-verify plans. Derived from Andrej Karpathy's public observations on LLM coding, not written by him. |
| [cursor/plugins, `pstack`](https://github.com/cursor/plugins/tree/main/pstack) (Lauren Tan) | MIT (© 2026 Lauren Tan) | Subtract before adding, minimise reader load, boundary discipline, model the domain, root causes, prove it works, behaviour tests, verifiable units, encode lessons in structure, never block on the human; blast-radius (the safety fact and its proof ladder), comment removal by fresh eyes, verification-skill set-up, arena, interrogate, benchmark checklist. |
| [obra/superpowers](https://github.com/obra/superpowers) | MIT | Verification before completion (no claim without fresh evidence), root cause before fixes, strict TDD, plans written for a newcomer with a file map and a review-focus list of risky inputs. |
| [trailofbits/skills](https://github.com/trailofbits/skills) | **CC BY-SA 4.0: cited only, nothing copied** | Ideas referenced: sharp edges and insecure defaults (pit of success), differential review by blast radius, property-based and mutation testing, second opinion from another model, a findings ledger with a scope guard, supply-chain review. |
