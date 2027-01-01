# vibe-check

Point your coding agent at a vibe-coded app and it inspects the whole thing against a set of rules: does the interface look machine-made, is it built from a standard component kit or from home-made parts, do the menus and dialogs behave properly, is the code the kind an engineer would sign off. It writes a report, fixes what fails on a branch using the skills in this kit, and then installs the rules in your repo so it stays fixed.

It works with any agent that can read files and run commands (Claude Code, Cursor, Codex and the like) and any web stack. Nothing to configure first.

## Use it

Pick one:

1. **Paste a sentence to your agent**, in your project:
   > Clone https://github.com/smithchester44/vibe-check to a temp folder, read its AGENTS.md and run it on this repo.

2. **Claude Code plugin:**
   ```
   /plugin marketplace add smithchester44/vibe-check
   /plugin install vibe-check@vibe-check
   ```
   then type `/vibe-check` (shown as `/vibe-check:vibe-check` in some versions), or just say "run vibe-check".

3. **Install into the project**, then ask:
   ```sh
   git clone https://github.com/smithchester44/vibe-check /tmp/vibe-check
   /tmp/vibe-check/install.sh project .     # or: install.sh user, for every project
   ```
   > Run vibe-check on this repo.

## First, two choices

Before it inspects anything, the agent asks you two questions in one message, with its recommendation first. You need no design or engineering background to answer; each option says what changes, how much work it is and how the app will look afterwards. Say "fix everything, don't ask" and it takes the recommended options and tells you which.

**1. How should the interface be rebuilt?**
- **Rebuild in React with shadcn/ui on Base UI (recommended).** The standard modern component kit, moved to page by page behind a preview switch while the old pages keep working. The biggest jump in quality and the most work. If your app is already React, this means adopting the kit in place, with no framework change.
- **Stay on your current stack with its own kit.** For example shadcn-vue for Vue, shadcn-svelte for Svelte, or the browser's built-in dialogs plus Web Awesome for a no-build app. A smaller step with less risk, and a few trade-offs it spells out.
- **Entirely new stack.** A fresh codebase (for example Next.js or SvelteKit with a shadcn kit), only when the current code is beyond saving. The most effort.
- **Layouts only for now.** Spacing, density and page layouts redesigned around today's components. The fastest; the home-made menus and dialogs stay for later.

**2. Which product should it look and feel like?**
- **Linear:** dense, keyboard-first, a list beside the open item, almost no boxes, quiet greys and one accent.
- **Attio:** dense tables, a slim sidebar, records that open in a side panel, calm colour.
- **Stripe dashboard:** clean and data-first, excellent tables and numbers, generous white space.
- **Notion:** calm and document-like, lots of white space, gentle type.
- **Vercel:** black and white, sharp, technical.
- **Apple (iOS):** soft, rounded and friendly, large touch targets.
- **neu:** soft and tactile, buttons that look moulded from the page and sink when pressed. React only; it brings its own component kit ([neu](https://neu.beyondtheinnovation.com)) and suits screens with few controls.
- Or any product you like.

It recommends the reference that fits what your app is (a queue of work suits Linear, tables of records suit Attio, numbers and billing suit Stripe, writing suits Notion). The look borrows the feel, never the logo or brand colours. Both answers go at the top of the report and into `DESIGN.md`. Full option text: [docs/ui/foundations.md](docs/ui/foundations.md).

## Renovation or building regulations

**Renovation** is for an app that already exists. The agent inspects everything, shows you a report, asks whether to fix all, only the serious problems, or nothing, and then works through the fixes in passes, checking the app still works after each one. One pass swaps the app's home-made dialogs, menus, tooltips, tabs, selects and toasts for the component kit you chose, one kind at a time, deleting the home-made version each time. You get before and after screenshots.

**Building regulations** is for a new or early project. The agent sets a visual direction and design tokens first, installs and themes the component kit, installs the rules and a CI check, and then builds your features under them, so the slop never gets in.

The agent picks the mode from what it finds and tells you why.

## What gets inspected

| Area | Automated | Judgement (skill) | Rules |
|---|---|---|---|
| Looks machine-made: gradients, default palette, tracked caps, emoji icons, invented stats, template layouts | `tools/slop-scan.js` | `ui-audit` | [docs/ui/tells.md](docs/ui/tells.md), [craft.md](docs/ui/craft.md) |
| Rendered problems: contrast, tap targets, overflow, focus rings, fonts not loading | `tools/render-audit.js` | `ui-audit` | [docs/ui/gates.md](docs/ui/gates.md) |
| Bad on a phone: stacked instead of reshaped, small targets, zooming fields, too many fixed bars, endless pages | `render-audit.js` at 390 and 320 (MOB-1 to MOB-7) | `phone-fit` | [docs/ui/mobile.md](docs/ui/mobile.md) |
| Built from home-made parts instead of a standard component kit (shadcn/ui on Base UI, its ports, Web Awesome, native HTML) | `slop-scan.js` (CMP-16 to CMP-22), `inspect.js` (kit survey, CMP-23) | `component-kit` | [docs/ui/kits.md](docs/ui/kits.md), [foundations.md](docs/ui/foundations.md) |
| Behaviour of menus, dialogs, tooltips, tabs, forms, toasts | `render-audit.js` (focus, targets) | `component-contract` | [docs/ui/contracts.md](docs/ui/contracts.md) |
| Code quality: swallowed errors, fake abstractions, tests that cannot fail, suppressed checks | `tools/code-scan.js`, your own lint and tests | `diff-review`, `blast-radius` | [docs/eng/principles.md](docs/eng/principles.md), [anti-patterns.md](docs/eng/anti-patterns.md) |
| Safety: destructive commands, secrets, weakened gates | `code-scan.js`, optional hook | `diff-review` | [docs/eng/guardrails.md](docs/eng/guardrails.md) |

`tools/inspect.js` runs the automated checks, lists your project's own commands for the agent to run, and writes `vibe-check/report.md` and `report.json` in your repo, each finding tied to a rule and the skill that fixes it.

## What it changes, and what it never does

It does:
- work on a new branch, `vibe-check/<date>`, with one commit per pass;
- report first and ask before fixing;
- keep your features, behaviour, wording and page structure, unless a rule needs a change (and it says which);
- with your say-so, add the component kit you chose and theme it from your tokens;
- add `AGENTS.md` (the rules for future agent work), `DESIGN.md` (your design direction and tokens), `.slopscan.json`, the scan scripts and a CI check. An existing `AGENTS.md` is merged, never overwritten.

It never:
- pushes, deploys or merges;
- deletes a feature;
- invents numbers, testimonials or data to fill a gap (it marks the gap);
- touches anything irreversible without asking.

## What's inside

| Path | What |
|---|---|
| `AGENTS.md` | The procedure the agent follows when running vibe-check |
| `skills/` | 20 skills: `vibe-check` (the whole run), interface (`ui-direction`, `ui-audit`, `deslop`, `ui-review`, `component-contract`, `component-kit`, `phone-fit`) and engineering (`grill`, `plan-change`, `tdd`, `diagnose`, `diff-review`, `blast-radius`, `cut-complexity`, `verify-app`, `ship-check`, `handoff`, `adr`, `retro`) |
| `docs/ui/` | The foundation decision, component kits per stack, the tells catalogue, craft rules, component behaviour contracts, phones, review gates, process |
| `docs/eng/` | Engineering principles, anti-patterns, guardrails |
| `tools/` | `inspect.js`, `slop-scan.js`, `code-scan.js`, `render-audit.js` |
| `templates/` | What gets installed into your repo: `AGENTS.md`, `slopscan.json`, `ci-vibe-check.yml`; and `ui/feel.css` + `ui/feel.tsx`, the depth, texture and feedback layer an app on a component kit copies in (`docs/ui/kits.md`, "Feel") |
| `hooks/` | Optional guard against destructive shell commands, with a settings example |
| `install.sh` | Copy the kit into a project or your user folder |

## Working on the kit

`node tests/run.js` runs the scanners against the fixtures in `tests/fixtures` (every rule a fixture breaks must fire, the clean fixtures must stay quiet); CI runs it on every push. A new rule needs a line in a fixture that breaks it. Raise `version` in `.claude-plugin/plugin.json` with each release: plugin installs keep the old copy until it changes. Rules live in `docs/`, tools in `tools/`, skills in `skills/`; `templates/AGENTS.md` is the working agreement for this repo too.

## Credits

vibe-check paraphrases and reorganises ideas from the projects below; it does not copy their files. Full notes on what each contributed: [docs/sources.md](docs/sources.md).

- **unslop** by **Damir Sokolovsky (@heydamir)**, https://github.com/heydamir/unslop, licensed CC BY 4.0. Portions of the direction method, the ordered fix passes, "quiet chrome, rich content", the signs list and the token starting values are adapted from it, with changes (paraphrased, merged, extended).
- [nutlope/hallmark](https://github.com/nutlope/hallmark) (MIT)
- [SalvatoreCampagnese/unslop-skill](https://github.com/SalvatoreCampagnese/unslop-skill) (MIT)
- [cursor/plugins, pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan (MIT)
- [lucasmarkes/hairline](https://github.com/lucasmarkes/hairline) (MIT)
- [21st-dev/magic-mcp](https://github.com/21st-dev/magic-mcp) (ISC)
- [meta/astryx](https://github.com/meta/astryx) (MIT)
- [anthropics/skills, frontend-design](https://github.com/anthropics/skills/tree/main/skills/frontend-design) (Apache-2.0)
- [pbakaus/impeccable](https://github.com/pbakaus/impeccable) (Apache-2.0)
- [vercel-labs/web-interface-guidelines](https://github.com/vercel-labs/web-interface-guidelines) (MIT)
- [emilkowalski/skills](https://github.com/emilkowalski/skills) (MIT)
- [funboy322/avoid-ai-design](https://github.com/funboy322/avoid-ai-design) (MIT)
- [Base UI](https://base-ui.com) (MIT), [Radix Primitives](https://www.radix-ui.com/primitives) (MIT), [React Aria](https://react-aria.adobe.com) (Apache-2.0), [Zag.js](https://zagjs.com) (MIT), [Floating UI](https://floating-ui.com) (MIT), [shadcn/ui](https://ui.shadcn.com) (MIT); the kits recommended per stack (Ark UI, Reka UI, Bits UI, Kobalte, Angular Aria, Nuxt UI, Web Awesome and others) are listed with their licences in [docs/sources.md](docs/sources.md#component-kits)
- [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/patterns/) (W3C licence), [MDN](https://developer.mozilla.org) (CC-BY-SA 2.5)
- [garrytan/gstack](https://github.com/garrytan/gstack) (MIT)
- [mattpocock/skills](https://github.com/mattpocock/skills) (MIT)
- [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) (MIT per its README)
- [obra/superpowers](https://github.com/obra/superpowers) (MIT)
- Cited only, nothing copied: Rauno Freiberg's [Web Interface Guidelines](https://interfaces.rauno.me) (no licence stated), [trailofbits/skills](https://github.com/trailofbits/skills) (CC BY-SA 4.0), *Refactoring UI* by Adam Wathan and Steve Schoger (a paid book; principles referenced in our own words), Adrian Krebs's design-slop rubric.

## Licence

MIT for this repository's own content ([LICENSE](LICENSE)). Material adapted from heydamir/unslop is used under CC BY 4.0 with the credit above.
