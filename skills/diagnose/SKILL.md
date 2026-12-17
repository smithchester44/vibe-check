---
name: diagnose
description: 'Debug a hard bug, flaky test or performance regression by building a reproduction loop, testing ranked falsifiable hypotheses, fixing at the root cause and locking it in with a regression test. Use for "diagnose", "debug this", "why is X broken", "why is X slow", "this is flaky", or after one failed fix.'
---

# diagnose

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo. Rules live in `$KIT/docs`. Principles P2, P12, P13, P18 in `$KIT/docs/eng/principles.md`.

## Steps
1. **Build the loop.** One command that drives the real code path and asserts the user's exact symptom: a failing test, a curl script, a CLI run diffed against known-good output, a headless browser script, a replayed captured payload, a fuzz loop or a bisect harness. Make it fast and deterministic (pin time, seed randomness, isolate files). For flaky bugs raise the reproduction rate. No loop, no hypothesis: if you cannot build one, say what you tried and ask for access or a captured artefact.
2. **Reproduce and minimise.** Confirm it is the user's failure, not a nearby one. Cut inputs and steps one at a time until every remaining piece is needed. Read the error in full; check recent changes.
3. **Hypothesise.** 3 to 5 ranked hypotheses, each with a prediction: "if X is the cause, changing Y makes it disappear." Show the list; do not wait if the human is away.
4. **Narrow.** One variable per probe. Debugger first, tagged logs second (`[DEBUG-x1]`), never "log everything". Instrument component boundaries (what enters, what leaves). Performance: baseline, then bisect. If it worked before, `git bisect run` the loop.
5. **Fix.** Regression test from the minimised repro at a seam that exercises the real pattern; watch it fail; fix at the root cause; watch it pass; rerun the original loop. No correct seam: record that as a finding.
6. **Clean up.** Remove tagged logs (grep the tag) and throwaway harnesses.

After two failed fixes on one premise: write the premise as a sentence that could be false and test it directly before a third. After repeated failures, question the architecture.

## Exit criteria
- The original repro passes; the regression test passes (or the missing seam is documented).
- No debug output left; the confirmed hypothesis is in the commit message.
