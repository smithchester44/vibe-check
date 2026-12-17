---
name: tdd
description: 'Build or fix test-first, one behaviour at a time, seeing each test fail for the right reason before writing code. Use for "TDD", "write a failing test", "regression test", "test-first", or when a bug or feature has a cheap local test path.'
---

# tdd

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo. Rules live in `$KIT/docs`. Principles P14 to P17 in `$KIT/docs/eng/principles.md`; test anti-patterns 27 to 37 in `anti-patterns.md`.

## Steps
1. Confirm the seam the test will use and what it will and will not catch.
2. Write one test for one behaviour, the expected value from the spec or a worked example (never recomputed the way the code does it). For parsers, validators, round-trips and comparators, consider a property-based test.
3. Run it. It must fail, and for the intended reason. If it passes or fails for something else, fix the test first.
4. Write only enough code to pass it.
5. Run it and the nearby suite; read the summary (a run of 0 tests is a failure). Repeat for the next behaviour.
6. If a test would need brittle mocks, broad harness setup or production-only state, say so and use the closest real executable check instead. No new test beats a bad test.
7. Refactor only after green, as a separate step.

## Exit criteria
- Each behaviour has a test seen failing, then passing; the report names both runs and their output.
- No skipped, loosened or regenerated tests; no test-only seams in product code.
