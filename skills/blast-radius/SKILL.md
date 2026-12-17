---
name: blast-radius
description: 'Find what a change could break outside its own diff and prove the one fact it is safe because of. Use for "blast radius", "what could this break", "is this change safe", "who else uses this", or a small diff you do not trust.'
---

# blast-radius

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo. Rules live in `$KIT/docs`. Principles P13, P19, P21 in `$KIT/docs/eng/principles.md`.

## Steps
1. Read the change, including what it now does that the diff does not spell out.
2. Count the callers and consumers; use `git blame` and history for why the old code was the way it was; look for an old bug the change re-introduces.
3. Name the one fact the change is safe because of ("this only drops entries that are already dead").
4. Look where grep stops: library source at the pinned version, timing (teardown, async ordering), serialised forms (JSON, database columns, wire formats), other languages reading the same bytes, feature flags, code several hops away.
5. Rate each risk by likelihood and cost; separate confirmed risks from checked-and-cleared ones.
6. Prove the safety fact as far down this ladder as is cheap, and say where you stopped: asserted; pointed at a line; walked the failure; ran a script against real code; reproduced in the running app.

## Exit criteria
- The safety fact with its proof level (or marked unproven); risks with `file:line` and a check each; the cheapest test that would catch the real failure.
