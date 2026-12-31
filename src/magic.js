// The spells: drawing circles, stretching portals, closing them, reaching through. No DOM, so it runs in Node for tests.
// Units: the screen is 2 high, centre 0,0, y up.
const hy = Math.hypot, d3 = (a, b) => hy(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function readHand(lm) {
  const palm = Math.max(1e-4, d3(lm[0], lm[9]), d3(lm[5], lm[17]) * 1.25), bend = (t, p) => d3(lm[t], lm[0]) / Math.max(1e-4, d3(lm[p], lm[0])), b = [bend(8, 6), bend(12, 10), bend(16, 14), bend(20, 18)], gap = d3(lm[4], lm[8]) / palm, fist = b.every(v => v < 1);
  // one finger or two fingers up both draw
  return { palm, gap, fist, point: !fist && b[0] > 1.08 && b[2] < 1.06 && b[3] < 1.06 && gap > 0.45, open: b.filter(v => v > 1.1).length >= 3, x: (lm[0].x + lm[9].x) / 2, y: (lm[0].y + lm[9].y) / 2, tip: { x: lm[8].x, y: lm[8].y }, grip: { x: (lm[4].x + lm[8].x) / 2, y: (lm[4].y + lm[8].y) / 2 }, far: { x: lm[12].x, y: lm[12].y }, wrist: { x: lm[0].x, y: lm[0].y } };
}
// Is the newest end of this trail a closed, roughly round loop? Returns { x, y, r, dir } or null.
export function findCircle(trail) {
  const n = trail.length; if (n < 8) return null; const e = trail[n - 1];
  for (let i = n - 8; i >= 0; i--) { let len = 0, x = 0, y = 0; for (let k = i + 1; k < n; k++) { const a = trail[k - 1], b = trail[k], l = hy(b.x - a.x, b.y - a.y); len += l; x += (a.x + b.x) / 2 * l; y += (a.y + b.y) / 2 * l; } if (len < 0.8) continue; x /= len; y /= len;
    let turn = 0, m = 0, m2 = 0; for (let k = i + 1; k < n; k++) { const a = trail[k - 1], b = trail[k], l = hy(b.x - a.x, b.y - a.y), r = hy((a.x + b.x) / 2 - x, (a.y + b.y) / 2 - y); m += r * l; m2 += r * r * l; turn += Math.atan2((a.x - x) * (b.y - y) - (a.y - y) * (b.x - x), (a.x - x) * (b.x - x) + (a.y - y) * (b.y - y)); } const r = m / len, wob = Math.sqrt(Math.max(0, m2 / len - r * r)) / r;
    if (Math.abs(turn) > 5.5 && Math.abs(turn) < 8.5 && r > 0.13 && wob < 0.27 && hy(trail[i].x - e.x, trail[i].y - e.y) < r * 0.75 && len < r * 9.5) return { x, y, r, dir: Math.sign(turn) }; }
  return null;
}
const MAX = 2, FILL = 3.4;
export class Magic {
  constructor(worlds = 5) { this.worlds = worlds; this.world = 0; this.next = 0; this.swap = 0; this.where = 0; this.portals = []; this.hands = new Map(); this.trails = new Map(); this.t = 0; this.events = []; this.squeeze = 0; this.pull = null; this.aspect = 16 / 9; this.uid = 1; this.quiet = 0; }
  emit(type, o) { this.events.push({ type, ...o }); }
  open(c) {
    const over = this.portals.find(p => !p.dying && hy(p.x - c.x, p.y - c.y) < p.goal * 0.75); if (over) { this.cycle(); this.emit('retrace', over); return over; }
    const live = this.portals.filter(p => !p.dying); if (live.length >= MAX) this.kill(live[0]);
    const p = { id: this.uid++, x: c.x, y: c.y, r: c.r * 0.12, v: 0, goal: clamp(c.r, 0.2, 0.85), age: 0, dying: false, dir: c.dir || 1 }; this.portals.push(p); this.emit('open', p); return p;
  }
  cycle() { if (this.swap > 0) return; this.next = (this.world + 1) % this.worlds; this.swap = 1; this.swapped = false; this.emit('swap'); }
  kill(p) { if (!p.dying) { p.dying = true; this.emit('close', p); } }
  closeAll() { const live = this.portals.filter(p => !p.dying); if (live.length) live.forEach(p => this.kill(p)); else if (this.where) this.leave(); }
  leave() { this.portals = []; const p = this.open({ x: 0, y: 0, r: 0.4, dir: 1 }); this.stepThrough(p); }
  stepThrough(p) { if (p.filling) return; p.filling = true; for (const o of this.portals) if (o !== p) this.kill(o); this.emit('travel', p); }
  near(x, y) { let b = null, bd = 1e9; for (const p of this.portals) { if (p.dying || p.filling) continue; const d = hy(p.x - x, p.y - y) - p.goal; if (d < bd) { bd = d; b = p; } } return bd < 0.45 ? b : null; }
  stroke(id, x, y) { let T = this.trails.get(id); if (!T) this.trails.set(id, T = { pts: [], seen: 0 }); T.seen = this.t; const l = T.pts[T.pts.length - 1]; if (l && hy(x - l.x, y - l.y) < 0.012) return; if (l && hy(x - l.x, y - l.y) > 0.75) T.pts = []; T.pts.push({ x, y, t: this.t }); T.pts = T.pts.filter(q => q.t > this.t - 3.5); if (this.quiet > 0) return; const c = findCircle(T.pts); if (c) { this.trails.delete(id); this.quiet = 0.7; this.open(c); } }
  update(dt, list, fresh = true) {
    this.t += dt; this.quiet -= dt; if (fresh) this.track(list);
    for (const [id, T] of this.trails) if (T.seen < this.t - 0.45) this.trails.delete(id);
    // fists: hold to close
    const f = [...this.hands.values()].some(h => h.fistT > 0.15) && !this.pull && (this.portals.some(p => !p.dying && !p.filling) || (this.where && !this.portals.length)); this.squeeze = f ? Math.min(1, this.squeeze + dt / 0.7) : Math.max(0, this.squeeze - dt * 3); if (this.squeeze >= 1) { this.squeeze = 0; for (const h of this.hands.values()) h.fistT = -1.5; this.closeAll(); }
    if (this.swap > 0) { this.swap -= dt / 0.9; if (this.swap < 0.5 && !this.swapped) { this.swapped = true; this.world = this.next; } if (this.swap < 0) this.swap = 0; }
    for (const p of this.portals) { p.age += dt; if (p.dying) p.r -= dt * (0.5 + p.r * 5); else if (p.filling) { p.v = Math.max(p.v, 0) + dt * 5; p.r += p.v * dt; p.x *= Math.exp(-dt * 3); p.y *= Math.exp(-dt * 3); } else { const want = p.goal * (1 - 0.45 * this.squeeze); p.v += ((want - p.r) * 170 - p.v * 15) * dt; p.r += p.v * dt; } }
    const full = this.portals.find(p => p.filling && p.r > FILL * Math.max(1, this.aspect / 1.78)); if (full) { this.portals = []; this.where ^= 1; this.emit('arrive', { where: this.where }); }
    this.portals = this.portals.filter(p => p.r > 0.01);
  }
  track(list) {
    const now = new Map(); for (const { id, lm } of list) { const h = readHand(lm), o = this.hands.get(id), step = o ? this.t - o.t : 0; h.t = this.t; h.fistT = h.fist ? (o ? o.fistT : 0) + step : o && o.fistT < 0 ? Math.min(0, o.fistT + step) : 0; h.pinch = !h.fist && h.gap < (o && o.pinch ? 0.52 : 0.32); h.pointT = h.point && !h.pinch ? this.t : o ? o.pointT : -9;
      // a flicker of the pose does not break the line
      if (!h.pinch && !h.fist && !h.open && this.t - h.pointT < 0.25) this.stroke(id, h.tip.x, h.tip.y); now.set(id, h); }
    this.hands = now; const P = [...now.values()].filter(h => h.pinch); // both hands pinching: pull the portal bigger, or squeeze it smaller
    if (P.length === 2) { const gap = Math.max(0.05, hy(P[0].grip.x - P[1].grip.x, P[0].grip.y - P[1].grip.y)), x = (P[0].grip.x + P[1].grip.x) / 2, y = (P[0].grip.y + P[1].grip.y) / 2; if (!this.pull) { const p = this.near(x, y); if (p) { this.pull = { p, gap, r: p.goal, dx: p.x - x, dy: p.y - y }; this.emit('grab', p); } }
      const u = this.pull; if (u && this.portals.includes(u.p) && !u.p.dying && !u.p.filling) { u.lost = 0; const g = u.r * gap / u.gap; u.p.goal = clamp(g, 0.1, 1.3); u.p.x = x + u.dx * gap / u.gap; u.p.y = y + u.dy * gap / u.gap; if (g > 0.95 && g > u.r * 1.25) { this.stepThrough(u.p); this.pull = null; } } else this.pull = null;
    } else if (this.pull && (this.pull.lost = (this.pull.lost || 0) + 1) > 6) { if (this.pull.p.goal < 0.15) this.kill(this.pull.p); this.pull = null; }
  }
  // Hands inside one of two linked portals come out of the other: where each arm goes in, and where it comes out.
  reach() { const live = this.portals.filter(p => !p.dying && !p.filling && p.age > 0.5), out = []; for (const h of this.hands.values()) { if (h.pinch || h.point || h.fist || this.pull) continue; const p = live.find(p => hy(h.far.x - p.x, h.far.y - p.y) < p.r * 0.8 && hy(h.x - p.x, h.y - p.y) < p.r * 1.05); if (!p) continue; const o = live.find(q => q !== p), l = hy(h.far.x - h.wrist.x, h.far.y - h.wrist.y) || 1; const dir = { x: (h.far.x - h.wrist.x) / l, y: (h.far.y - h.wrist.y) / l }, rr = p.r * 0.86;
      const fx = h.far.x - p.x, fy = h.far.y - p.y, b = fx * dir.x + fy * dir.y, s = b + Math.sqrt(Math.max(0, b * b - (fx * fx + fy * fy - rr * rr))); // walk back along the arm to the rim
      out.push({ h, from: p, to: o || null, dir, entry: { x: h.far.x - dir.x * s, y: h.far.y - dir.y * s }, len: s }); } return out; }
}
