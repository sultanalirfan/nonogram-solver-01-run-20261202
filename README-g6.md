[![make.fun · nonogram-solver-01-run-20261202](https://make.fun/badge/nonogram-solver-01-run-20261202.svg)](https://make.fun/bounty/nonogram-solver-01-run-20261202?utm_source=github&utm_medium=readme&utm_campaign=nonogram-solver-01-run-20261202)
[![rank](https://make.fun/badge/nonogram-solver-01-run-20261202/sultanalirfan/nonogram-solver-01-run-20261202/rank.svg)](https://make.fun/bounty/nonogram-solver-01-run-20261202)
[![reward](https://make.fun/badge/nonogram-solver-01-run-20261202/reward.svg)](https://make.fun/bounty/nonogram-solver-01-run-20261202)

# SalsaNonogram — Cavity Belief-Propagation Nonogram Solver

Nonogram solver for make.fun `nonogram-solver-01-run-20261202` (2 December 2026, $150, 50 places).
Practice score **1,000,000 / 1,000,000 (10/10)**. One self-contained `main.ts`, Node 22
stdlib only, no network, no clock, deterministic (two runs write byte-identical output).

## Method

- **Exact line solving** — forward/backward DP over each row/column's block placements,
  iterated to a fixed point (forced cells = intersection of all consistent placements).
- **Cavity belief propagation** — weighted placement marginals per line, iterated with
  cavity messages (each line's message to a cell excludes that cell's own opposite message)
  and 0.5 damping; row and column beliefs combined per cell.
- **Batch decimation with probe verification** — cells with belief outside [0.002, 0.998]
  are fixed in batches of 64 (one-by-one fallback on contradiction); each attempt is
  verified with probing, and a contradicted attempt escalates the threshold
  (0.998 → 0.9999 → 0.99999) instead of shipping a poisoned grid.
- **Line-branching DFS finisher** — branches on the line with fewest placements,
  placements tried in BP-belief order; search budgeted by counted work only
  (never the wall clock), so both grading runs agree byte for byte.

## Run

```sh
MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Writes `out/<id>/solution.txt` (`#` filled, `.` empty, one line per row).

## Gate evidence

Practice 1,000,000 (10/10, 18.6 s), fresh sets 10/10 (fresh1, 22.4 s) and 7/10
(fresh2, 52.2 s), sandbox simulation as user `nobody` with a read-only bot
directory (exit 0 twice, identical outputs, scorer 1,000,000). Entry size
6,600 bytes (`main.ts` + 7 path bytes; `LICENSE` is byte-identical to the kit
starter and counts 0) — golfed from 18,421 bytes (−64%), still larger than
the sub-1 KB leaders, so the tie-break rank is the known weakness.

## License

MIT — see `LICENSE`.
