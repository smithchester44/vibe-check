---
name: retro
description: 'Run a retrospective on a session, week or vibe-check to fix the environment the agent works in, turning repeated corrections into checks rather than more instructions. Use for "retro", "what went wrong", "why did that take so long", "how do we stop this happening again".'
---

# retro

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo. Rules live in `$KIT/docs`. Principle P23 in `$KIT/docs/eng/principles.md`.

## Steps
1. Read the actual session or git history, not a summary.
2. Look for: slow navigation (add a pointer); mistakes a check could catch (add the check; an unwired or broken existing check is the finding); reviewer misses (add a rule, mechanical ones as lint or a slop-scan or code-scan rule); bloated instruction files (move rules into checks or standards, delete no-ops); expensive tool calls; missing information access (logs, read-only service access); shortcuts taken (skipped tests, suppressions, waivers) that are now debt.
3. For each repeated correction prefer a structural fix (lint, type, test, hook, script) over more text.
4. Rank by severity and present; apply only what the human approves.

## Exit criteria
- A short ranked list, each item with the concrete change (file and rule, or script) that prevents recurrence.
