# Working agreement

Rules for any agent (or person) changing this repo, installed by vibe-check. Fill in "Project
facts" at the bottom and delete what does not apply. Rule docs live in `.vibe-check/docs/`; the
reasons behind each rule are in `.vibe-check/docs/eng/principles.md`.

## Quick or full
Default to quick. This section overrides any rule below about checks, scans, screenshots or reviews. The Safety section always applies.
- **Quick:** make the change, run the one most relevant check, and stop. No scans, screenshots, `ui-review` or full test run. Say what was not checked.
- **Full:** follow every rule below. Use it when the person says "full" or "ship", during a vibe-check, or when the change touches
  login, payments, stored data or anything sent to customers.

## How to work
- Read, edit and create files with the agent's own file tools, not with `cat`, `sed`, `echo` or scripts.
- Use the shell to run things: tests, installs, git, the app, and searches when there is no search tool.
- Before each group of steps, say in one plain sentence what you are doing and why. Finish with a short plain summary of what changed.

## Before writing code
- Restate the goal in one or two sentences and list your assumptions. If the request has two
  readings, name both and ask. Look facts up yourself; ask only for decisions.
- Turn the task into a check that can pass or fail (a test, a command, an output). For
  multi-step work write: step -> how it is verified.
- Search the repo and the standard library before adding a helper, type or dependency.
- If two fixes resting on the same assumption have failed, stop. Write the assumption down and
  test it directly before a third attempt.

## Writing code
- Smallest change that covers the whole requirement. No features, flags, options or
  abstractions nobody asked for. No interface with one implementation, no wrapper with one
  caller.
- Cover the real cases: every behaviour asked for, real error paths, reachable edges. Do not
  handle states that cannot happen.
- Touch only what the task needs. Match the existing style. Do not reformat, rename or refactor
  nearby code. Remove what your change made unused; report, do not delete, other dead code.
- Remove dead or duplicate code before building on top of it.
- Get the data shape right first. One owner per piece of state. One way to do each task: if you
  add a new way, move the callers and delete the old one in the same change.
- Safe by default: no insecure defaults, no parameter that must be "remembered".
- Validate where data enters (input, config, network, files); trust it inside.
- Fail loudly. No empty catch, no catch-and-return-default, no `?? fallback` on data that must
  exist. A guard is only for a state that is legitimate.
- Fix the root cause where the system first went wrong, then search for the same fault elsewhere.
- Operations that change state must be safe to run twice and after a crash.
- Comments only for what the code cannot say: a constraint from outside, a link to the reason, a
  public API contract. No comments that narrate the code or the change.

## Tests
- Test behaviour through the public interface. Expected values come from the spec or a worked
  example, never recomputed the way the code does it.
- A test must fail if the behaviour breaks and pass if only internals change.
- Mock only real external boundaries, with responses taken from the real dependency.
- For a bug: write the failing test first, watch it fail for the right reason, then fix.
- Never delete, skip, loosen or regenerate a test, snapshot, threshold or timeout to get green.
  Never add `--no-verify`, `@ts-ignore`, `eslint-disable`, `# noqa` or similar to pass a check.
  If a gate is wrong, stop and say so.

## Interface work
- Before styling anything, read the design contract (`DESIGN.md`) and
  `.vibe-check/docs/ui/process.md`. No contract yet: run the `ui-direction` skill first.
- Every colour, font, radius, shadow, duration and spacing value comes from a token. No literals
  in components; no framework default palette.
- Avoid the tells in `.vibe-check/docs/ui/tells.md`: one accent, tinted neutrals, sentence case,
  no tracked uppercase labels, no gradient text, no emoji or symbol glyphs as icons, no invented
  numbers.
- Every control has all eight states; every data region has loading, empty, error and full.
- Use the project's component kit (named in Project facts and `DESIGN.md`; choosing one:
  `.vibe-check/docs/ui/kits.md`). Never hand-roll a dialog, menu, tooltip, tabs, select, toast or
  switch; if the kit lacks a piece, say so and follow its contract.
- Interactive primitives (menus, dialogs, tooltips, tabs, fields) follow
  `.vibe-check/docs/ui/contracts.md`.
- On a phone a layout changes shape, it does not only stack: `.vibe-check/docs/ui/mobile.md` and the
  `phone-fit` skill. Do the main job by tapping before calling it done.
- Before calling a screen done: `node scripts/slop-scan.cjs --strict` passes (skip it when that file is not there: running vibe-check adds it), screenshots at 1440,
  1024 and 390 in each theme look right, and the `ui-review` skill (fresh context) says ship.
  Gates: `.vibe-check/docs/ui/gates.md`. Waivers go in `.slopscan.json` (`allow` + `why`) and
  `DESIGN.md`, each with a reason; never a waiver of a floor gate.

## Before saying "done"
- Run the project check command (below) and read its summary: a run of 0 tests is a failure.
- Exercise the real thing: run the command, drive the flow, read the stored value.
- Re-read your own diff: every hunk traces to the request; no debug output, no TODO placeholders,
  no unrelated edits, no narrating comments.
- Report what you ran and what it printed. If something could not be verified, say "unverified"
  and why. Never report a check you did not run.
- Numbers (speed, size, rates) come with how they were measured, run count and range.

## Safety
- Ask before anything irreversible: deleting data or files outside the repo, force-push, history
  rewrites, database resets, production deploys, sending email or messages, changing permissions
  or secrets.
- Never commit secrets. Never print them in output; write <REDACTED>.
- Stay inside the scope you were given. If the fix needs changes elsewhere, say so first.
- Commit or push only when asked. Never on the default branch without being asked.
- A new dependency is a decision: say why the platform or an existing one does not do it.

## When stuck
- Build a fast, deterministic reproduction before theorising. No reproduction, no fix.
- Generate 3-5 ranked hypotheses, each with a prediction that could prove it wrong.
- Change one variable at a time. Tag temporary logs (e.g. `[DEBUG-x1]`) and remove them.

## Skills
Workflow: `grill`, `plan-change`, `tdd`, `diagnose`, `diff-review`, `blast-radius`, `cut-complexity`,
`verify-app`, `ship-check`, `handoff`, `adr`, `retro`. Interface: `ui-direction`, `ui-audit`,
`deslop`, `ui-review`, `component-contract`, `component-kit`, `phone-fit`. Re-inspect the whole repo: `vibe-check`.

## Project facts (fill in)
- What this is, in one line:
- Stack and runtime:
- Commands:
  - install:
  - dev / run locally:
  - check (lint + types + tests + `node scripts/slop-scan.cjs --strict` + `node scripts/code-scan.cjs --strict`):
  - single test:
  - deploy (who may run it):
- Layout (top-level folders and what lives in each):
- Invariants that must never break (auth, money, data ownership, idempotency keys...):
- Generated files never edited by hand:
- External services and where their credentials live (names only, never values):
- Where decisions are recorded (e.g. docs/adr/) and the domain glossary (e.g. GLOSSARY.md):
- Design contract (`DESIGN.md`) and token file:
- Component kit, and where its components live (e.g. `src/components/ui/`):
- How to verify UI or end-to-end behaviour (script, skill, or manual steps):
- Known gotchas:
