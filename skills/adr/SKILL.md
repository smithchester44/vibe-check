---
name: adr
description: 'Record an architecture decision that is hard to reverse, surprising without context and the result of a real trade-off, so nobody later "fixes" it. Use for "record this decision", "write an ADR", "why did we do it this way", or when a choice meets all three conditions.'
---

# adr

## Steps
1. Offer an ADR only when all three hold: hard to reverse; a future reader would ask "why on earth?"; there were genuine alternatives.
2. Write `docs/adr/NNNN-slug.md` (next number; create the folder on first use): a title and one to three sentences each of context, decision and reason. Add "Considered options" or "Consequences" only when they carry weight.
3. Good candidates: architectural shape, integration patterns, lock-in technology, ownership boundaries, deliberate deviations from the obvious path, constraints invisible in code, non-obvious rejections. A design-contract decision belongs in `DESIGN.md` instead.
4. When the code moves on, write a new ADR naming the old approach as a considered option and delete the old file (git keeps it).

## Exit criteria
- The decision and its reason are findable from the code area it affects.
