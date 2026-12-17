---
name: handoff
description: 'Write a handoff document so a fresh session can continue this work without asking what happened. Use for "handoff", "pause here", "save context", "write up where we are", or at the end of a long session.'
---

# handoff

## Steps
1. Date and time it; say every claim was true then and must be rechecked (branches, PRs, running processes).
2. Goal, current state, what was decided and why, what was tried and failed, open questions, the exact next step.
3. Point at existing artefacts (spec, plan, ADRs, commits, issues, `vibe-check/report.md`) by path or URL; do not copy them.
4. Name the skills the next session should load.
5. Redact secrets and personal data. Save outside the repo unless asked.

## Exit criteria
- A fresh agent with only this document could take the next step without asking what happened.
