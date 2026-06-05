# Checkpoints — Session Close Criteria

## C1 — Harness completeness
- [ ] `harness/feature_list.json` exists and is valid JSON.
- [ ] `harness/progress/context_<feature>.json` exists for active feature.
- [ ] `harness/progress/current.md` has session data.

## C2 — State coherence
- [ ] At most 1 feature is `in_progress`.
- [ ] Features marked `done` have audit evidence in current.md.
- [ ] No feature is stuck in invalid state.

## C3 — Figma integrity
- [ ] Changes applied to correct Figma file and page.
- [ ] Target nodes match what was specified in context JSON.
- [ ] No unintended modifications to other pages/frames.

## C4 — Audit passed
- [ ] WCAG accessibility score ≥ 80 (when applicable).
- [ ] Zero critical design lint violations.
- [ ] Component scorecards logged (when applicable).
- [ ] Audit evidence documented in current.md.

## C5 — Session closed properly
- [ ] Summary moved from `current.md` to `history.md`.
- [ ] `current.md` reset to template.
- [ ] Feature status updated in `feature_list.json`.
- [ ] No temporary artifacts left.
