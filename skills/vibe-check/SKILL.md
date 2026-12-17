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
3. **Inspect.** Start the app if you can, then `node $KIT/tools/inspect.js <target> [--url <app url>]` (writes `vibe-check/report.md` and `report.json`). Then the judgement checks: `ui-audit` (screenshots, `$KIT/tools/render-audit.js`), `diff-review` and `blast-radius` over the whole repo, `component-contract` (audit mode) on each interactive primitive.
4. **Report and ask.** Append judgement findings (P0/P1/P2) to the report; show counts, the five worst and the pass plan; ask: fix all, P0 only, or report only?
5. **Fix in passes** (renovation), one commit each, project checks after each: safety and correctness (`diagnose`, `tdd`, `deslop` pass 0), direction (`ui-direction`), interface (`deslop` passes in order), behaviour (`component-contract`), code quality (`cut-complexity`).
6. **Re-inspect.** Run `inspect.js` again; before and after counts and screenshots; fresh-context `ui-review` per restyled screen.
7. **Install the regulations.** Merge `$KIT/templates/AGENTS.md` (never overwrite), `CLAUDE.md` with `@AGENTS.md`, copy `$KIT/docs` to `.vibe-check/docs`, vendor `slop-scan.js` and `code-scan.js` to `scripts/`, add `.slopscan.json` from `$KIT/templates/slopscan.json` (narrow `allow` entries with reasons under `why`; a `--write-baseline` file for findings the user chose to keep), add both scans with `--strict` to the check command and `$KIT/templates/ci-vibe-check.yml` to `.github/workflows/`.
8. **Close.** Finish the report (found, fixed with commits, waived with reasons, left, how to keep it); tell the user the branch and that nothing was pushed.

REGULATIONS mode: steps 0 to 4, then `ui-direction` and step 7 before any feature, then build under the installed rules (`plan-change`, `tdd`, `ui-review` per screen).

## Exit criteria
- `vibe-check/report.md` in the target holds mode, findings with evidence, fixes by commit, waivers with reasons, and what is left.
- The project's own checks pass on the branch (or each failure is listed as pre-existing with evidence).
- The rules, scans and CI gate are installed; nothing was pushed.
