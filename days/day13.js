// Türchen 13: Ein gelber Suzuki Jimny (3D) pflügt nachts durch ein verschneites Feld, wirbelt Schnee auf und
// schreibt "LOHNE" in den Schnee. Die Kamera folgt dem Auto, am Ende fährt sie hoch und zeigt das ganze Wort.
(() => {
  const { hash } = ASCII;
  const LOOP = 46;
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;

  // ---------- Route: Buchstaben als Fahrspuren auf dem Boden (Welt: X rechts, Z nach vorne, Y oben) ----------
  const ell = (cx, cy, rx, ry, a0, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  const LET = {
    L: [[[0, 1], [0, 0], [0.8, 0]]],
    O: [ell(0.5, 0.5, 0.5, 0.5, Math.PI / 2)],
    H: [[[0, 1], [0, 0]], [[0, 0.5], [1, 0.5]], [[1, 1], [1, 0]]],
    N: [[[0, 0], [0, 1], [1, 0], [1, 1]]],
    E: [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.5], [0.75, 0.5]]],
  };
  const LW = 5, LH = 7, GAP = 1.8, X0 = -(5 * LW + 4 * GAP) / 2;
  const route = [];
  const push = (x, z, deep) => { const l = route[route.length - 1]; if (!l || Math.hypot(x - l[0], z - l[1]) > 1e-3) route.push([x, z, deep]); };
  push(-34, -9, 0);
  [..."LOHNE"].forEach((c, i) => LET[c].forEach(st => {
    const P = st.map(([u, v]) => [X0 + i * (LW + GAP) + u * LW, LH / 2 - v * LH]);
    push(P[0][0], P[0][1], 0); P.forEach(([x, z]) => push(x, z, 1));
  }));
  push(26, 8, 0); push(40, 4, 0);
  // fein abtasten (alle 5 cm) mit Bogenlänge
  const S = [];
  for (let i = 1; i < route.length; i++) {
    const [ax, az] = route[i - 1], [bx, bz, deep] = route[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.05));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) S.push({ x: lerp(ax, bx, k / n), z: lerp(az, bz, k / n), deep: k === 0 ? 0 : deep });
  }
  let acc = 0; S.forEach((p, i) => { if (i) acc += Math.hypot(p.x - S[i - 1].x, p.z - S[i - 1].z); p.s = acc; });
  const TOTAL = acc;
  const idxAt = s => { let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m].s < s) lo = m; else hi = m; } return lo; };
  const posAt = s => S[idxAt(Math.max(0, Math.min(TOTAL, s)))];
  // geglättete Fahrtrichtung (über ±1,3 m), damit das Auto in Kurven sauber einlenkt
  const headAt = s => { const a = posAt(s - 1.3), b = posAt(s + 1.3); return Math.atan2(b.z - a.z, b.x - a.x); };

  // ---------- Spur-Raster: bei welcher Bogenlänge wurde eine Bodenstelle gepflügt ----------
  const GX0 = -30, GZ0 = -14, RES = 0.1, GW = 600, GH = 280;
  const IN = new Float32Array(GW * GH).fill(1e9), OUT = new Float32Array(GW * GH).fill(1e9);
  for (let i = 0; i < S.length; i += 2) {
    const p = S[i]; if (!p.deep) continue;
    const ci = Math.round((p.x - GX0) / RES), cj = Math.round((p.z - GZ0) / RES);
    for (let dj = -15; dj <= 15; dj++) for (let di = -15; di <= 15; di++) {
      const d = Math.hypot(di, dj) * RES; if (d > 1.45) continue;
      const k = (cj + dj) * GW + ci + di; if (k < 0 || k >= IN.length) continue;
      if (d < 0.88) IN[k] = Math.min(IN[k], p.s); else OUT[k] = Math.min(OUT[k], p.s);
    }
  }

  // ---------- 3D-Modell des Jimny (lokal: x vorne, y oben, z seitlich; Maße in Metern) ----------
  const { box, tube, ellipsoid } = ASCII.S3;
  const LIME = { h: 68, s: 88, l: 55 }, BLACK = { h: 220, s: 8, l: 13 }, GLASS = { h: 210, s: 40, l: 22, glass: 1 }, GREY = { h: 220, s: 6, l: 48 };
  const BODY = [], WHEEL = [];
  const D = 26;
  box(BODY, [0, 0.78, 0], [1.76, 0.32, 0.8], (u, v, p) => (Math.abs(p[0] - 0.25) < 0.02 && Math.abs(p[2]) > 0.79 ? BLACK : LIME), { dens: D });
  box(BODY, [-0.42, 1.38, 0], [1.3, 0.28, 0.77], (u, v, p) => {
    const side = Math.abs(p[2]) > 0.765, front = p[0] > 0.87, back = p[0] < -1.71;
    if (side && p[1] > 1.18 && p[1] < 1.6 && ((p[0] > -1.6 && p[0] < -0.45) || (p[0] > -0.3 && p[0] < 0.75))) return GLASS;
    if (front && p[1] > 1.16 && p[1] < 1.62 && Math.abs(p[2]) < 0.7) return GLASS;
    if (back && p[1] > 1.2 && p[1] < 1.58 && Math.abs(p[2]) < 0.6) return GLASS;
    return LIME;
  }, { dens: D });
  box(BODY, [-0.42, 1.69, 0], [1.31, 0.03, 0.78], BLACK, { dens: D });                         // schwarzes Dach
  box(BODY, [1.32, 1.12, 0], [0.45, 0.03, 0.78], LIME, { dens: D });                           // Motorhaube
  for (const z of [-0.62, 0.62]) tube(BODY, [-1.6, 1.84, z], [0.7, 1.84, z], 0.025, 0.025, GREY, { dens: 22 });   // Dachträger
  for (const x of [-1.4, -0.5, 0.4]) tube(BODY, [x, 1.84, -0.62], [x, 1.84, 0.62], 0.02, 0.02, GREY, { dens: 22 });
  for (const x of [-1.5, 0.6]) for (const z of [-0.62, 0.62]) tube(BODY, [x, 1.72, z], [x, 1.84, z], 0.025, 0.025, GREY, { dens: 22 });
  box(BODY, [1.86, 0.5, 0], [0.1, 0.13, 0.82], BLACK, { dens: D }); box(BODY, [-1.86, 0.5, 0], [0.1, 0.13, 0.82], BLACK, { dens: D });   // Stoßfänger
  box(BODY, [1.77, 0.86, 0], [0.02, 0.16, 0.42], (u, v, p) => (Math.abs(p[1] - 0.86) < 0.12 && Math.round(p[2] * 12) % 2 === 0 ? { h: 220, s: 6, l: 30 } : BLACK), { dens: D });   // Kühlergrill
  for (const z of [-0.58, 0.58]) ellipsoid(BODY, [1.78, 0.88, z], [0.03, 0.12, 0.12], { h: 52, s: 100, l: 92, emit: 1 }, { den: 4000 });   // runde Scheinwerfer
  for (const z of [-0.7, 0.7]) box(BODY, [-1.78, 0.78, z], [0.02, 0.12, 0.05], { h: 2, s: 95, l: 55, emit: 1 }, { dens: 40 });          // Rücklichter
  for (const wx of [-1.18, 1.18]) for (const z of [-0.82, 0.82]) for (let k = 0; k <= 16; k++) {                                  // Kotflügelverbreiterungen
    const a0 = Math.PI * k / 16, a1 = Math.PI * (k + 1) / 16;
    tube(BODY, [wx + Math.cos(a0) * 0.5, 0.4 + Math.sin(a0) * 0.5, z], [wx + Math.cos(a1) * 0.5, 0.4 + Math.sin(a1) * 0.5, z], 0.06, 0.06, BLACK, { dens: 30 });
  }
  tube(BODY, [-1.96, 1.0, 0], [-2.2, 1.0, 0], 0.37, 0.37, BLACK, { dens: 28 });                 // Reserverad
  ellipsoid(BODY, [-2.2, 1.0, 0], [0.02, 0.36, 0.36], { h: 220, s: 6, l: 20 }, { den: 2500 });
  // Rad: Lauffläche + Felge (lokal um die Radmitte, Achse = z)
  tube(WHEEL, [0, 0, -0.13], [0, 0, 0.13], 0.38, 0.38, BLACK, { dens: 30 });
  for (const zz of [-0.13, 0.13]) { const pts = []; ellipsoid(pts, [0, 0, zz], [0.37, 0.37, 0.015], BLACK, { den: 2500 }); pts.forEach(q => { const r = Math.hypot(q.p[0], q.p[1]), a = Math.atan2(q.p[1], q.p[0]); if (r < 0.24) q.c = (Math.sin(a * 6) > 0.1 || r < 0.06) ? GREY : { h: 220, s: 6, l: 10 }; WHEEL.push(q); }); }
  const WHEELS = [[1.18, 0.38, 0.74], [1.18, 0.38, -0.74], [-1.18, 0.38, 0.74], [-1.18, 0.38, -0.74]];

  registerDay(13, {
    cols: 160, rows: 90, vary: true,
    caption: "Türchen 13",
    frame(g, T) {
      const { clamp } = ASCII, { hsl, camera, light, nrm } = ASCII.S3;
      const W = g.cols, R = g.rows, t = T % LOOP;
      const T0 = 3, T1 = 36;
      const sAt = tt => clamp((tt - T0) / (T1 - T0)) * TOTAL;
      const sNow = sAt(t), car = posAt(sNow), hd = headAt(sNow);
      const glow = smooth(37.5, 39.5, t) * (1 - smooth(42.5, 44, t));
      const cover = smooth(42.5, 45.5, t);                                   // frischer Schnee deckt alles zu
      const plowing = car.deep && t > T0 && t < T1;

      // ---------- Kamera: folgt dem Auto, am Anfang/Ende weit oben über dem ganzen Wort ----------
      let ax = 0, az = 0, n = 0; for (let k = -6; k <= 6; k++) { const p = posAt(sAt(t + k * 0.25)); ax += p.x; az += p.z; n++; }
      ax /= n; az /= n;
      const W1 = clamp(1 - smooth(T0 - 1, T0 + 2.5, t) + smooth(T1 - 1, T1 + 2.5, t));
      const yaw = lerp(0.32 * Math.sin(T * 0.11) + 0.12, 0, W1), pitch = lerp(0.44, 1.0, W1), dist = lerp(9.5, 27, W1), F = 112, cyS = R * lerp(0.52, 0.5, W1);
      const at = [lerp(ax, 0, W1), lerp(0.9, 0, W1), lerp(az, 0.5, W1)];
      const cam = camera({ yaw, pitch, dist, F, cx: W / 2, cy: cyS, at });
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const toWorld = (X, Y, Z) => { const y = Y * cp + Z * sp, Z1 = -Y * sp + Z * cp; return [X * cyw + Z1 * syw, y, -X * syw + Z1 * cyw]; };
      const camPos = (() => { const v = toWorld(0, 0, dist); return [v[0] + at[0], v[1] + at[1], v[2] + at[2]]; })();
      const Lc = cam.rotN(nrm([-0.5, 0.75, 0.45]));                         // Mondlicht
      const ch = Math.cos(hd), sh = Math.sin(hd), carOn = t > T0 - 0.2 && t < T1 + 0.2;

      // ---------- Himmel: Sterne, Milchstraße, Mond (als Richtungen) ----------
      const skyDir = d => { const v = cam.rotN(d); if (v[2] > -0.05) return null; return [W / 2 + F * v[0] / -v[2], cyS - F * v[1] / -v[2] * 0.6]; };
      for (let i = 0; i < 700; i++) {
        const a = hash(i, 1, 2) * Math.PI * 2, e = Math.asin(hash(i, 2, 2) * 0.95) * 0.9 + 0.02;
        const q = skyDir([Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)]); if (!q) continue;
        const tw = 0.5 + 0.5 * Math.sin(T * (1 + hash(i, 3, 2) * 3) + i), mw = i > 520;
        g.set(q[0], q[1], mw ? "." : tw > 0.8 ? "*" : "·", mw ? hsl(250, 40, 30 + tw * 15) : `rgba(225,232,255,${0.35 + tw * 0.6})`, -1e6 + 1);
      }
      const mo = skyDir(nrm([-0.6, 0.42, -0.68]));
      if (mo) { ASCII.disc(g, mo[0], mo[1], 3.4, 2.2, (dx, dy) => [Math.hypot(dx - 0.45, dy + 0.1) < 0.7 ? null : "@", hsl(50, 60, 86)], -1e6 + 3); for (let i = 0; i < 30; i++) { const a = hash(i, 1, 3) * 6.28, r = 4 + hash(i, 2, 3) * 3; g.set(mo[0] + Math.cos(a) * r / 0.6, mo[1] + Math.sin(a) * r * 0.6, "·", "rgba(255,250,210,.25)", -1e6 + 2); } }

      // ---------- Boden: Schnee, Spur, Scheinwerferlicht, Schatten (pro Zelle per Strahl) ----------
      for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
        const dir = toWorld((x - W / 2) / F, (cyS - y) / (0.6 * F), -1);
        if (dir[1] > -0.004) continue;
        const tt = -camPos[1] / dir[1], wx = camPos[0] + dir[0] * tt, wz = camPos[2] + dir[2] * tt;
        if (tt > 160) continue;
        const fog = clamp((tt - 30) / 90);
        const qx = Math.floor(wx / 0.22), qz = Math.floor(wz / 0.35), n = hash(qx, qz, 12);
        let ch_ = n > 0.72 ? "+" : n > 0.38 ? ":" : "-", l = 60 - fog * 34 + (n - 0.5) * 6, hh = 214, ss = 28;
        const gi = Math.round((wx - GX0) / RES), gj = Math.round((wz - GZ0) / RES);
        if (gi >= 0 && gj >= 0 && gi < GW && gj < GH && cover < 1) {
          const k = gj * GW + gi;
          if (IN[k] <= sNow) {
            const tread = Math.sin(wx * 9) * Math.sin(wz * 9) > 0.2;
            ch_ = tread ? "=" : "-";
            if (glow > 0) { hh = 44; ss = 95; l = 30 + glow * (32 + 8 * Math.sin(T * 3 + wx)); }
            else { hh = 218; ss = 38; l = 30 + (n - 0.5) * 6; }
            l = lerp(l, 60, cover);
          } else if (OUT[k] <= sNow) {
            ch_ = n > 0.5 ? "@" : "%"; l = lerp(glow > 0 ? 70 + glow * 18 : 86, 62, cover); if (glow > 0) { hh = 48; ss = 80 * glow; }
          }
        }
        if (carOn) {                                                         // Scheinwerferkegel und Schatten
          const dx = wx - car.x, dz = wz - car.z, f = dx * ch + dz * sh, sd = -dx * sh + dz * ch;
          const wdt = 0.6 + (f - 1.9) * 0.36;
          if (f > 1.9 && f < 22 && Math.abs(sd) < wdt) { const k = (1 - f / 22) * clamp(1 - Math.abs(sd) / wdt); l += k * 30; ss = lerp(ss, 12, k); }
          if (Math.abs(f + 0.2) < 2.1 && Math.abs(sd) < 1.0) l *= 0.45;
        }
        const spark = hash(qx, qz, Math.floor(T * 2)) > 0.996;
        g.set(x, y, spark ? "*" : ch_, spark ? "#ffffff" : hsl(hh, ss, clamp(l, 0, 100)), -tt);
      }

      // ---------- Tannen ringsum (Billboards mit echter Tiefe) ----------
      const fir = (x, z, h) => {
        const b = cam.project([x, 0, z]), tp = cam.project([x, h, z]); if (!b || !tp) return;
        const rows = b[1] - tp[1]; if (rows < 1) return;
        const wcols = (h * 0.38) * F / -b[2], fogT = clamp((-b[2] - 30) / 80);
        for (let r = 0; r <= rows; r++) {
          const u = r / rows, w = wcols * u * (0.72 + 0.28 * ((u * 7) % 1));
          for (let k = -Math.floor(w); k <= Math.floor(w); k++) {
            const snow = (((u * 7) % 1) < 0.18 && Math.abs(k) > w * 0.35) || hash(Math.round(x * 10) + k, r, 8) > 0.92;
            g.set(tp[0] + k, tp[1] + r, snow ? "^" : k < 0 ? "/" : k > 0 ? "\\" : "|", snow ? hsl(210, 25, 86 - fogT * 40) : hsl(150, 38, (k < 0 ? 26 : 19) - fogT * 10), b[2] + 0.5);
          }
        }
        g.set(b[0], b[1], "|", hsl(25, 40, 25), b[2] + 0.5);
      };
      for (let i = 0; i < 90; i++) {
        const a = i / 90 * Math.PI * 2 + hash(i, 1, 40) * 0.05, r = 1 + hash(i, 2, 40) * 0.35;
        fir(Math.cos(a) * 36 * r, Math.sin(a) * 24 * r, 5 + hash(i, 3, 40) * 6);
      }

      // ---------- der Jimny ----------
      if (carOn) {
        const bounce = plowing ? Math.abs(Math.sin(T * 11)) * 0.035 + Math.sin(T * 7) * 0.015 : 0, roll = plowing ? Math.sin(T * 5) * 0.02 : 0;
        const place = (lx, ly, lz) => [car.x + lx * ch - lz * sh, ly + bounce + lz * roll, car.z + lx * sh + lz * ch];
        const turnN = v => [v[0] * ch - v[2] * sh, v[1], v[0] * sh + v[2] * ch];
        const RAMP = ":-=+*%#@";
        const draw = (p, n_, c) => {
          const q = cam.project(p); if (!q) return;
          const nc = cam.rotN(n_); if (nc[2] < -0.15) return;
          let b, col;
          if (c.emit) { b = 1; col = hsl(c.h, c.s, c.l); }
          else if (c.glass) { const refl = Math.pow(clamp(nc[1] * 0.5 + 0.5), 4) * 0.6; b = 0.35 + refl; col = hsl(c.h, c.s, c.l + refl * 40); }
          else { const dif = light(nc, Lc, false), rim = Math.pow(1 - Math.abs(nc[2]), 3) * 0.25; b = clamp(0.36 + dif * 0.66 + rim); col = hsl(c.h, c.s, Math.min(88, c.l * (0.6 + b * 0.62))); }
          g.set(q[0], q[1], c.emit ? "●" : RAMP[Math.min(RAMP.length - 1, Math.floor(b * RAMP.length))], col, q[2] + 0.02);
        };
        for (const pt of BODY) draw(place(pt.p[0], pt.p[1], pt.p[2]), turnN(pt.n), pt.c);
        const spin = -sNow / 0.38, cs = Math.cos(spin), sn = Math.sin(spin);
        for (const [wx, wy, wz] of WHEELS) for (const pt of WHEEL) {
          const [px, py, pz] = pt.p, [nx, ny, nz] = pt.n;
          draw(place(wx + px * cs - py * sn, wy + px * sn + py * cs, wz + pz), turnN([nx * cs - ny * sn, nx * sn + ny * cs, nz]), pt.c);
        }
        for (let k = 0; k < 26; k++) { const q = cam.project(place(1.9 + k * 0.32, 0.88 - k * 0.025, (hash(k, 1, 7) - 0.5) * (0.4 + k * 0.08))); if (q) g.set(q[0], q[1], "·", `rgba(255,248,200,${0.45 * (1 - k / 26)})`, q[2]); }
      }

      // ---------- Schneefontänen (3D-Partikel) ----------
      for (let i = 0; i < 700; i++) {
        const life = 0.55 + hash(i, 1, 60) * 0.8, age = (T + hash(i, 2, 60) * 9) % life, tb = t - age;
        if (tb < T0 || tb > T1) continue;
        const sb = sAt(tb), pb = posAt(sb); if (!pb.deep && hash(i, 3, 60) > 0.15) continue;
        const h = headAt(sb), c = Math.cos(h), s = Math.sin(h);
        const side = hash(i, 4, 60) > 0.5 ? 1 : -1, front = hash(i, 5, 60) > 0.6;
        const ex = front ? 1.9 : -1.2 + (hash(i, 6, 60) - 0.5) * 0.6, ez = side * (front ? 0.5 + hash(i, 7, 60) * 0.4 : 0.85);
        const ox = pb.x + ex * c - ez * s, oz = pb.z + ex * s + ez * c;
        const back = front ? -0.5 : 1.5 + hash(i, 8, 60) * 3.5, lat = (front ? 2.5 : 1) + hash(i, 9, 60) * 3, up = 2.2 + hash(i, 10, 60) * 3.2;
        const vx = -c * back - s * lat * side, vz = -s * back + c * lat * side;
        const p = [ox + vx * age, 0.3 + up * age - 4.9 * age * age, oz + vz * age];
        if (p[1] < 0) continue;
        const q = cam.project(p); if (!q) continue;
        const a = 1 - age / life;
        g.set(q[0], q[1], a > 0.7 ? "@" : a > 0.45 ? "*" : hash(i, 11, 60) > 0.5 ? "°" : "·", `rgba(240,248,255,${0.3 + a * 0.7})`, q[2] + 0.1);
      }

      // ---------- Schneefall ----------
      for (let i = 0; i < 170; i++) {
        const dens = i < 70 ? 1 : smooth(41.5, 43, t) * (1 - smooth(LOOP - 1, LOOP, t));
        if (dens <= 0.01) continue;
        const y = (hash(i, 1, 30) * (R + 6) + T * (2 + hash(i, 2, 30) * 3)) % (R + 6) - 3;
        const x = (hash(i, 3, 30) * W + Math.sin(T * 0.7 + i) * 2.5) % W;
        g.set(x, y, hash(i, 4, 30) > 0.75 ? "*" : "·", `rgba(240,246,255,${0.8 * dens})`, 1e5);
      }
    },
  });
})();
