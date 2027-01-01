---
name: plan-change
description: 'Turn an agreed design into a plan of small vertical slices, each independently verifiable, and review the plan before any code. Use for "plan this", "break this down", "make tickets", "write a spec", "review my plan".'
---

# plan-change

**Kit files.** `$KIT` is the vibe-check folder: `${CLAUDE_PLUGIN_ROOT}` when installed as a plugin, `.vibe-check/` in a project install, `~/.vibe-check/` in a user install, or the cloned repo. Rules live in `$KIT/docs`. Principles P3, P5, P7, P8, P17 in `$KIT/docs/eng/principles.md`.

## Steps
1. **Spec** from what is already agreed (run `grill` first if it is not): problem, solution from the user's view, numbered user stories, decisions, test seams, out of scope. Write it for an engineer new to the codebase.
2. **Scope challenge.** What already exists that covers part of this? What is the smallest version that meets the goal? Cut or defer the rest.
3. **Two shapes.** Sketch two designs; pick on depth and fewest moving parts. Screen the pick for red flags: shallow module; one decision living in two modules; modules split by execution order instead of knowledge; pass-through functions; two owners of one state; two ways to do one task; importable internals; hand-synced lists.
4. **File map.** One responsibility per file; files that change together live together.
5. **Test seams.** The public boundaries tests will use; existing ones first, as few as possible.
6. **Slices.** Vertical: each a thin end-to-end path, demonstrable alone, fitting one fresh session. Prefactoring first. Wide renames: expand (new beside old), migrate callers in batches, contract (delete old).
7. **Per slice:** blockers, a pass/fail acceptance check, and the proof it will produce.
8. **Coverage map.** Every code path and user flow in the plan maps to a test that would catch its regression; list gaps. Add a review-focus list: the five inputs the spec is silent on that are most likely to break things, each pinned by a test.

## Exit criteria
- A human-approved slice list; every slice has a pass/fail acceptance check and real blockers.
- Every planned path has a named test or a stated reason it has none.
