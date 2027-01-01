---
name: ship-check
description: 'Get a finished branch ready to land: full checks read by their summary, a plan-completion audit, diff-review and cut-complexity, fresh verification, small ordered commits, changelog, and a PR with evidence; never merges. Use for "ship", "open the PR", "land this", "get this merge-ready".'
---

# ship-check

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo. Rules live in `$KIT/docs`. Principles P15 and P16 in `$KIT/docs/eng/principles.md`; `$KIT/docs/eng/guardrails.md`.

## Steps
1. Refuse to ship from the default branch. Sync with the base and resolve conflicts.
2. Run the full check command. Pass each test lane on its summary line, not its exit code: zero tests run is a failure.
3. Audit the diff against the plan: each acceptance item done, changed or partial. An acceptance line edited to match the work is flagged, not counted as done.
4. Run `diff-review` and `cut-complexity` on the final diff; rerun the checks if anything changed.
5. Re-verify after the last content change: no completion claim without fresh evidence from this tree.
6. Small, ordered commits (failing test before fix). Update the changelog and any docs the change made stale; bump the version with the project's own tool if it has one.
7. Only when the user asked to publish: push without `--no-verify` and without force, and open the PR with a short briefing: what changed, why, how it was verified (commands and output), what is not covered, and any gate edits with their reason. During a vibe-check, stop before pushing.
8. Stop at merge-ready. Merging is a separate decision.

## Exit criteria
- Checks green on the head being shipped, with summaries quoted; PR body (or the vibe-check report) carries the evidence; nothing merged.
