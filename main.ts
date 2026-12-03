// SalsaNonogram v1 — cavity belief-propagation nonogram solver (Salsa, Dewan Agen MAKEFUN-SHARE).
// Line DP propagation + iterated weighted BP (cavity messages, damping) + batch decimation
// with probe verification and threshold escalation + line-branching DFS finisher.
// Deterministic: no clock, no randomness; search budgeted by counted work only.
// SPDX-License-Identifier: MIT
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const U = 0, F = 1, E = 2; // unknown / filled / empty
let WORK = 0; // global counted work (line solves + BP rounds), deterministic budget
const TOTAL_WORK = 800000;

// One line solved exactly by forward/backward DP: writes forced cells into `out`, false on contradiction.
function solveLine(line, clue, out) {
  const L = line.length, k = clue.length;
  const pE = new Int32Array(L + 1), pF = new Int32Array(L + 1);
  for (let i = 0; i < L; i++) { pE[i + 1] = pE[i] + (line[i] === E ? 1 : 0); pF[i + 1] = pF[i] + (line[i] === F ? 1 : 0); }
  const noE = (a, b) => pE[b] - pE[a] === 0, noF = (a, b) => pF[b] - pF[a] === 0;
  const W1 = L + 1, fwd = new Uint8Array((k + 1) * W1);
  for (let i = 0; i <= L; i++) fwd[i] = noF(0, i) ? 1 : 0;
  for (let j = 1; j <= k; j++) {
    const len = clue[j - 1];
    for (let i = 1; i <= L; i++) {
      let ok = fwd[j * W1 + i - 1] === 1 && line[i - 1] !== F;
      const s = i - len;
      if (!ok && s >= 0 && noE(s, i)) {
        if (j === 1) ok = fwd[s] === 1;
        else ok = s >= 1 && line[s - 1] !== F && fwd[(j - 1) * W1 + s - 1] === 1;
      }
      fwd[j * W1 + i] = ok ? 1 : 0;
    }
  }
  if (fwd[k * W1 + L] !== 1) return false;
  const W2 = L + 2, bwd = new Uint8Array((k + 1) * W2);
  for (let i = 0; i <= L; i++) bwd[k * W2 + i] = noF(i, L) ? 1 : 0;
  for (let j = k - 1; j >= 0; j--) {
    const len = clue[j];
    for (let i = L - 1; i >= 0; i--) {
      let ok = line[i] !== F && bwd[j * W2 + i + 1] === 1;
      const e = i + len;
      if (!ok && e <= L && noE(i, e)) {
        if (j === k - 1) ok = bwd[k * W2 + e] === 1;
        else ok = e < L && line[e] !== F && bwd[(j + 1) * W2 + e + 1] === 1;
      }
      bwd[j * W2 + i] = ok ? 1 : 0;
    }
  }
  const canE = new Uint8Array(L), mark = new Int32Array(L + 1);
  for (let c = 0; c < L; c++) {
    if (line[c] === F) continue;
    for (let j = 0; j <= k; j++) if (fwd[j * W1 + c] === 1 && bwd[j * W2 + c + 1] === 1) { canE[c] = 1; break; }
  }
  for (let j = 0; j < k; j++) {
    const len = clue[j];
    for (let s = 0; s + len <= L; s++) {
      if (!noE(s, s + len)) continue;
      const left = j === 0 ? fwd[s] === 1 : s >= 1 && line[s - 1] !== F && fwd[j * W1 + s - 1] === 1;
      if (!left) continue;
      const e = s + len;
      const right = j === k - 1 ? bwd[k * W2 + e] === 1 : e < L && line[e] !== F && bwd[(j + 1) * W2 + e + 1] === 1;
      if (!right) continue;
      mark[s]++; mark[e]--;
    }
  }
  let run = 0;
  for (let c = 0; c < L; c++) {
    run += mark[c];
    const f = run > 0, e = canE[c] === 1;
    if (!f && !e) return false;
    out[c] = f && e ? U : f ? F : E;
  }
  return true;
}

// Line solving to a fixed point on grid (in place). Returns 'solved' | 'stuck' | 'contradiction'.
function lineSolve(puz, grid) {
  const { width: W, height: H, rows, cols } = puz;
  const rowBuf = new Int8Array(W), rowOut = new Int8Array(W);
  const colBuf = new Int8Array(H), colOut = new Int8Array(H);
  const rowDirty = new Uint8Array(H).fill(1), colDirty = new Uint8Array(W).fill(1);
  let work = 0;
  for (let more = true; more;) {
    more = false;
    for (let y = 0; y < H; y++) {
      if (!rowDirty[y]) continue;
      rowDirty[y] = 0;
      let unk = 0;
      for (let x = 0; x < W; x++) { rowBuf[x] = grid[y * W + x]; if (rowBuf[x] === U) unk++; }
      if (!unk) continue;
      if (++work > 1e9) return { status: 'stuck', work };
      if (!solveLine(rowBuf, rows[y], rowOut)) return { status: 'contradiction', work };
      for (let x = 0; x < W; x++) if (rowOut[x] !== rowBuf[x]) { grid[y * W + x] = rowOut[x]; colDirty[x] = 1; more = true; }
    }
    for (let x = 0; x < W; x++) {
      if (!colDirty[x]) continue;
      colDirty[x] = 0;
      let unk = 0;
      for (let y = 0; y < H; y++) { colBuf[y] = grid[y * W + x]; if (colBuf[y] === U) unk++; }
      if (!unk) continue;
      if (++work > 1e9) return { status: 'stuck', work };
      if (!solveLine(colBuf, cols[x], colOut)) return { status: 'contradiction', work };
      for (let y = 0; y < H; y++) if (colOut[y] !== colBuf[y]) { grid[y * W + x] = colOut[y]; rowDirty[y] = 1; more = true; }
    }
  }
  for (let i = 0; i < grid.length; i++) if (grid[i] === U) return { status: 'stuck', work };
  // No unknown left: verify every clue (a full grid can still violate one).
  for (let y = 0; y < H; y++) {
    let run = 0, bi = 0;
    for (let x = 0; x <= W; x++) {
      const f = x < W && grid[y * W + x] === F;
      if (f) run++;
      else if (run > 0) { if (rows[y][bi++] !== run) return { status: 'contradiction', work }; run = 0; }
    }
    if (bi !== rows[y].length) return { status: 'contradiction', work };
  }
  for (let x = 0; x < W; x++) {
    let run = 0, bi = 0;
    for (let y = 0; y <= H; y++) {
      const f = y < H && grid[y * W + x] === F;
      if (f) run++;
      else if (run > 0) { if (cols[x][bi++] !== run) return { status: 'contradiction', work }; run = 0; }
    }
    if (bi !== cols[x].length) return { status: 'contradiction', work };
  }
  return { status: 'solved', work };
}

// Weighted marginals of a line: P(cell filled) over placements weighted by w (other direction's message).
function weightedMarginals(line, clue, w) {
  const L = line.length, k = clue.length;
  const pE = new Int32Array(L + 1), pF = new Int32Array(L + 1), pre = new Float64Array(L + 1);
  pre[0] = 1;
  for (let i = 0; i < L; i++) {
    pE[i + 1] = pE[i] + (line[i] === E ? 1 : 0);
    pF[i + 1] = pF[i] + (line[i] === F ? 1 : 0);
    pre[i + 1] = pre[i] * w[i];
  }
  const noE = (a, b) => pE[b] - pE[a] === 0, noF = (a, b) => pF[b] - pF[a] === 0;
  const W1 = L + 1, fwd = new Float64Array((k + 1) * W1);
  fwd[0] = 1;
  for (let i = 0; i < L; i++) fwd[i + 1] = line[i] !== F ? fwd[i] * (1 - w[i]) : 0;
  for (let j = 1; j <= k; j++) {
    const len = clue[j - 1];
    for (let i = 1; i <= L; i++) {
      let n = 0;
      if (line[i - 1] !== F) n += fwd[j * W1 + i - 1] * (1 - w[i - 1]);
      const s = i - len;
      if (s >= 0 && noE(s, i)) {
        const pw = pre[i] / pre[s];
        if (j === 1) n += fwd[s] * pw;
        else if (s >= 1 && line[s - 1] !== F) n += fwd[(j - 1) * W1 + s - 1] * (1 - w[s - 1]) * pw;
      }
      fwd[j * W1 + i] = n;
    }
  }
  const total = fwd[k * W1 + L];
  if (total === 0 || !isFinite(total)) return null;
  const W2 = L + 2, bwd = new Float64Array((k + 1) * W2);
  bwd[k * W2 + L] = 1;
  for (let i = L - 1; i >= 0; i--) bwd[k * W2 + i] = line[i] !== F ? bwd[k * W2 + i + 1] * (1 - w[i]) : 0;
  for (let j = k - 1; j >= 0; j--) {
    const len = clue[j];
    for (let i = L - 1; i >= 0; i--) {
      let n = 0;
      if (line[i] !== F) n += bwd[j * W2 + i + 1] * (1 - w[i]);
      const e = i + len;
      if (e <= L && noE(i, e)) {
        const pw = pre[e] / pre[i];
        if (j === k - 1) n += bwd[k * W2 + e] * pw;
        else if (e < L && line[e] !== F) n += bwd[(j + 1) * W2 + e + 1] * (1 - w[e]) * pw;
      }
      bwd[j * W2 + i] = n;
    }
  }
  const marg = new Float64Array(L);
  for (let j = 0; j < k; j++) {
    const len = clue[j];
    for (let s = 0; s + len <= L; s++) {
      if (!noE(s, s + len)) continue;
      const e = s + len, pw = pre[e] / pre[s];
      const left = j === 0 ? fwd[s] : s >= 1 && line[s - 1] !== F ? fwd[j * W1 + s - 1] * (1 - w[s - 1]) : 0;
      if (!left) continue;
      const right = j === k - 1 ? bwd[k * W2 + e] : e < L && line[e] !== F ? bwd[(j + 1) * W2 + e + 1] * (1 - w[e]) : 0;
      if (!right) continue;
      const m = (left * right * pw) / total;
      for (let c = s; c < e; c++) marg[c] += m;
    }
  }
  return marg;
}

// Probing on grid (in place): each unknown cell tried both ways; contradictions rule values out.
function probe(puz, grid, budget) {
  const { width: W, height: H } = puz;
  let work = 0;
  const trial = (cell, value) => {
    const g = grid.slice();
    g[cell] = value;
    const r = lineSolve(puz, g);
    work += r.work;
    return { grid: g, status: r.status };
  };
  let r = lineSolve(puz, grid);
  work += r.work;
  if (r.status !== 'stuck' || work > budget) return { status: r.status, work };
  for (let moved = true; moved;) {
    moved = false;
    for (let cell = 0; cell < grid.length; cell++) {
      if (grid[cell] !== U) continue;
      const a = trial(cell, F);
      if (a.status === 'solved') { grid.set(a.grid); return { status: 'solved', work }; }
      const b = trial(cell, E);
      if (work > budget) return { status: 'stuck', work };
      if (b.status === 'solved' && a.status === 'contradiction') { grid.set(b.grid); return { status: 'solved', work }; }
      if (a.status === 'contradiction' && b.status === 'contradiction') return { status: 'contradiction', work };
      let changed = false;
      if (a.status === 'contradiction') { grid.set(b.grid); changed = true; }
      else if (b.status === 'contradiction') { grid.set(a.grid); changed = true; }
      else {
        for (let i = 0; i < grid.length; i++) {
          if (grid[i] === U && a.grid[i] !== U && a.grid[i] === b.grid[i]) { grid[i] = a.grid[i]; changed = true; }
        }
        if (changed) {
          const rr = lineSolve(puz, grid);
          work += rr.work;
          if (rr.status !== 'stuck') return { status: rr.status, work };
        }
      }
      if (changed) moved = true;
    }
  }
  return { status: 'stuck', work };
}

// Enumerate placements of clue in line (consistent with known cells); stop after CAP+1.
function enumPlacements(line, clue, CAP) {
  const L = line.length, out = [];
  const cur = new Int8Array(L);
  (function rec(j, i) {
    if (out.length > CAP) return;
    if (j === clue.length) {
      for (let t = i; t < L; t++) if (line[t] === F) return;
      out.push(cur.slice());
      return;
    }
    const len = clue[j];
    for (let s = i; s + len <= L; s++) {
      if (out.length > CAP) return;
      if (s > i && line[s - 1] === F) break;
      let ok = true;
      for (let t = i; t < s; t++) if (line[t] === F) { ok = false; break; }
      if (!ok) break;
      for (let t = s; t < s + len; t++) if (line[t] === E) { ok = false; break; }
      if (!ok) continue;
      if (s + len < L && line[s + len] === F) continue;
      cur.fill(1, s, s + len);
      rec(j + 1, s + len + 1);
      cur.fill(0, s, s + len);
      if (line[s] === F) break;
    }
  })(0, 0);
  return out;
}

function solvePuzzle(puz, budget) {
  const { width: W, height: H } = puz;
  const grid = new Int8Array(W * H);
  const R = new Float64Array(W * H).fill(0.5);
  const C = new Float64Array(W * H).fill(0.5);
  let myWork = 0;
  const ls = () => { const r = lineSolve(puz, grid); myWork += r.work; WORK += r.work; return r.status; };
  let belief = null;
  if (ls() === 'solved') return grid;
  const base = grid.slice();
  // BP rounds with threshold escalation; probe-verify each attempt.
  for (const TH of [0.998, 0.9999, 0.99999]) {
    grid.set(base);
    R.fill(0.5); C.fill(0.5);
    let ok = true;
    for (let round = 0; round < 2; round++) {
      // cavity BP: rows use column messages as weights, then columns use row messages
      const wrow = new Float64Array(Math.max(W, H));
      const line = new Int8Array(Math.max(W, H));
      for (let bp = 0; bp < (round === 0 ? 30 : 10); bp++) {
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) { line[x] = grid[y * W + x]; wrow[x] = Math.min(0.999, Math.max(0.001, C[y * W + x])); }
          const m = weightedMarginals(line.subarray(0, W), puz.rows[y], wrow.subarray(0, W));
          if (!m) { ok = false; break; }
          for (let x = 0; x < W; x++) {
            const w = wrow[x], mf = m[x] / w, me = (1 - m[x]) / (1 - w);
            R[y * W + x] = 0.5 * R[y * W + x] + 0.5 * (mf / (mf + me));
          }
        }
        if (!ok) break;
        for (let x = 0; x < W; x++) {
          for (let y = 0; y < H; y++) { line[y] = grid[y * W + x]; wrow[y] = Math.min(0.999, Math.max(0.001, R[y * W + x])); }
          const m = weightedMarginals(line.subarray(0, H), puz.cols[x], wrow.subarray(0, H));
          if (!m) { ok = false; break; }
          for (let y = 0; y < H; y++) {
            const w = wrow[y], mf = m[y] / w, me = (1 - m[y]) / (1 - w);
            C[y * W + x] = 0.5 * C[y * W + x] + 0.5 * (mf / (mf + me));
          }
        }
        if (!ok) break;
      }
      if (!ok) break;
      belief = new Float64Array(W * H);
      for (let i = 0; i < W * H; i++) {
        const a = R[i] * C[i], b = (1 - R[i]) * (1 - C[i]);
        belief[i] = a + b === 0 ? 0.5 : a / (a + b);
      }
      const extremes = [];
      for (let i = 0; i < grid.length; i++) {
        if (grid[i] !== U) continue;
        const b = belief[i];
        if (b >= TH) extremes.push([i, F, b]);
        else if (b <= 1 - TH) extremes.push([i, E, 1 - b]);
      }
      if (extremes.length === 0) break;
      extremes.sort((a, b) => b[2] - a[2]);
      for (let s = 0; s < extremes.length; s += 64) {
        const group = extremes.slice(s, s + 64);
        const snap = grid.slice();
        for (const [i, v] of group) if (grid[i] === U) grid[i] = v;
        let st = ls();
        if (st === 'solved') return grid;
        if (st === 'contradiction') {
          grid.set(snap);
          for (const [i, v] of group) {
            if (grid[i] !== U) continue;
            const snap2 = grid.slice();
            grid[i] = v;
            const st2 = ls();
            if (st2 === 'contradiction') grid.set(snap2);
            else if (st2 === 'solved') return grid;
          }
        }
        if (myWork > budget) { ok = false; break; }
      }
      if (!ok) break;
      if (ls() === 'solved') return grid;
    }
    if (!ok) continue;
    const trial = grid.slice();
    const pr = probe(puz, trial, budget - myWork);
    myWork += pr.work; WORK += pr.work;
    if (pr.status === 'solved') return trial;
    if (pr.status === 'contradiction') continue; // poisoned attempt: escalate threshold
    grid.set(trial);
    if (ls() === 'solved') return grid;
    break; // verified clean grid: go to DFS finisher
  }
  if (myWork > budget) return grid;
  // DFS finisher: branch on the line with fewest placements, BP-ordered.
  let nodes = 0;
  const getLine = (isRow, idx) => {
    const n = isRow ? W : H, line = new Int8Array(n);
    for (let t = 0; t < n; t++) line[t] = isRow ? grid[idx * W + t] : grid[t * W + idx];
    return line;
  };
  const setLine = (isRow, idx, vals) => {
    for (let t = 0; t < vals.length; t++) grid[isRow ? idx * W + t : t * W + idx] = vals[t] ? F : E;
  };
  const dfs = () => {
    if (++nodes > 3000 || myWork > budget) return null;
    const st = ls();
    if (st === 'solved') return grid.slice();
    if (st === 'contradiction') return null;
    const cands = [];
    for (let y = 0; y < H; y++) {
      const line = getLine(true, y);
      let n = 0, first = -1;
      for (let t = 0; t < W; t++) if (line[t] === U) { n++; if (first < 0) first = t; }
      if (n) cands.push({ row: true, idx: y, n, first, line });
    }
    for (let x = 0; x < W; x++) {
      const line = getLine(false, x);
      let n = 0, first = -1;
      for (let t = 0; t < H; t++) if (line[t] === U) { n++; if (first < 0) first = t; }
      if (n) cands.push({ row: false, idx: x, n, first, line });
    }
    cands.sort((a, b) => a.n - b.n);
    for (const c of cands.slice(0, 10)) {
      const clue = c.row ? puz.rows[c.idx] : puz.cols[c.idx];
      const pls = enumPlacements(c.line, clue, 64);
      if (pls.length < 2 || pls.length > 64) continue;
      if (belief) {
        const sc = (pl) => {
          let s = 0;
          for (let t = 0; t < pl.length; t++) {
            const cell = c.row ? c.idx * W + t : t * W + c.idx;
            const b = Math.min(0.999, Math.max(0.001, belief[cell]));
            s += pl[t] ? Math.log(b) : Math.log(1 - b);
          }
          return s;
        };
        pls.sort((a, b) => sc(b) - sc(a));
      }
      const snap = grid.slice();
      for (const pl of pls) {
        grid.set(snap);
        setLine(c.row, c.idx, pl);
        const s = dfs();
        if (s) return s;
        if (myWork > budget || nodes > 3000) { grid.set(snap); return null; }
      }
      grid.set(snap);
      return null;
    }
    if (!cands.length) return null;
    let cell = -1;
    if (belief) {
      let bestD = -1;
      for (const cc of cands) {
        const idx = cc.row ? cc.idx * W + cc.first : cc.first * W + cc.idx;
        const d = Math.abs(belief[idx] - 0.5);
        if (d > bestD) { bestD = d; cell = idx; }
      }
    }
    if (cell < 0) {
      const c = cands[0];
      cell = c.row ? c.idx * W + c.first : c.first * W + c.idx;
    }
    const snap = grid.slice();
    const cb = belief ? belief[cell] : 0.5;
    for (const v of cb >= 0.5 ? [F, E] : [E, F]) {
      grid.set(snap);
      grid[cell] = v;
      const s = dfs();
      if (s) return s;
      if (myWork > budget || nodes > 3000) { grid.set(snap); return null; }
    }
    grid.set(snap);
    return null;
  };
  return dfs() ?? grid;
}

for (const id of readdirSync(I).sort()) {
  const lines = readFileSync(join(I, id, 'puzzle.txt'), 'utf8').trim().split('\n');
  const [width, height] = lines[0].split(' ').map(Number);
  const clue = (l) => (l.trim() === '0' ? [] : l.trim().split(/\s+/).map(Number));
  const rows = lines.slice(1, 1 + height).map(clue);
  const cols = lines.slice(1 + height, 1 + height + width).map(clue);
  const puz = { width, height, rows, cols };
  const remain = TOTAL_WORK - WORK;
  const budget = Math.max(50000, Math.min(600000, remain));
  const sol = solvePuzzle(puz, budget);
  const out = [];
  for (let y = 0; y < height; y++) {
    let row = '';
    for (let x = 0; x < width; x++) row += sol[y * width + x] === F ? '#' : '.';
    out.push(row);
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), out.join('\n') + '\n');
}
