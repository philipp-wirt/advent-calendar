// Türchen 13: Ein gelber Suzuki Jimny pflügt nachts durch ein verschneites Feld, wirbelt Schnee in alle
// Richtungen und schreibt dabei "LOHNE" in den Schnee. Sterne, Mond und Tannen rund ums Feld.
(() => {
  const { hash } = ASCII;
  const LOOP = 42;
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;

  // ---------- Buchstaben als Fahrspuren (x nach rechts, y = 1 hinten / 0 vorne) ----------
  const ell = (cx, cy, rx, ry, a0, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  const LET = {
    L: [[[0, 1], [0, 0], [0.75, 0]]],
    O: [ell(0.4, 0.5, 0.4, 0.5, Math.PI / 2)],
    H: [[[0, 1], [0, 0]], [[0, 0.5], [0.8, 0.5]], [[0.8, 1], [0.8, 0]]],
    N: [[[0, 0], [0, 1], [0.8, 0], [0.8, 1]]],
    E: [[[0.8, 1], [0, 1], [0, 0], [0.8, 0]], [[0, 0.5], [0.6, 0.5]]],
  };
  // Ebene: X in [-1, 1], Z = Tiefe (0 vorne, 1 hinten)
  const LW = 0.32, GAP = 0.06, Z0 = 0.13, Z1 = 0.6;
  const strokes = [];
  [..."LOHNE"].forEach((c, i) => {
    const x0 = -0.92 + i * (LW + GAP);
    for (const st of LET[c]) strokes.push(st.map(([x, y]) => [x0 + x * LW, Z0 + y * (Z1 - Z0)]));
  });
  // ganze Route: Einfahrt, Striche (tief), Verbindungen (flach), Ausfahrt
  const route = [];                                                     // [X, Z, deep]
  const push = (p, deep) => { const last = route[route.length - 1]; if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 1e-4) route.push([p[0], p[1], deep]); };
  push([-1.6, 0.75], 0);
  for (const st of strokes) { push(st[0], 0); st.forEach(p => push(p, 1)); }
  push([1.1, 0.12], 0); push([1.7, 0.4], 0);
  // fein abtasten, Bogenlänge
  const S = [];
  for (let i = 1; i < route.length; i++) {
    const [ax, az] = route[i - 1], [bx, bz, deep] = route[i], n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.004));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) S.push({ X: lerp(ax, bx, k / n), Z: lerp(az, bz, k / n), deep: k === 0 ? 0 : deep });
  }
  let acc = 0; S.forEach((p, i) => { if (i) acc += Math.hypot(p.X - S[i - 1].X, (p.Z - S[i - 1].Z) * 1.6); p.s = acc; });
  const TOTAL = acc, T0 = 1.5, T1 = 33;
  const at = s => { let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m].s < s) lo = m; else hi = m; } return lo; };

  registerDay(13, {
    cols: 160, rows: 90, vary: true,
    caption: "Türchen 13",
    frame(g, T) {
      const { clamp } = ASCII, { hsl } = ASCII.S3;
      const W = g.cols, R = g.rows, t = T % LOOP, HOR = 30;
      const proj = (X, Z) => { const s = 1 / (1 + Z * 0.45); return [W / 2 + X * 72 * s, HOR + 4 + 56 * (1 - Z)]; };
      const sAt = tt => clamp((tt - T0) / (T1 - T0)) * TOTAL;
      const idx = at(sAt(t)), car = S[idx];
      const [cxs, cys] = proj(car.X, car.Z);
      // Blickrichtung (über ein kurzes Fenster gemittelt, damit nichts flackert)
      let hx = 0; for (let i = 1; i <= 10; i++) { const a = S[at(sAt(t - i * 0.08))], b = S[at(sAt(t + i * 0.08))]; hx += proj(b.X, b.Z)[0] - proj(a.X, a.Z)[0]; }
      const face = hx >= 0 ? 1 : -1;
      const nb = S[at(sAt(t + 0.25))], pb = proj(nb.X, nb.Z), hdx = pb[0] - cxs, hdy = pb[1] - cys, hl = Math.hypot(hdx, hdy) || 1;
      const moving = t > T0 - 0.5 && t < T1 + 0.5;
      const glow = smooth(33.5, 35.5, t) * (1 - smooth(38.5, 40.5, t));
      const trackFade = 1 - smooth(38.5, 41.5, t);

      // ---------- Himmel ----------
      for (let y = 0; y < HOR; y++) for (let x = 0; x < W; x++) {
        const n = hash(x, y, 2), mw = Math.exp(-(((y - 6 - x * 0.12) ** 2) / 30));    // Milchstraße
        if (n > 0.985) { const tw = 0.5 + 0.5 * Math.sin(T * (1 + n * 3) + x); g.set(x, y, tw > 0.8 ? "*" : "·", `rgba(225,232,255,${0.35 + tw * 0.6})`, -100); }
        else if (n < 0.05 + mw * 0.25) g.set(x, y, n < 0.02 ? ":" : ".", hsl(235 + mw * 30, 40, 14 + y / HOR * 10 + mw * 22), -110);
      }
      ASCII.disc(g, 128, 8, 4, 2.6, (dx, dy) => [Math.hypot(dx - 0.45, dy + 0.1) < 0.7 ? null : "@", hsl(50, 60, 85)], -95);
      for (let i = 0; i < 40; i++) { const a = hash(i, 1, 3) * 6.28, r = 5 + hash(i, 2, 3) * 4; g.set(128 + Math.cos(a) * r / 0.6, 8 + Math.sin(a) * r * 0.6, "·", "rgba(255,250,210,.25)", -96); }
      // Sternschnuppe
      const sp = ((T + 6) % 15) / 1.2;
      if (sp < 1) for (let k = 0; k < 12; k++) { const q = sp - k * 0.02; g.set(30 + q * 60, 3 + q * 12, k ? "·" : "*", `rgba(255,255,255,${1 - k / 12})`, -90); }

      // ---------- Tannen ringsum ----------
      const fir = (cx, base, h, z, light = 0) => {
        for (let r = 0; r <= h; r++) {
          const w = r * 0.42 * (0.7 + 0.3 * ((r % 3) / 3));
          for (let k = -Math.floor(w); k <= Math.floor(w); k++) {
            const snow = (r % 3 === 0 && Math.abs(k) > w - 2.5) || hash(cx + k, r, 8) > 0.9;
            g.set(cx + k, base - h + r, snow ? "^" : k < 0 ? "/" : k > 0 ? "\\" : "|", snow ? hsl(210, 30, 88) : hsl(150, 40, 20 + light * 6 + (k < 0 ? 7 : 0)), z);
          }
        }
        g.set(cx, base + 1, "|", hsl(25, 40, 22), z);
      };
      for (let i = 0; i < 46; i++) {                                       // Waldrand am Horizont
        const x = (i + hash(i, 1, 40) * 0.8) * (W / 46), h = 6 + Math.round(hash(i, 2, 40) * 7);
        fir(Math.round(x), HOR + 2 + Math.round(hash(i, 3, 40) * 2), h, -60 + hash(i, 4, 40));
      }
      for (let y = HOR - 3; y < HOR + 4; y++) for (let x = 0; x < W; x++) if (hash(x, y, 41) > 0.5) g.set(x, y, hash(x, y, 42) > 0.5 ? "#" : "%", hsl(155, 30, 9), -70);
      fir(5, 50, 22, 20, 1); fir(15, 44, 14, 19); fir(155, 52, 24, 20, 1); fir(145, 45, 13, 19); fir(4, 88, 16, 50, 1); fir(156, 89, 17, 50, 1);

      // ---------- verschneites Feld mit Scheinwerferkegel ----------
      const lightAt = (x, y) => {
        if (!moving) return 0;
        const dx = x - (cxs + face * 6), dy = (y - cys + 1) * 1.8, d = Math.hypot(dx, dy);
        if (d < 1 || d > 34) return 0;
        const c = (dx * hdx + dy * 1.8 * hdy / 1.8) / (d * hl);
        return clamp((c - 0.82) / 0.18) * (1 - d / 34);
      };
      for (let y = HOR + 1; y < R; y++) for (let x = 0; x < W; x++) {
        const n = hash(x, y, 12), dep = (y - HOR) / (R - HOR), L = lightAt(x, y);
        const spark = hash(x, y, Math.floor(T * 3)) > 0.995 - L * 0.03;
        g.set(x, y, spark ? "*" : n > 0.7 ? "+" : n > 0.35 ? ":" : "-", spark ? "#ffffff" : hsl(212 - L * 160, 30 - L * 5, 56 + dep * 22 + L * 22), -50);
      }

      // ---------- Spur: tiefe Furche mit aufgeworfenem Schneewall ----------
      const sNow = sAt(t);
      for (let i = 0; i < S.length && S[i].s <= sNow; i += 3) {
        const p = S[i]; if (!p.deep && p.X > -1.2 && p.X < 1.2) {           // flache Verbindungsspur
          const [x, y] = proj(p.X, p.Z); if (i % 9 === 0) g.set(x, y, "·", `rgba(150,170,200,${0.5 * trackFade})`, -40);
          continue;
        }
        if (!p.deep) continue;
        const [x, y] = proj(p.X, p.Z), sc = 1 / (1 + p.Z * 0.6);
        const rw = 2.4 * sc + 0.6, rh = 1.1 * sc + 0.3;
        for (let dy = -Math.ceil(rh + 1); dy <= Math.ceil(rh + 1); dy++) for (let dx = -Math.ceil(rw + 1.6); dx <= Math.ceil(rw + 1.6); dx++) {
          const e = Math.hypot(dx / (rw + 1.4), dy / (rh + 0.9));
          if (e > 1) continue;
          const inner = Math.hypot(dx / rw, dy / rh) < 0.85;
          const gl = glow * (0.6 + 0.4 * Math.sin(T * 3 + i * 0.05));
          if (inner) g.set(x + dx, y + dy, hash(x + dx, y + dy, 13) > 0.5 ? "=" : "-", gl > 0 ? hsl(45, 95, 30 + gl * 35) : hsl(218, 35, 28 + 10 * (1 - trackFade) + 30 * (1 - trackFade)), -30 + (1 - trackFade) * -40);
          else g.set(x + dx, y + dy, hash(x + dx, y + dy, 14) > 0.5 ? "@" : "%", gl > 0 ? hsl(48, 90, 60 + gl * 30) : hsl(210, 25, 90), -31 + (1 - trackFade) * -40);
        }
      }

      // ---------- Schneefontänen ----------
      const plowing = s => S[at(s)].deep && s < TOTAL;
      for (let i = 0; i < 420; i++) {
        const life = 0.7 + hash(i, 1, 60) * 0.7, age = ((T * 1.0 + hash(i, 2, 60) * 7) % life);
        const tb = t - age; if (tb < T0 || tb > T1) continue;
        const sb = sAt(tb); if (!plowing(sb) && hash(i, 3, 60) > 0.25) continue;
        const pb2 = S[at(sb)], [bx, by] = proj(pb2.X, pb2.Z), nx = S[at(sb + 0.02)], [qx, qy] = proj(nx.X, nx.Z);
        const vx0 = qx - bx, vy0 = qy - by, vl = Math.hypot(vx0, vy0) || 1;
        const side = hash(i, 4, 60) > 0.5 ? 1 : -1, kind = hash(i, 5, 60);
        // nach hinten, zur Seite und nach oben
        const back = 10 + hash(i, 6, 60) * 14, lat = (kind > 0.55 ? 14 : 5) * hash(i, 7, 60) * side;
        const vx = -vx0 / vl * back + (-vy0 / vl) * lat / 0.6, vy = -vy0 / vl * back * 0.5 + (vx0 / vl) * lat * 0.3 - (12 + hash(i, 8, 60) * 14);
        const x = bx - vx0 / vl * 8 + vx * age, y = by - 1 + vy * age + 22 * age * age;
        if (y > by + 1) continue;
        const a = 1 - age / life;
        g.set(x, y, a > 0.7 ? "@" : a > 0.4 ? "*" : hash(i, 9, 60) > 0.5 ? "°" : "·", `rgba(240,248,255,${0.25 + a * 0.75})`, 40 + a);
      }

      // ---------- Suzuki Jimny (Seitenansicht, kinetic yellow, schwarzes Dach) ----------
      if (moving) {
        const sc = 1.75 / (1 + car.Z * 0.5), bounce = Math.abs(Math.sin(T * 9)) * 0.3 * car.deep;
        const U = cxs * 0.6, base = cys + 1 - bounce;
        const LIME = l => hsl(68, 88, l), BLK = l => hsl(220, 8, l);
        const shape = (lx, ly) => {
          for (const wx of [-3.1, 3.1]) {                                                      // Räder
            const dx = lx - wx, dy = ly + 1.2, d = Math.hypot(dx, dy);
            if (d < 1.6) { const a = Math.atan2(dy, dx) - T * 9 * face; return d < 0.45 ? ["●", BLK(55)] : d < 0.95 ? [Math.sin(a * 5) > 0.2 ? "█" : "▒", BLK(Math.sin(a * 5) > 0.2 ? 34 : 18)] : ["█", BLK(8 + (Math.sin(a * 8) > 0.6 ? 7 : 0))]; }
            const fd = Math.hypot(dx / 2.15, (ly + 1.1) / 2.15);
            if (ly < -1.1 && fd < 1 && fd > 0.76) return ["█", BLK(16)];                      // Kotflügelverbreiterung
          }
          if (Math.hypot((lx + 5.75) / 0.55, (ly + 3.4) / 1.5) < 1) return ["█", BLK(12)];      // Reserverad
          if (Math.hypot((lx - 5.05) / 0.45, (ly + 3.0) / 0.45) < 1) return ["●", "#fffbe0"];   // Scheinwerfer
          if (Math.abs(lx + 5.1) < 0.3 && Math.abs(ly + 2.3) < 0.5) return ["▮", "#ff3b30"];    // Rücklicht
          if (Math.abs(lx) > 4.85 && Math.abs(lx) < 5.5 && ly > -2.5 && ly < -1.1) return ["█", BLK(18)];   // Stoßfänger
          if (ly > -7.4 && ly < -6.9 && lx > -4.2 && lx < 3.0) return [Math.abs(((lx + 4.2) % 2.4)) < 0.5 ? "┬" : "─", BLK(40)];   // Dachträger
          if (ly >= -6.9 && ly < -6.2 && lx > -4.7 && lx < 3.6 + (ly + 6.2) * 0.25) return ["█", BLK(14)];   // schwarzes Dach
          if (ly >= -6.2 && ly < -3.4 && lx > -4.7 && lx < 3.6 + (ly + 3.4) * 0.25) {          // Kabine
            const win = ly > -5.8 && ly < -3.9 && ((lx > -4.2 && lx < -1.3) || (lx > -0.8 && lx < 3.0 + (ly + 3.9) * 0.25));
            if (win) return ["▒", hsl(212, 45, 22 + (lx + ly * 0.6 > 0.5 && lx + ly * 0.6 < 1.2 ? 30 : 0))];
            return ["▓", LIME(60 + (ly < -5.8 ? 8 : 0))];
          }
          if (ly >= -3.9 && ly < -3.4 && lx > 3 && lx < 5) return ["▓", LIME(64)];                // Motorhaube
          if (ly >= -3.4 && ly < -1.1 && lx > -5 && lx < 5) {                                   // Karosserie unten
            if (Math.abs(lx - 0.3) < 0.18 || (Math.abs(lx + 4.5) < 0.12)) return ["│", LIME(34)];
            if (Math.abs(lx + 0.4) < 0.4 && Math.abs(ly + 3.0) < 0.2) return ["▬", BLK(25)];
            return ["▓", LIME(54 + (ly < -2.9 ? 6 : 0) - (ly > -1.6 ? 12 : 0))];
          }
          return null;
        };
        const x0 = Math.floor((U - 7 * sc) / 0.6), x1 = Math.ceil((U + 7 * sc) / 0.6), y0 = Math.floor(base - 7.6 * sc), y1 = Math.ceil(base + 0.6 * sc);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const r = shape(face * (x * 0.6 - U) / sc, (y - base) / sc);
          if (r) g.set(x, y, r[0], r[1], 60);
        }
        // Lichtstrahl der Scheinwerfer in der Luft
        for (let k = 2; k < 18; k++) g.set((U + face * (5.4 * sc + k * 0.9)) / 0.6, base - 3 * sc + k * 0.12, k % 2 ? "·" : "-", `rgba(255,250,215,${0.5 * (1 - k / 18)})`, 59);
      }

      // ---------- leichter Schneefall ----------
      for (let i = 0; i < 160; i++) {
        const dens = i < 60 ? 1 : smooth(37, 39, t) * (1 - smooth(LOOP - 1, LOOP, t));
        if (dens <= 0.01) continue;
        const y = (hash(i, 1, 30) * (R + 6) + T * (2 + hash(i, 2, 30) * 3)) % (R + 6) - 3;
        const x = (hash(i, 3, 30) * W + Math.sin(T * 0.7 + i) * 2.5) % W;
        g.set(x, y, hash(i, 4, 30) > 0.75 ? "*" : "·", `rgba(240,246,255,${0.8 * dens})`, 80);
      }
    },
  });
})();
