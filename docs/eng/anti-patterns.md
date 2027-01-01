# Anti-patterns of agent-written code

Fifty patterns with detection hints. Most can be grepped; the rest show up in a hunk-by-hunk read. Each maps to a principle in [principles.md](principles.md); the `diff-review` and `cut-complexity` skills walk this list.

## Structure and abstraction (P5, P8, P9)

1. **Single-implementation interface or abstract base.** Detect: an interface or ABC with exactly one implementer; `Abstract*`, `Base*`, `I*` types with one subclass.
2. **Factory with one product.** Detect: `create*` or `*Factory` that always returns the same type.
3. **Pass-through wrapper.** Detect: a function whose body is one call to another function with the same arguments.
4. **Middle-man service layer.** Detect: `XService.get()` calling `XRepository.get()` calling `db.get()` with no logic added at any level.
5. **Speculative configuration.** Detect: options, flags or env vars read in one place with only the default ever used; config keys set nowhere.
6. **Strategy or plugin registry for one strategy.** Detect: a map or registry with one entry.
7. **Generic utility for one call site.** Detect: a new `utils/`, `helpers/` or `common/` file exporting a function used once.
8. **Duplicated helper.** Detect: a new function whose name or body matches an existing one (`formatDate`, `slugify`, `sleep`, `retry`, `chunk`); grep for the verb before adding.
9. **Hand-rolled standard library.** Detect: manual deep clone, debounce, date maths, path joining, URL parsing, UUID generation, CSV split on commas.
10. **Dependency for one call.** Detect: a new package import used in one line that the platform already covers.
11. **Two ways to do one task.** Detect: a new code path added beside the old one with both still called.
12. **Hand-synced lists.** Detect: the same set of names, statuses or keys written in two files.
13. **Scattered type switches.** Detect: the same `switch` or `if` chain on one discriminator in several files.
14. **Boolean pairs that must agree.** Detect: `isLoading` with `isLoaded`, `enabled` with `disabled`, or a status field plus a flag describing the same thing.
15. **Primitive obsession.** Detect: ids, money, emails or units passed as bare strings or numbers between modules where they mean different things.

## Error handling and defensiveness (P11, P12, P13)

16. **Swallowed exception.** Detect: `catch {}`, `catch (e) {}`, `except: pass`, `rescue nil`, `_ = err`.
17. **Catch and return default.** Detect: a catch block returning `[]`, `null`, `{}`, `0`, `false` or `""` without logging or rethrowing.
18. **Catch, log, continue.** Detect: `console.error(e)` or `logger.error` followed by normal flow where the caller needed the failure.
19. **Fallback on required data.** Detect: `?? 0`, `|| ''`, `.get(key, default)`, `getOrElse` on fields that must exist.
20. **Re-validation of internal data.** Detect: `typeof`, `isinstance` or null checks on values that came from an already-parsed type.
21. **Dead fallback paths.** Detect: `if (!window.fetch)`, legacy-format branches, "just in case" branches for states nothing produces.
22. **Retry around a deterministic failure.** Detect: a retry wrapper around local, idempotent or validation code; a retry added in the same change as a bug report.
23. **Clamping that hides a bug.** Detect: `Math.max(0, x)` or `min(x, limit)` added at a crash site instead of fixing the producer.
24. **Error messages as control flow.** Detect: `if (err.message.includes(...))` branches.
25. **Broad exception types.** Detect: `catch (Exception)`, `except Exception`, catching everything to handle one case.
26. **Insecure or permissive default.** Detect: verification, auth or escaping flags defaulting off; a missing config value falling back to allow-all; a function safe only if another is called first. (P10)

## Tests (P14, P15, P17)

27. **Tautological assertion.** Detect: the expected value computed with the same formula as the code; `expect(x).toBe(x)`; asserting data the test itself built.
28. **Mock-only test.** Detect: every collaborator mocked; assertions only on `toHaveBeenCalled`.
29. **Implementation-coupled test.** Detect: tests of private methods, internal call order, or reading the database directly instead of the interface.
30. **Mock drift.** Detect: mocked response shapes that do not match the real dependency's types, docs or recorded responses.
31. **Skipped or focused test left in.** Detect: `.skip`, `.only`, `xit`, `@skip`, `@Disabled`.
32. **Loosened assertion.** Detect: exact equality replaced by `toBeTruthy`, `toBeGreaterThan(0)` or `toContain` in the same diff that changed behaviour.
33. **Regenerated snapshot over a bug.** Detect: a snapshot or golden diff with no change to the test that owns it.
34. **Test that cannot fail.** Detect: no negative case; `try { ... } catch { pass }` inside a test; assertions inside callbacks that never run.
35. **Horizontal test dump.** Detect: dozens of tests added in one commit before any implementation, testing shapes instead of behaviour.
36. **Production seam for tests only.** Detect: exported internals, test-only flags or injection hooks no production caller uses.
37. **Timing-dependent test.** Detect: `sleep`, fixed timeouts, real clocks, unseeded randomness.

## Comments, prose and naming (P6, P23)

38. **Narrating comments.** Detect: comments restating the next line (`// increment counter`, `# loop over users`).
39. **Change-log comments.** Detect: `// added for X`, `// updated to`, `// new:`, `// fixed bug where` inside code.
40. **Commented-out code.** Detect: blocks of code behind `//` or `#`.
41. **Comment explaining your own surprise.** Detect: `// NOTE: this is weird because...`, `// IMPORTANT: do not remove` about our own code; the fix is a rename, an extraction, a type or a test.
42. **Mysterious or generic names.** Detect: `data`, `result`, `handle`, `process`, `manager`, `helper`, `doStuff`, `temp2`.
43. **Machine vocabulary in docs and PR text.** Detect: "robust", "seamless", "leverage", "comprehensive", "ensure", "enhance", "crucial", "delve", trailing "-ing" clauses, "not just X but Y".

## Diff hygiene and process (P6, P15, P16)

44. **Unrequested refactor or reformat.** Detect: hunks in files or functions unrelated to the task; whitespace-only or rename-only hunks.
45. **Leftover debug output.** Detect: `console.log`, `print(`, `dbg!`, `debugger`, untagged temporary logs.
46. **Placeholder shipped as done.** Detect: `TODO`, `FIXME`, `not implemented`, `pass  # TODO`, stubbed return values in product code.
47. **Suppression to get green.** Detect: new `@ts-ignore`, `eslint-disable`, `# noqa`, `--no-verify`, `continue-on-error`.
48. **Environment sniffing.** Detect: product code branching on `NODE_ENV === 'test'`, `CI`, `PYTEST_CURRENT_TEST`.
49. **Unverified completion claim.** Detect: "all tests pass" with no runner output; "verified" where only a build or mock ran; a 0-test run reported as green; numbers with no run count or method.
50. **Unvetted dependency.** Detect: a new package with few maintainers, no recent releases, an install script, or a name one character off a popular one; a version range where the lockfile is not committed.

## Rule ids in a report

`code-scan.js` ids are not the numbers above. Look one up here.

| Rule | Pattern or reason |
|---|---|
| ENG-16, ENG-17, ENG-24, ENG-25 | 16, 17, 24, 25 |
| ENG-30 | 31, skipped or focused test |
| ENG-33 | 27 and 34, a test that cannot fail |
| ENG-38 | 39, change-log comment |
| ENG-39 | 40, commented-out code |
| ENG-42 | 43, machine vocabulary in docs |
| ENG-44 | 45, leftover debug output |
| ENG-45 | 46, placeholder shipped as done |
| ENG-46, ENG-46b | 47, a check suppressed, or a CI step allowed to fail |
| ENG-47 | 48, environment sniffing |
| ENG-S1, ENG-S2, ENG-S3 | A key, a credential or an `.env` file in the repo |
| ENG-X1, ENG-X2, ENG-X3 | HTML, code or event handlers built from strings |
| ENG-T0, ENG-C0, ENG-C1, ENG-D0, ENG-D1 | No tests, no check command, no CI, no README, no working agreement |
