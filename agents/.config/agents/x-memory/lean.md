# Lean 4 gotchas

Descriptive only: how Lean behaved at a given version, found by hands-on testing. Each line carries the version and date; re-verify or delete it when the toolchain upgrades.

## Modelling JavaScript arithmetic

- `Float` is a binary64 model since v4.33 and reduces in the kernel; its value set equals JS Number's (one NaN). `floor`, `ceil`, `round`, `pow`, `toString` and trig stay opaque, there is no `fmod`, and core ships no `Float` lemmas (FloatLib targets v4.36) (2026-12-11).
- `Float.toInt32`/`toUInt32` saturate; JS `ToInt32` wraps mod 2^32. They differ on ~74% of random doubles: define ToInt32 from the bit pattern (v4.34, 2026-12-11).
- JS bigint `/` and `%` truncate toward zero: `Int.tdiv`/`Int.tmod`, not Lean's `/`/`%` (2026-12-11).

## Proof automation

- `bv_decide` cannot reorder a sum of 5+ terms (timeout at 600 s); split into lemmas and close with `ac_rfl` (0.67 s). `acNf` normalizes `*` only. Every `bv_decide` proof rests on `native` axioms, so a kernel-only axiom check rejects it (v4.34, 2026-12-11).

## Definitions and running

- `partial_fixpoint` on a def returning `Except E α` needs a `Nonempty E` instance in scope (v4.36, 2026-12-11).
- `lean --run` on a diverging input exits "deep recursion was detected" and loses the whole batch: a harness feeding many inputs to one process needs a per-run timeout (2026-12-11).
- Importing `Lean.Data.Json` into a `lean_exe` makes every link scan the static `libLean.a` (323 MB): 7.4 s against 0.8 s without it. `supportInterpreter := true` is worse (16 s, 234 MB binary). A codec for ints, bools and lists written in the project links in 0.8 s (v4.36, 2026-12-11).
