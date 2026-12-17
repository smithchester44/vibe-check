# vibe-check: instructions for the agent

You are running vibe-check on a target repo: an inspection of a vibe-coded app against this kit's
rules, followed by fixes using this kit's skills, then installing the rules so the app stays fixed.
For a finished app it is a renovation; for a new one it is building regulations.

(Editing vibe-check itself rather than running it? Follow `templates/AGENTS.md` instead.)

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

**3. Inspect.**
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
    (menus, dialogs, tooltips, tabs, selects, fields, toasts) against `$KIT/docs/ui/contracts.md`.
- A clean area is a valid result. Do not manufacture findings; judge clusters, not single hits.

**4. Report and ask.** Append the judgement findings to `TARGET/vibe-check/report.md`, each as:
`P0|P1|P2  rule-id  evidence  what is wrong  fix skill`. P0 = broken, dishonest, inaccessible or
unsafe; P1 = reads as generated or will cause bugs; P2 = polish. Then show the user a summary
(counts by area and severity, the five worst findings, the fix plan by pass) and ask one question:
**fix all, P0 only, or report only?** Skip the question only if the user already said to fix.

**5. Fix in passes** (RENOVATION), smallest risk first, one commit per pass, the project's own
checks run after each pass (a pass that breaks them is fixed or reverted before the next):
1. Safety and correctness: P0 code findings (swallowed errors, fake success, secrets, insecure
   defaults) via `diagnose` and `tdd`; broken layouts and missing states via `deslop` pass 0.
2. Direction: `ui-direction` writes `DESIGN.md` and the tokens before any restyle.
3. Interface: `deslop` passes in its fixed order (spacing, colour, icons, copy, type, layout,
   details, visuals, motion), screenshots after each.
4. Behaviour: `component-contract` fixes per primitive.
5. Code quality: `cut-complexity` on what the findings named; `tdd` for any behaviour you touch that
   has no test.
Commit messages: `vibe-check: <pass> (<n> findings)`. One commit per pass of this list; on a small app the
deslop sub-passes go in the Interface commit, on a large one they may be one commit each. A gate in
`docs/ui/gates.md` outranks a skill's default (for example deslop's "keep the sections") when they disagree;
say which gate.

**6. Re-inspect.** Run `inspect.js` again with the same `--out` (it keeps your Judgement findings section and
adds a before and after table from the first inspection) and the judgement checks on what changed. Show before and
after counts and before/after screenshots. Get a fresh-context `ui-review` for each restyled screen.

**7. Install the regulations** so it stays fixed:
- `$KIT/templates/AGENTS.md` to `TARGET/AGENTS.md`. If one exists, merge: add missing sections,
  keep theirs, never overwrite. Add `CLAUDE.md` containing `@AGENTS.md` if absent. Fill in
  Project facts from the survey.
- Copy `$KIT/docs` to `TARGET/.vibe-check/docs` (the rules the agreement points at).
- Vendor `$KIT/tools/slop-scan.js` and `code-scan.js` to `TARGET/scripts/`.
- `$KIT/templates/slopscan.json` to `TARGET/.slopscan.json` (and the same shape as
  `.codescan.json` if needed): accepted brand choices and remaining waivers as narrow `allow`
  entries, each with its reason under `why`. If findings remain that the user chose not to fix,
  record them with `--write-baseline vibe-check/slop-baseline.json` (and
  `vibe-check/code-baseline.json`) so only new ones fail.
- Add `node scripts/slop-scan.js --strict` and `node scripts/code-scan.js --strict` (with
  `--baseline` when one exists) to the project's check command, and
  `$KIT/templates/ci-vibe-check.yml` to `.github/workflows/vibe-check.yml` if it uses GitHub.
- Optional, ask first: the destructive-command guard (`$KIT/hooks/`, see `docs/eng/guardrails.md`).

**8. Close.** Finish `TARGET/vibe-check/report.md`: mode, what was found, what was fixed (by
pass, with commits), what was waived and why, what is left, how to keep it (the check command,
CI, AGENTS.md, DESIGN.md). Tell the user the branch name and that nothing was pushed.

## REGULATIONS mode
Run 0 to 4 (most findings will be in scaffolding), then instead of 5 and 6:
- `ui-direction` first: product, character, world, tokens, `DESIGN.md`, before any screen exists.
- Step 7 in full, so the rules and gates are in place before features are built.
- Build the requested features under `templates/AGENTS.md`, using `plan-change`, `tdd`, and for each
  screen `ui-review` before calling it done.

## Rule and skill index
| Area | Rules | Automated | Judgement skills | Fix skills |
|---|---|---|---|---|
| Interface look | `docs/ui/tells.md`, `craft.md` | `slop-scan.js`, `render-audit.js` | `ui-audit`, `ui-review` | `ui-direction`, `deslop` |
| Interface behaviour | `docs/ui/contracts.md` | `render-audit.js` (focus, targets) | `component-contract` | `component-contract` |
| Ship readiness | `docs/ui/gates.md` | `inspect.js` | `ui-review` | as the gate names |
| Code | `docs/eng/principles.md`, `anti-patterns.md` | `code-scan.js`, project checks | `diff-review`, `blast-radius` | `cut-complexity`, `tdd`, `diagnose` |
| Safety | `docs/eng/guardrails.md` | `code-scan.js`, hook | `diff-review` | `ship-check` checklist |
| Process | `docs/ui/process.md` | | `grill`, `plan-change` | `handoff`, `adr`, `retro` |
