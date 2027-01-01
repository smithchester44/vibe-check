# vibe-check: instructions for the agent

**Only when asked to run vibe-check.** Opened this repo to change the kit itself? Do not start the
procedure below: follow `templates/AGENTS.md`, and check your work with `node tests/run.js`.

Running vibe-check on a target repo is an inspection of a vibe-coded app against this kit's rules,
followed by fixes using this kit's skills, then installing the rules so the app stays fixed.
For a finished app it is a renovation; for a new one it is building regulations.

## Ground rules
- Work on a branch in the target. Commit there; **never push, never deploy, never merge.**
- Report first. Fix only after the user says so (or already said to fix).
- Keep behaviour, features, copy meaning and information architecture, unless a rule requires a
  change; then say which rule. Never delete a feature. Never invent data, metrics or testimonials.
- Every finding cites evidence (`file:line` or a screenshot), a rule id and the skill that fixes it.
- Ask before anything irreversible (rule list: `templates/AGENTS.md`, Safety).
- Some fixes are the owner's, never yours, even when told "fix everything, don't ask": rotating a
  leaked key or password, rewriting git history, DNS, billing, anything in another account. Do the
  safe half (remove the secret from the code, read it from the environment) and put the rest at the
  top of the report under **For you**, with the exact steps.

## Locate things
- **KIT** is the folder holding this file: a clone (often in a temp dir), `${CLAUDE_PLUGIN_ROOT}`
  when installed as a Claude Code plugin, `.vibe-check/` in a project install, or `~/.vibe-check/`
  in a user install. Rules are in `$KIT/docs`, tools in `$KIT/tools`, templates in `$KIT/templates`.
- **TARGET** is the repo to inspect: the current working repo unless the user names another.
  Never inspect the kit itself.

## Procedure

**0. Prepare.** Confirm TARGET is a git repo (`git -C TARGET rev-parse`); if not, ask whether to
`git init`. Note uncommitted changes and ask before touching them. Create and switch to branch
`vibe-check/<YYYY-MM-DD>`.

**1. Survey.** Stack, package manager, how to install and run it, its own check, lint, type and
test commands, CI, whether it has a UI (and how many screens), whether it has tests. Read the
README, manifest files, existing AGENTS.md / CLAUDE.md / DESIGN.md / token files. Write nothing yet.

**2. Choose the mode** and say which and why, in one sentence:
- **RENOVATION:** an existing app with real UI or code. Inspect, report, fix in passes, install
  the rules.
- **REGULATIONS:** new, empty or early project. Set the direction and install the rules before
  features are built; then build under them.

**3. Foundation decision.** Before inspecting, ask the person two questions in one message
(the full option text and the rules for tailoring it are in `$KIT/docs/ui/foundations.md`):
**How should the interface be rebuilt?** and **Which product should it look and feel like?**
- Run `node $KIT/tools/inspect.js TARGET --survey` (writes nothing) for the detected stack, the kits
  already present and the recommendation.
- Question 1 options, recommended first and labelled "(Recommended)": A. Rebuild in React with
  shadcn/ui on Base UI ("adopt in place" when the app is already React); B. Stay on the current stack
  with its own kit (name it from `$KIT/docs/ui/kits.md`); C. Entirely new stack; D. Layouts only for
  now. An app already on shadcn with Radix is recommended B (stay on Radix).
- Question 2 options: four reference products (Linear, Attio, Stripe dashboard, Notion, Vercel,
  Apple; or neu, a soft, tactile look with its own React kit), the one that fits what the app is first,
  plus the person's own.
- One or two plain sentences per option: what changes, effort and risk, how it will look and feel.
  Use the agent's multiple-choice question tool if it has one, else a numbered list.
- No interface: skip both and say so. Told "fix everything, don't ask": take the recommended
  options and say which, in one line each.
- Record the answers at the top of `TARGET/vibe-check/report.md` (section "Foundation decision";
  `inspect.js` keeps it on every re-run) and, when `DESIGN.md` is written, in its Foundation and
  Reference lines. Later steps read the decision; nothing decides it again.

**4. Inspect.**
- Automated: start the app if you can, then `node $KIT/tools/inspect.js TARGET [--url <app url>]`
  (repeat `--url` per screen). It runs `slop-scan.js` (interface tells), `code-scan.js` (code
  anti-patterns) and, with a URL, `render-audit.js`; reports the project's own detected checks;
  and writes `TARGET/vibe-check/report.md` and `report.json`, each finding mapped to a rule id and
  a fix skill.
- Judgement, which tools cannot do:
  - UI: the `ui-audit` skill. Run the app if you can; screenshot each screen at 1440, 1024 and 390
    in each theme (`node $KIT/tools/render-audit.js <url> --widths 1440,1024,390 [--theme dark]`,
    or paste the snippet from `--snippet` into the console). It needs Playwright, found in the target, the kit, the
    global install or `NODE_PATH`; if there is none, `npm i -D playwright && npx playwright install chromium` in
    the target (a dev dependency, on the vibe-check branch). Judge against
    `$KIT/docs/ui/tells.md` and `gates.md`. If the app cannot be run, say so and audit the source.
  - Code: the `diff-review` and `blast-radius` skills against `$KIT/docs/eng/principles.md` and
    `anti-patterns.md`, over the whole repo (not a diff); risky areas first (auth, money, data
    writes, external sends).
  - Behaviour: the `component-contract` skill in audit mode on each interactive primitive found
    (menus, dialogs, tooltips, tabs, selects, fields, toasts) against `$KIT/docs/ui/contracts.md`;
    note which are hand-rolled where a kit would do (CMP-16 to CMP-23, fix skill `component-kit`).
- A clean area is a valid result. Do not manufacture findings; judge clusters, not single hits.

**5. Report and ask.** Append the judgement findings to `TARGET/vibe-check/report.md`, each as:
`P0|P1|P2  rule-id  evidence  what is wrong  fix skill`. P0 = broken, dishonest, inaccessible or
unsafe; P1 = reads as generated or will cause bugs; P2 = polish. Then show the user a summary
(counts by area and severity, the five worst findings, the fix plan by pass) and ask one question:
**fix all, P0 only, or report only?** Skip the question only if the user already said to fix.

**6. Fix in passes** (RENOVATION), smallest risk first, one commit per pass, the project's own
checks run after each pass (a pass that breaks them is fixed or reverted before the next):
1. Safety and correctness: P0 code findings (swallowed errors, fake success, secrets, insecure
   defaults) via `diagnose` and `tdd`; broken layouts and missing states via `deslop` pass 0.
2. Direction: `ui-direction` writes `DESIGN.md` and the tokens before any restyle, aiming at the
   reference product from the foundation decision.
3. Kit: `component-kit` replaces hand-rolled primitives with the stack's kit, as the foundation
   decision chose (themed from the tokens first, then one primitive type per change, the hand-rolled
   version deleted each time). Skipped for "layouts only" (the findings are recorded as deferred);
   for a rebuild in React it runs the page-by-page plan instead.
4. Interface: `deslop` passes in its fixed order (spacing, colour, icons, copy, type, layout,
   details, visuals, motion), screenshots after each.
5. Behaviour: `component-contract` fixes per primitive (and is the acceptance check for each kit swap).
6. Code quality: `cut-complexity` on what the findings named; `tdd` for any behaviour you touch that
   has no test.
Commit messages: `vibe-check: <pass> (<n> findings)`. One commit per pass of this list; on a small app the
deslop sub-passes go in the Interface commit, on a large one they may be one commit each. A gate in
`docs/ui/gates.md` outranks a skill's default (for example deslop's "keep the sections") when they disagree;
say which gate.

**7. Re-inspect.** Run `inspect.js` again with the same `--out` (it keeps your Judgement findings section and
adds a before and after table from the first inspection) and the judgement checks on what changed. Show before and
after counts and before/after screenshots. Get a fresh-context `ui-review` for each restyled screen.

**8. Install the regulations** so it stays fixed:
- `$KIT/templates/AGENTS.md` to `TARGET/AGENTS.md`. If one exists, merge: add missing sections,
  keep theirs, never overwrite. Add `CLAUDE.md` containing `@AGENTS.md` if absent. Fill in
  Project facts from the survey.
- Copy `$KIT/docs` to `TARGET/.vibe-check/docs` (the rules the agreement points at).
- Vendor `$KIT/tools/slop-scan.js` and `code-scan.js` to `TARGET/scripts/slop-scan.cjs` and `code-scan.cjs`.
- `$KIT/templates/slopscan.json` to `TARGET/.slopscan.json` (and the same shape as
  `.codescan.json` if needed): accepted brand choices and remaining waivers as narrow `allow`
  entries, each with its reason under `why`. If findings remain that the user chose not to fix,
  record them with `--write-baseline vibe-check/slop-baseline.json` (and
  `vibe-check/code-baseline.json`) so only new ones fail.
- The `.cjs` extension matters (they are CommonJS; a project with `"type": "module"` would load `.js` as ESM and fail).
- Add `node scripts/slop-scan.cjs --strict` and `node scripts/code-scan.cjs --strict` (with
  `--baseline` when one exists) to the project's check command, and
  `$KIT/templates/ci-vibe-check.yml` to `.github/workflows/vibe-check.yml` if it uses GitHub.
- Optional, ask first: the destructive-command guard (`$KIT/hooks/`, see `docs/eng/guardrails.md`).

**9. Close.** Finish `TARGET/vibe-check/report.md`: mode, the foundation decision, what was found, what was fixed (by
pass, with commits), what was waived and why, what is left, how to keep it (the check command,
CI, AGENTS.md, DESIGN.md). Tell the user the branch name and that nothing was pushed.

## REGULATIONS mode
Run 0 to 5 (most findings will be in scaffolding; the foundation decision matters most here), then
instead of 6 and 7:
- `ui-direction` first: product, character, world, tokens, `DESIGN.md`, before any screen exists.
- `component-kit` right after it: install the kit the foundation decision chose and theme it from the
  tokens, before any screen is built. Screens are then built from the kit's components only.
- Step 8 in full, so the rules and gates are in place before features are built.
- Build the requested features under `templates/AGENTS.md`, using `plan-change`, `tdd`, and for each
  screen `ui-review` before calling it done.

## Rule and skill index
| Area | Rules | Automated | Judgement skills | Fix skills |
|---|---|---|---|---|
| Interface look | `docs/ui/tells.md`, `craft.md` | `slop-scan.js`, `render-audit.js` | `ui-audit`, `ui-review` | `ui-direction`, `deslop` |
| Interface foundation | `docs/ui/foundations.md` | `inspect.js --survey` | the two questions (step 3) | |
| Interface parts | `docs/ui/kits.md` | `slop-scan.js` (CMP-16 to CMP-22), `inspect.js` (CMP-23) | `component-contract` | `component-kit` |
| Interface feel | `docs/ui/craft.md` (Depth and texture, Motion, Interaction laws) | `slop-scan.js` (MOT-13, MOT-14, MOT-17, STA-10), `render-audit.js` (COL-15) | `ui-review` | `deslop` with `templates/ui/feel.*` |
| Interface on a phone | `docs/ui/mobile.md` | `render-audit.js --widths 390,320` (MOB-1 to MOB-7) | `ui-audit`, `ui-review` | `phone-fit` |
| Interface behaviour | `docs/ui/contracts.md` | `render-audit.js` (focus, targets) | `component-contract` | `component-contract` |
| Ship readiness | `docs/ui/gates.md` | `inspect.js` | `ui-review` | as the gate names |
| Code | `docs/eng/principles.md`, `anti-patterns.md` | `code-scan.js`, project checks | `diff-review`, `blast-radius` | `cut-complexity`, `tdd`, `diagnose` |
| Safety | `docs/eng/guardrails.md` | `code-scan.js`, hook | `diff-review` | `ship-check` checklist |
| Process | `docs/ui/process.md` | | `grill`, `plan-change` | `handoff`, `adr`, `retro` |
