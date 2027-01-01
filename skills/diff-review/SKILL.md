---
name: diff-review
description: 'Review a diff, branch, PR or whole repo for real defects, scope drift and gate tampering, with every finding cited by file and line. Use for "review", "check my changes", "code review", "pre-landing review", "is this safe to merge", "audit this codebase", or the code inspection of a vibe-check.'
---

# diff-review

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo. Rules live in `$KIT/docs`. Read `$KIT/docs/eng/principles.md` and `$KIT/docs/eng/anti-patterns.md`.

## Scope
- **Diff:** pin the base (merge-base with the default branch), include untracked files, fail early on an empty diff.
- **Whole repo** (vibe-check): risky areas first (auth, money, data writes, external sends, input parsing), then the rest by size; run `node $KIT/tools/code-scan.js` first and confirm its hits.

## Steps
1. **Spec axis:** against the request or issue, what is missing, what was not asked for, what looks implemented but wrong. Quote the requirement.
2. **Standards axis:** the repo's documented standards plus the anti-pattern list and a smell baseline (mysterious names, duplicated logic, speculative generality, middle men, shotgun surgery, data clumps). Documented rules win over smells. Run the two axes separately, ideally in fresh-context subagents, so one does not mask the other.
3. **Critical pass:** injection (SQL, shell), unparameterised queries, check-then-act races, non-atomic status changes, find-or-create without a unique constraint, untrusted model or user output reaching code or queries, missing enum cases, side effects missing on one branch, insecure defaults, secrets in code.
4. **Gate integrity:** removed or skipped tests, suppressions, relaxed thresholds or timeouts, regenerated snapshots without their test, environment sniffing, swallowed exceptions, `--no-verify`, `continue-on-error` (`$KIT/docs/eng/guardrails.md`, Gate-integrity scan).
5. **Before saying clean:** null, empty and sentinel handling; mutated globals or environment; call order around early returns and throws; any existing guard widened or narrowed beyond the task.
6. **Findings:** each cites `file:line`, quotes the line, states the trigger and the principle or anti-pattern id. One root cause, one finding. No nits, no "looks good overall". Count an adversarial finding only if you reproduced it.
7. Fix obvious mechanical issues when fixing is in scope; batch genuine judgement calls into one question.

## Exit criteria
- A findings list (or "no issues found") where every item is evidence-backed; both axes reported.
