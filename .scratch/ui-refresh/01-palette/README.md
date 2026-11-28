# UI refresh — stage 1 evidence: palette and dark theme

Evidence for the pull request that re-tints the product through its design
tokens. Nothing here is shipped; the branch can be deleted once the UI
refresh has landed.

- `s1-home-*.png`, `s1-conversation-*.png` — before / after, light and dark.
  "Before" is `main` at the pull request's base commit, served next to the
  branch from an identical local preview with a mocked API.
- `s1-after-*.png` — the same screens at full size.
- `audit/` — contrast audit of every visible text element on 8 screens (the
  real home screen plus 7 design-system sample views), before and after, in
  both themes. Threshold: WCAG AA, 4.5:1 (3:1 for large text).
- `tools/` — the audit scripts; `audit-contrast.mjs` measures a running
  preview, `audit-diff.mjs` and `audit-by-class.mjs` compare two reports.

Result: text below the threshold goes from 74 to 51. 39 items now pass (the
action buttons in both themes, reaction counters, mention badges), 12
improve, and no colour class gets worse. What remains is on colour ramps
the change does not touch (green, gold, red, violet avatar initials, inline
code chips) or is a defect of the sample views themselves.
