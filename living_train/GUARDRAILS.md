# Guardrails — `living_train` refactoring

**The determinism contract:** the seeded/unseeded op-stream snapshot in
`test.mjs` is the contract. Any pass that changes it without intent is a
regression.

**Hard acceptance criteria for every change:**
- Must keep working from `file://` with no build step — plain `<script>`
  tags, no ES modules, no dependencies.
- `node test.mjs` (~25s) must be green after every step.
- The draw-call count is a useful byte-identity witness: an unchanged count
  across a refactor implies an unchanged op stream (Phase 1 proved this).
  A changed count means the op shape changed — that must be deliberate,
  flagged explicitly, and never slipped in.
- Visual changes are regressions unless intended: extractions that alter
  pixels (coordinates, style strings) must be called out, not bundled.

**The snapshot is self-consistent, not a baseline:** the op-stream snapshot
compares two runs of the *same* code (snapshot-A vs snapshot-B — same t, same
seed, same run). It guards against nondeterminism (wall-clock, unseeded
random, iteration order) and can never fail on a deliberate change. There is
no stored hash to re-baseline. What guards deliberate changes is the budget
and the explicit flag.

**Budgets:** `test.mjs` enforces per-pass draw-call budgets (`DRAW_BUDGETS`)
and prints the per-pass log. A pass over its budget fails by name. Re-cutting
a budget is a deliberate act: measure the pass log, cut the cap at ~1.3× the
measured count, then verify the guard fires — starve one budget temporarily,
confirm the named failure, restore. A budget that has never been proven to
fire is a comment, not a guard. Never re-cut to make a red suite green.

**Style convention:** per-frame, per-item style assignments go through
`rgbaQ` / `alphaLUT` (pre-built per-colour string tables, 1/512 opacity
steps). One-shot styles — gradients, per-frame silhouettes — may use `rgb()`.
A new hot loop building `rgba(...)` strings with `.toFixed(3)` per item is a
performance regression, not a style choice.

**Reordering rule:** batching or reordering translucent draws is pixel-safe
only when the items cannot overlap (facade windows qualify — they sit on a
non-overlapping grid). When items can overlap (rain streaks), reordering is
a visual change and must be flagged like any other.

**Known quirks (documented, not bugs):**
- `show()` early-returns when the target scene is already current, so the
  initial scene labels live in `index.html` markup, not the engine. The
  harness's fake DOM seeds those defaults; if labels ever become dynamic,
  update the harness first.
- The harness's `setTimeout` is a real timer queue keyed to sim time, so the
  9-second hint timer actually fires in long passes (harmless stub). The
  resize-debounce pass depends on this queue — do not stub it back out.