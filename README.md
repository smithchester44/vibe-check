# vibe-check

Point your coding agent at a vibe-coded app and it inspects the whole thing against a set of rules: does the interface look machine-made, do the menus and dialogs behave properly, is the code the kind an engineer would sign off. It writes a report, fixes what fails on a branch using the skills in this kit, and then installs the rules in your repo so it stays fixed.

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

## Renovation or building regulations

**Renovation** is for an app that already exists. The agent inspects everything, shows you a report, asks whether to fix all, only the serious problems, or nothing, and then works through the fixes in passes, checking the app still works after each one. You get before and after screenshots.

**Building regulations** is for a new or early project. The agent sets a visual direction and design tokens first, installs the rules and a CI check, and then builds your features under them, so the slop never gets in.

The agent picks the mode from what it finds and tells you why.

## What gets inspected

| Area | Automated | Judgement (skill) | Rules |
|---|---|---|---|
| Looks machine-made: gradients, default palette, tracked caps, emoji icons, invented stats, template layouts | `tools/slop-scan.js` | `ui-audit` | [docs/ui/tells.md](docs/ui/tells.md), [craft.md](docs/ui/craft.md) |
| Rendered problems: contrast, tap targets, overflow, focus rings, fonts not loading | `tools/render-audit.js` | `ui-audit` | [docs/ui/gates.md](docs/ui/gates.md) |
| Behaviour of menus, dialogs, tooltips, tabs, forms, toasts | `render-audit.js` (focus, targets) | `component-contract` | [docs/ui/contracts.md](docs/ui/contracts.md) |
| Code quality: swallowed errors, fake abstractions, tests that cannot fail, suppressed checks | `tools/code-scan.js`, your own lint and tests | `diff-review`, `blast-radius` | [docs/eng/principles.md](docs/eng/principles.md), [anti-patterns.md](docs/eng/anti-patterns.md) |
| Safety: destructive commands, secrets, weakened gates | `code-scan.js`, optional hook | `diff-review` | [docs/eng/guardrails.md](docs/eng/guardrails.md) |

`tools/inspect.js` runs the automated checks plus your project's own commands and writes `vibe-check/report.md` and `report.json` in your repo, each finding tied to a rule and the skill that fixes it.

## What it changes, and what it never does

It does:
- work on a new branch, `vibe-check/<date>`, with one commit per pass;
- report first and ask before fixing;
- keep your features, behaviour, wording and page structure, unless a rule needs a change (and it says which);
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
| `skills/` | 18 skills: `vibe-check` (the whole run), interface (`ui-direction`, `ui-audit`, `deslop`, `ui-review`, `component-contract`) and engineering (`grill`, `plan-change`, `tdd`, `diagnose`, `diff-review`, `blast-radius`, `cut-complexity`, `verify-app`, `ship-check`, `handoff`, `adr`, `retro`) |
| `docs/ui/` | The tells catalogue, craft rules, component behaviour contracts, review gates, process |
| `docs/eng/` | Engineering principles, anti-patterns, guardrails |
| `tools/` | `inspect.js`, `slop-scan.js`, `code-scan.js`, `render-audit.js` |
| `templates/` | What gets installed into your repo: `AGENTS.md`, `slopscan.json`, `ci-vibe-check.yml` |
| `hooks/` | Optional guard against destructive shell commands, with a settings example |
| `install.sh` | Copy the kit into a project or your user folder |

## Working on the kit

`node tests/run.js` runs the scanners against the fixtures in `tests/fixtures` (every rule a fixture breaks must fire, the clean fixtures must stay quiet); CI runs it on every push. A new rule needs a line in a fixture that breaks it. Rules live in `docs/`, tools in `tools/`, skills in `skills/`; `templates/AGENTS.md` is the working agreement for this repo too.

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
- [Base UI](https://base-ui.com) (MIT), [Radix Primitives](https://www.radix-ui.com/primitives) (MIT), [React Aria](https://react-aria.adobe.com) (Apache-2.0), [Zag.js](https://zagjs.com) (MIT), [Floating UI](https://floating-ui.com) (MIT), [shadcn/ui](https://ui.shadcn.com) (MIT)
- [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/patterns/) (W3C licence), [MDN](https://developer.mozilla.org) (CC-BY-SA 2.5)
- [garrytan/gstack](https://github.com/garrytan/gstack) (MIT)
- [mattpocock/skills](https://github.com/mattpocock/skills) (MIT)
- [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) (MIT per its README)
- [obra/superpowers](https://github.com/obra/superpowers) (MIT)
- Cited only, nothing copied: Rauno Freiberg's [Web Interface Guidelines](https://interfaces.rauno.me) (no licence stated), [trailofbits/skills](https://github.com/trailofbits/skills) (CC BY-SA 4.0), *Refactoring UI* by Adam Wathan and Steve Schoger (a paid book; principles referenced in our own words), Adrian Krebs's design-slop rubric.

## Licence

MIT for this repository's own content ([LICENSE](LICENSE)). Material adapted from heydamir/unslop is used under CC BY 4.0 with the credit above.
