// Türchen 22: Ein Tannenbaum wird geschmückt. Erst wächst der Baum, dann fallen Kugeln an ihre Plätze,
// eine Lichterkette windet sich hoch, Lametta-Girlanden, Zuckerstangen, der Stern oben leuchtet auf
// und zum Schluss stehen Geschenke darunter.
(() => {
  const { S3, hash } = ASCII;
  const LOOP = 34, H = 3.4, R0 = 1.5, Y0 = 0.35;                       // Baumhöhe, Radius unten, Höhe des untersten Asts
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const radiusAt = y => R0 * (1 - (y - Y0) / (H - Y0 + 0.25));          // Kegel
  const COLS = [[0, 85, 50], [45, 95, 55], [210, 80, 55], [280, 65, 60], [330, 80, 62], [160, 70, 45], [20, 90, 55]];

  // ---------- Baum: Etagen mit hängenden Zweigen ----------
  const TREE = [];
  const TIERS = 9;
  for (let k = 0; k < TIERS; k++) {
    const yTop = Y0 + (H - Y0) * (k + 1) / TIERS + 0.15, Rk = radiusAt(Y0 + (H - Y0) * k / TIERS) * 1.05;
    const n = Math.round(1500 * Rk / R0) + 140;
    for (let i = 0; i < n; i++) {
      const a = hash(i, 1, k) * Math.PI * 2, r = Math.sqrt(hash(i, 2, k)) * Rk;
      const droop = (r / Rk) * 0.55 + Math.pow(r / Rk, 3) * 0.12;
      const y = yTop - 0.15 - droop * (H / TIERS) * 2.2 + (hash(i, 3, k) - 0.5) * 0.06;
      const n3 = S3.nrm([Math.cos(a) * 0.8, 0.55, Math.sin(a) * 0.8]);
      const shade = hash(i, 4, k);
      TREE.push({ p: [Math.cos(a) * r, y, Math.sin(a) * r], n: n3, c: [130 + shade * 25, 50, 30 + shade * 14 + (r / Rk) * 8], ord: k / TIERS, side: hash(i, 5, k) > 0.5, snow: r / Rk > 0.85 && shade > 0.85 });
    }
  }
  S3.tube(TREE, [0, -0.05, 0], [0, Y0 + 0.1, 0], 0.18, 0.15, [22, 45, 26], { dens: 60 });
  for (const q of TREE) if (q.ord === undefined) q.ord = 0;
  // Baumdecke
  const SKIRT = [];
  for (let r = 0.2; r < 1.9; r += 0.04) for (let a = 0; a < Math.PI * 2; a += 0.04 / r)
    SKIRT.push({ p: [Math.cos(a) * r, -0.02, Math.sin(a) * r], n: [0, 1, 0], c: r > 1.75 ? [0, 0, 92] : [355, 70, 38 + (Math.round(a * 8) % 2) * 6] });

  // ---------- Schmuck ----------
  const surface = (y, a, out = 0.05) => { const r = radiusAt(y) + out; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  const BAUBLES = [];
  for (let i = 0; i < 34; i++) {
    const y = Y0 + 0.2 + hash(i, 1, 30) * (H - Y0 - 0.7), a = hash(i, 2, 30) * Math.PI * 2 + i * 2.4;
    const pos = surface(y, a, 0.02), size = 0.06 + hash(i, 3, 30) * 0.035, c = COLS[i % COLS.length];
    const pts = []; S3.ellipsoid(pts, [0, 0, 0], [size, size, size], c, { den: 16000 });
    BAUBLES.push({ pos, pts, c, t0: 3.2 + i * 0.2, cap: size });
  }
  // Lichterkette: Spirale von unten nach oben
  const LIGHTS = [];
  for (let i = 0; i < 150; i++) {
    const u = i / 150, y = Y0 + 0.05 + u * (H - Y0 - 0.35), a = u * Math.PI * 2 * 6;
    LIGHTS.push({ p: surface(y, a, 0.06), u, c: COLS[i % 5] });
  }
  // Lametta-Girlanden: hängende Bögen in Gold und Silber
  const TINSEL = [];
  for (let row = 0; row < 4; row++) {
    const yb = Y0 + 0.5 + row * 0.62;
    for (let i = 0; i < 260; i++) {
      const u = i / 260, a = u * Math.PI * 2 + row * 0.9, sag = Math.abs(Math.sin(u * Math.PI * 5)) * 0.18;
      TINSEL.push({ p: surface(yb - sag + (u - 0.5) * 0.25, a, 0.08), u, gold: row % 2 === 0, row });
    }
  }
  // Zuckerstangen
  const CANES = [];
  for (let i = 0; i < 10; i++) {
    const y = Y0 + 0.3 + hash(i, 1, 40) * (H - Y0 - 1), a = hash(i, 2, 40) * 6.28 + i;
    CANES.push({ p: surface(y, a, 0.05), a, t0: 19 + i * 0.25 });
  }
  // Geschenke unter dem Baum
  const GIFTS = [];
  [[0.95, 0.5, 0.28, [355, 75, 45], [45, 90, 60]], [-0.9, 0.7, 0.22, [210, 70, 45], [0, 0, 95]], [0.2, 1.25, 0.25, [140, 55, 35], [355, 80, 55]], [-0.35, -1.1, 0.3, [280, 50, 50], [45, 90, 60]], [1.15, -0.6, 0.2, [45, 85, 52], [355, 80, 50]]].forEach(([x, z, s, col, rib], i) => {
    const pts = [];
    S3.box(pts, [x, s, z], [s, s, s * 0.9], (u, v, p) => (Math.abs(p[0] - x) < 0.04 || Math.abs(p[2] - z) < 0.04) ? rib : col, { dens: 70 });
    S3.ellipsoid(pts, [x - 0.06, s * 2 + 0.05, z], [0.08, 0.05, 0.04], rib, { den: 9000 }); S3.ellipsoid(pts, [x + 0.06, s * 2 + 0.05, z], [0.08, 0.05, 0.04], rib, { den: 9000 });
    GIFTS.push({ pts, t0: 24.5 + i * 0.45 });
  });

  registerDay(22, {
    cols: 150, rows: 88, vary: true,
    caption: "Türchen 22",
    frame(g, T) {
      const { clamp, ease, stars } = ASCII, { hsl } = S3;
      const W = g.cols, R = g.rows, t = T % LOOP;
      const fade = smooth(0, 0.8, t) * (1 - smooth(LOOP - 1.2, LOOP, t));
      stars(g, T, 90, 22);
      // Lichtschein im Raum, sobald der Stern leuchtet
      const starOn = smooth(22.6, 23.4, t);
      const cam = S3.camera({ yaw: T * 0.18, pitch: 0.22, dist: 9, F: 255, cx: W / 2, cy: R * 0.5, at: [0, 1.6, 0] });
      const L = S3.nrm([-0.45, 0.6, 0.65]);
      const put = (p, ch, col, dz = 0) => { const s = cam.project(p); if (s) g.set(s[0], s[1], ch, col, s[2] + dz); return s; };

      // Boden und Decke
      for (const q of SKIRT) {
        const s = cam.project(q.p); if (!s) continue;
        g.set(s[0], s[1], hash(Math.round(s[0]), Math.round(s[1]), 1) > 0.5 ? "~" : "-", hsl(q.c[0], q.c[1], q.c[2] * fade), s[2]);
      }
      // Baum wächst von unten nach oben (0 – 3 s)
      const grow = smooth(0.2, 3, t);
      for (const q of TREE) {
        if (q.ord > grow * 1.02) continue;
        const s = cam.project(q.p); if (!s) continue;
        const n = cam.rotN(q.n), l = clamp(0.3 + 0.75 * S3.light(n, L, false) + starOn * 0.1);
        const ch = q.snow ? "*" : n[0] < -0.15 ? "/" : n[0] > 0.15 ? "\\" : (q.side ? "^" : "|");
        g.set(s[0], s[1], ch, q.snow ? hsl(210, 20, 85 * fade) : hsl(q.c[0], q.c[1], q.c[2] * (0.5 + l * 0.9) * fade), s[2]);
      }
      // Kugeln fallen an ihren Platz (mit kleinem Hüpfer)
      for (const b of BAUBLES) {
        const k = (t - b.t0) / 0.7; if (k <= 0) continue;
        const drop = k < 1 ? (1 - k * k) * 3 : Math.max(0, Math.sin((k - 1) * 9) * 0.06 * Math.exp(-(k - 1) * 3));
        const sw = Math.sin(T * 1.5 + b.t0) * 0.02;
        for (const q of b.pts) {
          const p = [b.pos[0] + q.p[0] + sw, b.pos[1] + q.p[1] + drop, b.pos[2] + q.p[2]];
          const s = cam.project(p); if (!s) continue;
          const n = cam.rotN(q.n), l = S3.light(n, L, false), spec = Math.pow(Math.max(0, n[0] * -0.3 + n[1] * 0.5 + n[2] * 0.8), 18);
          g.set(s[0], s[1], spec > 0.5 ? "●" : l > 0.5 ? "@" : l > 0.25 ? "o" : "°", spec > 0.5 ? "#ffffff" : hsl(b.c[0], b.c[1], b.c[2] * (0.4 + l * 0.9) * fade), s[2] + 0.02);
        }
        const top = cam.project([b.pos[0] + sw, b.pos[1] + b.cap + drop + 0.03, b.pos[2]]);
        if (top) g.set(top[0], top[1], "n", hsl(45, 60, 60 * fade), top[2] + 0.03);
      }
      // Lichterkette: erscheint von unten nach oben, dann blinkt sie in Wellen
      const lk = clamp((t - 10) / 4.5);
      for (const q of LIGHTS) {
        if (q.u > lk) continue;
        const on = 0.5 + 0.5 * Math.sin(T * 3 - q.u * 30);
        const s = put(q.p, on > 0.5 ? "●" : "•", hsl(q.c[0], q.c[1], (on > 0.5 ? q.c[2] + 20 : q.c[2] - 15) * fade), 0.05);
        if (s && on > 0.8) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) g.set(s[0] + dx, s[1] + dy, "·", `hsla(${q.c[0]},90%,70%,${0.4 * fade})`, s[2] + 0.04);
      }
      // Lametta
      const tk = clamp((t - 15) / 4);
      for (const q of TINSEL) {
        if (q.row / 4 + q.u / 4 > tk) continue;
        const sp = hash(Math.round(q.u * 260), Math.floor(T * 8), q.row) > 0.85;
        put(q.p, sp ? "*" : "~", q.gold ? hsl(45, 90, (sp ? 85 : 58) * fade) : hsl(210, 15, (sp ? 95 : 75) * fade), 0.04);
      }
      // Zuckerstangen
      for (const c of CANES) {
        if (t < c.t0) continue;
        const pop = ease(clamp((t - c.t0) / 0.3));
        for (let k = 0; k < 9; k++) {
          const y = c.p[1] - 0.2 * pop + k * 0.045 * pop, hook = k > 6 ? (k - 6) * 0.04 : 0;
          put([c.p[0] + Math.cos(c.a) * hook, y + (k > 7 ? -0.03 : 0), c.p[2] + Math.sin(c.a) * hook], "|", k % 2 ? hsl(0, 0, 95 * fade) : hsl(355, 85, 50 * fade), 0.06);
        }
      }
      // Stern: fliegt auf die Spitze und leuchtet mit drehenden Strahlen
      const sk = clamp((t - 21.4) / 1.2);
      if (sk > 0) {
        const p = [0, H + 0.25 + (1 - ease(sk)) * 2.5, 0], s = cam.project(p);
        if (s) {
          const rot = T * 0.8, rays = 8;
          for (let i = 0; i < 5; i++) for (let r = 0; r <= 3.4; r += 0.4) {
            const a = -Math.PI / 2 + i * Math.PI * 2 / 5, w = 1 - r / 3.4;
            g.set(s[0] + Math.cos(a) * r / 0.6, s[1] + Math.sin(a) * r, r < 1 ? "@" : "*", hsl(48, 100, 60 + 30 * w), s[2] + 1);
          }
          for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) g.set(s[0] + i, s[1] + j, "@", hsl(50, 100, 80), s[2] + 1.1);
          if (starOn > 0) for (let i = 0; i < rays; i++) for (let r = 5; r < 13 + 3 * Math.sin(T * 2 + i); r += 0.8) {
            const a = rot + i * Math.PI * 2 / rays;
            g.set(s[0] + Math.cos(a) * r / 0.6, s[1] + Math.sin(a) * r, "·", `hsla(48,100%,75%,${starOn * (1 - (r - 5) / 11) * fade})`, s[2] + 0.5);
          }
        }
      }
      // Geschenke plumpsen unter den Baum
      for (const gf of GIFTS) {
        const k = (t - gf.t0) / 0.6; if (k <= 0) continue;
        const drop = k < 1 ? (1 - k * k) * 2.5 : 0;
        for (const q of gf.pts) {
          const s = cam.project([q.p[0], q.p[1] + drop, q.p[2]]); if (!s) continue;
          const n = cam.rotN(q.n), l = clamp(0.3 + 0.8 * S3.light(n, L, true));
          g.set(s[0], s[1], l > 0.75 ? "#" : l > 0.55 ? "=" : l > 0.4 ? "+" : "-", hsl(q.c[0], q.c[1], q.c[2] * (0.5 + l * 0.8) * fade), s[2]);
        }
      }
      // Funkeln und Schnee
      for (let i = 0; i < 120; i++) {
        const y = (hash(i, 1, 9) * R + T * (1.5 + hash(i, 2, 9) * 2)) % R, x = (hash(i, 3, 9) * W + Math.sin(T * 0.6 + i) * 2) % W;
        g.set(x, y, hash(i, 4, 9) > 0.7 ? "*" : "·", `rgba(240,246,255,${0.6 * fade})`, -50);
      }
      if (t > 27 && t < 33) {
        const k = smooth(27, 28, t) * (1 - smooth(32, 33, t));
        const s = "F R O H E   W E I H N A C H T E N";
        [...s].forEach((c, i) => c !== " " && g.set(Math.round(W / 2 - s.length / 2) + i, 3, c, `hsla(${(i * 20 + T * 60) % 360},90%,70%,${k})`, 200));
      }
    },
  });
})();
