---
name: verify-app
description: 'Prove a change works in the running app the way a user would use it, capturing evidence; or set up a committed per-repo verification skill once. Use for "verify in the app", "QA this", "show me it works", "test it end to end", "create a verification skill".'
---

# verify-app

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo. Rules live in `$KIT/docs`. Principle P16 in `$KIT/docs/eng/principles.md`; `$KIT/docs/eng/guardrails.md`, Verification skills.

## Set-up (once per repo)
Write a project skill (`.claude/skills/verify-<app>/SKILL.md`) from the actual repo with five sections:
- **Launch:** exact command, how to tell it is ready and usable, teardown.
- **Doctor:** one read-only check that this instance is worth driving.
- **Drive:** real selectors, routes, commands; stable handles over coordinates.
- **Evidence:** what to capture and where: the real user path, the action and resulting state, side effects.
- **Cleanup:** stop only what you started; keep the evidence.
Add a feature map: one file per user-facing feature with how to reach it, how to drive it, and the observable end state that proves it. Prove the skill once end to end before trusting it.

## Per change
1. Pick the surface: a CLI runs the real command; a UI walks the changed flow; a parser or migration replays a saved input; storage reads back the written value; performance compares before and after profiles.
2. Run the happy path and the edges the change touches; capture screenshots, transcripts, response bodies or row counts.
3. For each issue: reproduce, write the regression check, fix minimally, re-test, commit fix and test together. One retry, then revert that fix and mark it deferred.
4. Self-regulate: stop after two reverts or any unrelated edit; stop and ask if fixes start to sprawl; a hard cap on fixes per run.

## Exit criteria
- Evidence listed with paths; each fix classified verified, best-effort or reverted; anything unreachable marked inconclusive, never passed.
