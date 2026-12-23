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