# Postgres planner traps on list filters

Descriptive unless marked normative: Postgres 18.7 through PGlite 0.5.17, Drizzle 0.45.4, measured 2026-12-03 on 2M users, 200k rows, 2k matching.

## Before a production query leaves your hands (normative)

1. Prefix it with `SET statement_timeout = '30s';`.
2. Run the same shape, list size and negation through `EXPLAIN` on the bench first.

Done when the plan has no nested loop that rescans a large table. On 2026-12-03 a `<> ALL` count over a 12k-item list was handed over as "safe"; on the bench that exact shape never finished.

## `expr = ANY(constant list)` on an expression without statistics

- Evaluation is cheap: from Postgres 14 a constant array of 9+ items is hashed, so 67, 12k and 100k items cost about the same per row.
- The estimate is the trap: each element counts as about 0.5% of rows. A list of 67 is estimated at about 33%, and the plan keeps its index lookups. A list of 12k saturates to about 100%: a full scan of the other table, 12× slower.
- The negation (`NOT … = ANY`, `<> ALL`) is estimated at about 0 rows: a nested loop rescanning a whole table per row, which never finished in 900 s.
- The hash build (n × `cpu_operator_cost`) counts as startup cost on every inner index rescan, which also pushes the planner off the index.

Fixes, cheapest first:

1. Keep the list short enough that its estimate stays sane (under a few hundred items).
2. `CASE WHEN expr = ANY($1) THEN true ELSE false END` gives a flat 0.5 estimate both ways: no hang, but still a full scan for long lists.
3. Fence the join in a subquery with `OFFSET 0` and filter outside it: the plan of the unfiltered query stays, plus one hash probe per row. Only the parameter's size remains: 1.7 MB for 100k items took 39 ms per query.

## Drizzle

- `sql\`… ${array}\`` expands to `($1, $2, …)`; `sql.param(array)` binds one array parameter for `= any(${…}::text[])`.
- `.offset(0)` emits no `OFFSET`, so it cannot fence a subquery.

## Bench harness

- PGlite ignores `statement_timeout` (a 12 s `pg_sleep` ran to the end). Run `EXPLAIN` without `ANALYZE` on risky shapes first, and give the tool call its own timeout.
- Fill every column the predicate reads before timing it. When synthetic data puts every row in one bucket (all matching, or none), the timings still hold but the counts mean nothing.
