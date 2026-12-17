# Engineering principles for agent-written code

Twenty-four rules. Each has the rule, why it matters, what breaking it looks like in agent-written code, and how to check it. Language- and app-agnostic. The working agreement vibe-check installs ([templates/AGENTS.md](../../templates/AGENTS.md)) is the short form; this is the long form with reasons.

**The apparent conflict.** One school says cover the whole requirement; another says write the minimum code. Both are right: **cover every real behaviour, with the fewest moving parts.** Completeness is measured in behaviours and tests covered, never in lines. Speculative structure is not completeness, and a missing error path is not simplicity.

---

## Before building

### P1. Restate before you build
- **Rule.** Before writing code, say back what is being asked, list the assumptions, and name any reading where the request could mean two things. If something is unclear, stop and ask. Facts you can look up, look up; decisions belong to the human.
- **Why.** A misreading caught in a restatement costs one message; caught in review, it costs the whole diff.
- **Violation.** "Export users" becomes a function that dumps every user and every field to a hard-coded path, in two formats nobody asked for.
- **Check.** Is there a sentence before the first edit that restates the goal and names at least one assumption? Did the agent ask anything it could have read from the repo? (It should not have.)

### P2. Attack the premise
- **Rule.** A fix is an argument: "it fails because X, so changing Y ends it." If two fixes resting on the same X both fail the same check, stop adjusting Y. Write X down as a sentence that could be false and run the cheapest observation that would disprove it. Treat the task description the same way: it is a hypothesis you were handed.
- **Why.** Most wasted work is excellent work on a false premise. A third fix on a refuted premise is a guess dressed as a fix.
- **Violation.** Retries added, then timeouts raised, then a sleep, all assuming "the failure is transient" when it is deterministic.
- **Check.** After two failed attempts, does the transcript contain the premise as a sentence and the result of a test of it?

### P3. Search before building
- **Rule.** Before writing anything non-trivial, check whether the standard library, the platform, the framework or this repo already does it.
- **Why.** The worst outcome is a complete, tested version of something that already exists as a one-liner.
- **Violation.** A hand-rolled date formatter beside the platform's; a second `slugify` beside the first.
- **Check.** Grep the repo for the function's verb and noun before adding it. Name the built-in you considered and why it did not fit.

### P4. Turn the task into a check before you start
- **Rule.** Restate the goal as something that can pass or fail: "add validation" becomes "these invalid inputs are rejected, as these tests show". For multi-step work, write each step with its verify line.
- **Why.** A real check lets the agent loop on its own; "make it work" needs a human at every turn.
- **Violation.** "Improved search performance" with no before and after number.
- **Check.** Is there a done condition in the plan that a command or artefact can settle?

## Shape of the code

### P5. Cover the requirement with the least code
- **Rule.** No features beyond the ask, no abstractions for one caller, no configuration nobody sets, no handling for states that cannot occur. If 200 lines could be 50, rewrite. Do cover every real behaviour, real error path and reachable edge case.
- **Why.** Every extra line is a place for the next bug and more for a reader to hold. Every gap is a bug already shipped.
- **Violation.** An `AbstractRepository` with one implementation; an `options` object with six flags, one used; a validator class doing what one `includes` would.
- **Check.** For each new type, function, parameter and flag, name the second caller or the requirement that needs it; if you cannot, delete it. Then list the behaviours in the request and point at the line and test covering each.

### P6. Surgical diffs
- **Rule.** Touch only what the task needs. Match the surrounding style even where you would do it differently. Do not reformat, rename or "improve" neighbouring code. Remove what your own change orphaned; mention, do not delete, dead code you merely noticed.
- **Why.** Unrelated edits hide the real change and carry their own risk with no test behind them.
- **Violation.** A one-line fix arriving with a reformatted file, renamed variables and a rewritten docstring.
- **Check.** Walk the diff hunk by hunk; each changed line must trace to the request.

### P7. Subtract before you add
- **Rule.** When extending a system, first remove what is dead or redundant, then build on the simpler base. Leave the design a little smaller and more capable than you found it.
- **Why.** Building on dead weight multiplies it; the new code learns the old shape.
- **Violation.** A fourth adapter beside three obsolete ones; a new flag that must stay in sync with an old one.
- **Check.** Does the plan have a remove step before the add step? Is the net line count justified?

### P8. Deep modules, few moving parts
- **Rule.** A module hides a lot of behaviour behind a small interface. Collapse pass-through wrappers, single-implementation interfaces and one-caller adapters. One owner per piece of state; one way to do each task.
- **Why.** Depth gives callers leverage and maintainers locality: fix once, fixed everywhere. An agent sees only the file it opened and copies the nearest example, so a shape where a change that looks right from one file is right for the whole repo is safer.
- **Violation.** `UserService.getUser()` calling `UserRepository.getUser()` calling `db.users.get()` with nothing added; two modules each holding a copy of the same list.
- **Check.** The deletion test: imagine deleting the module. If complexity vanishes, it was a pass-through; if it reappears in N callers, it earns its keep. The reader test: can a new reader answer "where does X come from?" and "what can change X?" in under 30 seconds?

### P9. Get the data shape right first
- **Rule.** Choose the core types and structures before writing logic. Put repeated rules in one structure (a state machine, a map, a discriminated union) instead of conditionals scattered across files. Make illegal states unrepresentable.
- **Why.** The right structure deletes branches; the wrong one grows a new `if` for every feature.
- **Violation.** A second boolean that must stay in sync with the first; the same `if/else` on `type` in four files.
- **Check.** Does the feature add a branch to an existing chain? Are there two fields that can disagree?

### P10. Pit of success
- **Rule.** The obvious way to use an API or config is the safe way. No footgun parameters, no insecure defaults, no "remember to also call X". If misuse is easy, change the interface rather than documenting the trap.
- **Why.** The next caller is often an agent copying the nearest example; it will not read the warning.
- **Violation.** A `verify` flag defaulting to false; a function that is safe only if a second function is called first; a config that falls back to permissive when a value is missing.
- **Check.** For each new parameter and default: what happens when a caller passes nothing? Is the dangerous path the explicit one?

## Errors and boundaries

### P11. Validate at the boundary, trust inside
- **Rule.** Parse and check data where it enters (user input, config, network, files, external APIs) into typed domain values. Inside the system, trust them. Keep business logic in pure functions that a thin shell calls.
- **Why.** Re-validation everywhere is noise that hides the one check that matters, and implies nobody knows where the boundary is.
- **Violation.** `if (user && user.id && typeof user.id === 'string')` in a function that only ever receives a parsed `User`.
- **Check.** For each guard: is this data crossing a boundary right here? If not, the guard is redundant.

### P12. Fail loudly; a guard is a fix only for a legitimate state
- **Rule.** Do not catch an error you cannot handle. Do not return a default from a failure. When a state "should never happen", find what produced it instead of checking for it where it surfaced.
- **Why.** Guards, retries, swallowed errors, clamped values and discarded state are the usual ways bugs hide. A silent failure is worse than a crash because nobody knows to look.
- **Violation.** `try { ... } catch (e) { return [] }`; `except: pass`; `value ?? 0` on a field that must exist.
- **Check.** Grep the diff for empty catches, catch-and-return-default, and `?? default` / `|| default` on required data; each needs a named legitimate state.

### P13. Fix the root cause, then the pattern
- **Rule.** Reproduce, then ask "why" until the answer is a wrong decision in the code. Fix it there. Then find every other place with the same fault.
- **Why.** A fix at the symptom leaves the cause to surface elsewhere.
- **Violation.** A null check at the crash site when the bug is the loader that returned null.
- **Check.** Does the commit message name the first place the system went wrong? Was the pattern searched for elsewhere?

## Tests and evidence

### P14. Test behaviour, not implementation
- **Rule.** Test through the public interface. Expected values come from the spec or a worked example, never recomputed the way the code computes them. Mock only at real external boundaries, with behaviour taken from the real dependency. For parsers, normalisers, validators, comparators and round-trips, prefer property-based tests that cover the whole input domain.
- **Why.** A test should fail when behaviour breaks and survive when internals change. The two-edit test: break the behaviour (the test must fail); change only internals (it must pass).
- **Violation.** `expect(add(a, b)).toBe(a + b)`; asserting a private method was called; a mock returning a shape the real API never sends.
- **Check.** Before writing a test, answer: what behaviour does it protect, what regression makes it fail, why does existing coverage miss it, and does it need a seam no production caller needs? If any answer is missing, extend an existing test or drop it. Where coverage is in doubt, mutation testing shows logic no test notices.

### P15. Never weaken a gate to pass it
- **Rule.** Deleting or skipping a test, regenerating a snapshot over bad output, raising a timeout, lowering a threshold, adding a suppression pragma, `--no-verify`, `continue-on-error`: each is a human decision made by name with a reason, never an agent shortcut.
- **Why.** The failure the gate was built to catch does not go away because the gate did.
- **Violation.** `.skip` on the failing test; `toBe(3)` loosened to `toBeGreaterThan(0)`; `@ts-ignore` on the line the task was meant to fix.
- **Check.** Scan the diff for removed tests, `.skip`/`.only`/`xit`/`@pytest.mark.skip`, suppression comments, numeric gates moved in the relaxing direction, snapshot changes with no change to their test, test-environment branches in product code ([guardrails.md](guardrails.md#gate-integrity-scan)).

### P16. Prove it works on the real artefact
- **Rule.** Verify against the real thing: run the feature, read the stored value, drive the flow, inspect the output. A passing build, an exit code, a mock answering or a subagent saying "tests pass" is a claim, not evidence. No completion claim without fresh evidence from the current tree. Report "done, unverified" when that is the truth.
- **Why.** Exit 0 can mean zero tests ran. A mock answers whatever you told it to.
- **Violation.** "Fixed, all tests pass" when the suite selected no tests; "verified against the API" when a fixture answered; "should pass".
- **Check.** Does the report quote the command and its output? Does the runner's summary show a non-zero count? Is the evidence from the tree being shipped?

### P17. Small units, each ending green
- **Rule.** Order work as small slices that each end in a checkable state; do not start the next until the current one passes. Prefer vertical slices (one thin path through every layer) over horizontal ones (all the schema, then all the API). Land the failing test before the fix.
- **Why.** A failure in a small unit has one suspect; after ten changes it has ten.
- **Violation.** All tests written first, then all code; a 2,000-line change verified once at the end.
- **Check.** Could each commit be checked out and pass on its own?

### P18. Explain the number
- **Rule.** A measurement needs what was measured and how, what limits it, and run-to-run variation. A gap smaller than the noise is "no measurable change". Before trusting a benchmark: what limits it, were both sides tuned as in production, is it near a physical limit, were there errors, does it reproduce over alternating runs, does it matter end to end, did the work actually happen inside the timed region?
- **Why.** A warm cache, a debug build on one side, or work that never ran in the timed region can each fake a speedup.
- **Violation.** "40% faster" from one run on each side.
- **Check.** Does the number come with run count, range or median, the limiter and the command that produced it?

## Operations and risk

### P19. Operations converge however often they run
- **Rule.** Every state-changing operation reaches the right end state whether it runs once, twice, or after a crash at any point. Read current state, compare to the goal, apply the difference. Write to a temp path and rename into place.
- **Why.** Retries, re-deploys and re-runs are the normal case, not the edge case.
- **Violation.** A setup script that fails because the directory exists; a migration that appends on every run.
- **Check.** Run it twice. Kill it halfway and run it again.

### P20. Remove sharing before adding coordination
- **Rule.** Before adding a lock, mutex or retry around shared state, ask whether each writer could have its own (per-caller cache, per-writer file, own worktree).
- **Why.** A race designed away needs no referee.
- **Violation.** A mutex around a cache that could be per request; parallel agents in one working tree.
- **Check.** For each lock in the diff, name why the state must be shared.

### P21. Speed follows reversibility
- **Rule.** Move fast on bounded, detectable, reversible changes. Slow down for anything whose harm cannot be undone: data loss, privacy exposure, external sends, security. Unknown reversibility counts as irreversible. Reverting the code does not undo what happened to users while it ran.
- **Why.** Ceremony on a reversible change wastes time; speed on an irreversible one gambles with someone else's data.
- **Check.** For each risky step: if this is wrong, what stays lost after a revert?

### P22. The human decides direction; the agent does not block on execution
- **Rule.** Product direction, scope changes and irreversible actions need the human's explicit yes. Reversible execution (writing code, splitting tasks, editing notes) proceeds and the result is presented. When the agent, or two agents agreeing, wants to change the stated direction, it recommends and asks; it never acts and tells afterwards.
- **Check.** Did any change go beyond the stated scope without a question? Did the agent stop to ask about something reversible it could have just done?

## Working environment

### P23. Encode lessons in structure
- **Rule.** When the same correction comes up twice, turn it into a lint rule, a type, a test, a hook or a script, not another paragraph of instructions. Keep instruction files (AGENTS.md, CLAUDE.md) short and mostly pointers; put judgement calls in a standards file read during review.
- **Why.** An instruction is a request; a check is a fact. If the fix is structural, the instruction was only a symptom.
- **Check.** For each rule in the instruction file: could a script enforce it? If yes, write the script and delete the rule.

### P24. Independent eyes for important claims
- **Rule.** The context that wrote a change is its weakest reviewer. For a risky diff, a design or a finished screen, get a review from a fresh context (a subagent or another model) given the artefact and the criteria, not the reasoning. Count an adversarial finding only if a run reproduces it.
- **Why.** The author's context carries the author's blind spots; a reviewer handed the hypothesis tends to confirm it.
- **Check.** Did the reviewer see only the diff or screenshots and the checklist? Were its findings reproduced before being acted on?
