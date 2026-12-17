---
name: grill
description: 'Interrogate a plan, feature request or design in rounds until the human and the agent share one understanding, looking facts up rather than asking for them. Use for "grill me", "stress-test this", "what am I missing", "poke holes in this", or any request with more than one reasonable reading.'
---

# grill

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo. Rules live in `$KIT/docs`. Principles P1 and P22 in `$KIT/docs/eng/principles.md`.

## Steps
1. Restate the goal in your own words and list the assumptions you would otherwise make silently.
2. Map the open decisions as a tree: each decision with the decisions that depend on it.
3. Ask in rounds. Each round asks every question whose prerequisites are settled, numbered, each with your recommended answer, worded so "yes" accepts it. Questions that depend on another open question wait for a later round.
4. Look up every fact yourself (or with a fresh-context subagent): the code, the docs, the data. Only decisions go to the human.
5. After each round, recompute what can now be asked.

## Exit criteria
- No open branch; every fact looked up; nothing assumed silently.
- The human confirms the shared understanding. Do not start building until they do.
