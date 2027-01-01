---
name: vibe-check
description: 'Inspect a vibe-coded repo against the vibe-check rules (interface tells, behaviour contracts, engineering principles), report findings with evidence, fix them in passes on a branch with the kit''s skills, then install the rules and CI gate so it stays fixed. Use for "vibe-check this", "run vibe-check", "rescue this vibe coded app", "inspect this repo", "renovate this app", "building regulations for this project", "make this look less AI", "make this look less generated".'
---

# vibe-check

Renovation for an existing app; building regulations for a new one. The full procedure, with every rule, is in `$KIT/AGENTS.md`: read it first and follow it. This is the short form.

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo (`docs/...` when working inside vibe-check itself). Rules live in `$KIT/docs`, tools in `$KIT/tools`.

## Ground rules
- Branch `vibe-check/<YYYY-MM-DD>` in the target; commit there. Never push, deploy or merge.
- Report first; fix only once the user says so.
- Keep behaviour, features, copy meaning and structure unless a rule requires otherwise; never delete a feature; never invent data.
- Every finding: severity, rule id, evidence (`file:line` or screenshot), fix skill.

## Steps
0. **Prepare.** Target = current repo unless named. Confirm it is a git repo, note uncommitted work, create the branch.
1. **Survey.** Stack, package manager, run and check commands, CI, UI or not, tests or not. Write nothing.
2. **Mode.** RENOVATION (real app exists) or REGULATIONS (new or early). Say which and why.
3. **Foundation decision.** Before inspecting, ask two questions in one message (full option text: `$KIT/docs/ui/foundations.md`; stack and recommendation from `node $KIT/tools/inspect.js <target> --survey`, which writes nothing): **How should the interface be rebuilt?** (A. Rebuild in React with shadcn/ui on Base UI, or adopt it in place for a React app; B. stay on the current stack with its own kit; C. entirely new stack; D. layouts only for now) and **Which product should it look and feel like?** (four of Linear, Attio, Stripe dashboard, Notion, Vercel, Apple, or neu for a soft, tactile React app, the best fit first, or their own). Recommended option first, labelled "(Recommended)", one or two plain sentences each; the multiple-choice tool if there is one. No UI: skip. "Fix everything, don't ask": take the recommended options and say so. Record the answers at the top of `vibe-check/report.md` and later in `DESIGN.md`.
4. **Inspect.** Start the app if you can, then `node $KIT/tools/inspect.js <target> [--url <app url>]` (writes `vibe-check/report.md` and `report.json`). Then the judgement checks: `ui-audit` (screenshots, `$KIT/tools/render-audit.js`), `diff-review` and `blast-radius` over the whole repo, `component-contract` (audit mode) on each interactive primitive.
5. **Report and ask.** Append judgement findings (P0/P1/P2) to the report; show counts, the five worst and the pass plan; ask: fix all, P0 only, or report only?
6. **Fix in passes** (renovation), one commit each, project checks after each: safety and correctness (`diagnose`, `tdd`, `deslop` pass 0), direction (`ui-direction`, aiming at the reference product), kit (`component-kit`: the hand-rolled primitives replaced by the chosen kit, one type at a time; skipped for "layouts only"), interface (`deslop` passes in order), behaviour (`component-contract`), code quality (`cut-complexity`).
7. **Re-inspect.** Run `inspect.js` again; before and after counts and screenshots; fresh-context `ui-review` per restyled screen.
8. **Install the regulations.** Merge `$KIT/templates/AGENTS.md` (never overwrite), `CLAUDE.md` with `@AGENTS.md`, copy `$KIT/docs` to `.vibe-check/docs`, vendor `slop-scan.js` and `code-scan.js` to `scripts/` with the `.cjs` extension, add `.slopscan.json` from `$KIT/templates/slopscan.json` (narrow `allow` entries with reasons under `why`; a `--write-baseline` file for findings the user chose to keep), add both scans with `--strict` to the check command and `$KIT/templates/ci-vibe-check.yml` to `.github/workflows/`.
9. **Close.** Finish the report (foundation decision, found, fixed with commits, waived with reasons, left, how to keep it); tell the user the branch and that nothing was pushed.

REGULATIONS mode: steps 0 to 5, then `ui-direction`, `component-kit` (install and theme the chosen kit) and step 8 before any feature, then build under the installed rules (`plan-change`, `tdd`, `ui-review` per screen).

## Exit criteria
- `vibe-check/report.md` in the target holds mode, the foundation decision, findings with evidence, fixes by commit, waivers with reasons, and what is left.
- The project's own checks pass on the branch (or each failure is listed as pre-existing with evidence).
- The rules, scans and CI gate are installed; nothing was pushed.
