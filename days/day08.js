// Türchen 8: Ein Lebkuchenhaus wird Stück für Stück gebaut – Wände, Tür, Fenster, Dach,
// Zuckerguss, Bonbons, Lichterkette, Tannen, Zaun – und dann gibt es ein kleines Feuerwerk.
(() => {
  const { S3 } = ASCII;
  const LOOP = 30;
  const GB = [27, 62, 40], GBD = [24, 55, 28], ICING = [210, 25, 97], SNOW = [215, 30, 92];
  const CANDY = [[0, 85, 55], [45, 95, 55], [130, 60, 45], [200, 80, 55], [280, 60, 60], [20, 90, 55], [330, 80, 65]];
  const W2 = 0.8, D2 = 1.0, WH = 1.0, PEAK = 1.6;          // halbe Breite, halbe Tiefe, Wandhöhe, Giebelspitze

  const pieces = [];                                       // {pts, t0, from:[dx,dy,dz], kind}
  const piece = (t0, from, kind = "solid") => { const p = { pts: [], t0, from, kind }; pieces.push(p); return p.pts; };
  const gbTex = (u, v) => { const n = ASCII.hash(Math.round(u * 40), Math.round(v * 40), 5); return [GB[0], GB[1], GB[2] - 6 + n * 12]; };

  // Bodenplatte mit Schnee
  S3.poly(piece(0.2, [0, -1.5, 0]), Array.from({ length: 28 }, (_, i) => { const a = -i / 28 * Math.PI * 2; return [Math.cos(a) * 2.7, 0, Math.sin(a) * 2.7]; }), (u, v) => [SNOW[0], SNOW[1], SNOW[2] - ASCII.hash(Math.round(u * 9), Math.round(v * 9)) * 10], { dens: 12, extra: { snow: true } });
  // Wände: Rückwand (Giebel), linke, rechte, Vorderwand (Giebel) – jede fliegt von außen heran
  const gable = z => [[-W2, 0, z], [W2, 0, z], [W2, WH, z], [0, PEAK, z], [-W2, WH, z]];
  S3.poly(piece(1.0, [0, 0.5, -3]), gable(-D2), gbTex, { dens: 44 });
  S3.poly(piece(1.6, [-3, 0.5, 0]), [[-W2, 0, D2], [-W2, 0, -D2], [-W2, WH, -D2], [-W2, WH, D2]], gbTex, { dens: 44 });
  S3.poly(piece(2.2, [3, 0.5, 0]), [[W2, 0, -D2], [W2, 0, D2], [W2, WH, D2], [W2, WH, -D2]], gbTex, { dens: 44 });
  S3.poly(piece(2.8, [0, 0.5, 3]), gable(D2), gbTex, { dens: 44 });
  // Tür mit Rundbogen und Zuckergussrand
  {
    const d = piece(3.5, [0, 0, 1.5]), arch = [];
    for (let i = 0; i <= 12; i++) { const a = Math.PI - i / 12 * Math.PI; arch.push([Math.cos(a) * 0.2, 0.6 + Math.sin(a) * 0.2, D2 + 0.02]); }
    S3.poly(d, [[0.2, 0, D2 + 0.02], ...arch.reverse().reverse().slice().reverse(), [-0.2, 0, D2 + 0.02]].reverse(), GBD, { dens: 55 });
    for (let i = 0; i < 12; i++) S3.tube(d, arch[i], arch[i + 1], 0.025, 0.025, ICING, { dens: 40 });
    S3.tube(d, [-0.2, 0, D2 + 0.02], [-0.2, 0.6, D2 + 0.02], 0.025, 0.025, ICING, { dens: 40 });
    S3.tube(d, [0.2, 0, D2 + 0.02], [0.2, 0.6, D2 + 0.02], 0.025, 0.025, ICING, { dens: 40 });
    S3.ellipsoid(d, [0.12, 0.38, D2 + 0.05], [0.03, 0.03, 0.03], [45, 95, 55], { den: 3000 });
  }
  // Fenster: warm leuchtende Scheiben mit Zuckergusskreuz
  const windowAt = (t0, c, nrmAxis, from) => {
    const w = piece(t0, from, "glow"), s = 0.14;
    const corners = nrmAxis === "z" ? [[c[0] - s, c[1] - s, c[2]], [c[0] + s, c[1] - s, c[2]], [c[0] + s, c[1] + s, c[2]], [c[0] - s, c[1] + s, c[2]]]
      : [[c[0], c[1] - s, c[2] + s], [c[0], c[1] - s, c[2] - s], [c[0], c[1] + s, c[2] - s], [c[0], c[1] + s, c[2] + s]];
    if (c[nrmAxis === "z" ? 2 : 0] < 0) corners.reverse();
    S3.poly(w, corners, [45, 100, 62], { dens: 55, extra: { glow: true } });
    const fr = piece(t0 + 0.2, from);
    for (let i = 0; i < 4; i++) S3.tube(fr, corners[i], corners[(i + 1) % 4], 0.022, 0.022, ICING, { dens: 40 });
    const mid = (a, b) => a.map((v, j) => (v + b[j]) / 2);
    S3.tube(fr, mid(corners[0], corners[1]), mid(corners[2], corners[3]), 0.015, 0.015, ICING, { dens: 40 });
    S3.tube(fr, mid(corners[1], corners[2]), mid(corners[3], corners[0]), 0.015, 0.015, ICING, { dens: 40 });
  };
  windowAt(4.0, [-0.48, 0.55, D2 + 0.02], "z", [0, 0, 1]); windowAt(4.3, [0.48, 0.55, D2 + 0.02], "z", [0, 0, 1]);
  windowAt(4.6, [0, 1.15, D2 + 0.02], "z", [0, 0, 1]);
  windowAt(4.9, [W2 + 0.02, 0.55, 0.45], "x", [1, 0, 0]); windowAt(5.1, [W2 + 0.02, 0.55, -0.45], "x", [1, 0, 0]);
  windowAt(5.3, [-W2 - 0.02, 0.55, 0.45], "x", [-1, 0, 0]); windowAt(5.5, [-W2 - 0.02, 0.55, -0.45], "x", [-1, 0, 0]);
  // Dach: zwei Platten, die von oben auflegen; Schindeln aus Zuckerguss-Bögen
  const roofTex = side => (u, v) => {
    const row = v * 7, col = u * 7 + (Math.floor(row) % 2) * 0.5;
    const scallop = Math.abs((row % 1) - 0.12 - 0.18 * Math.abs(Math.sin((col % 1) * Math.PI))) < 0.07;
    return scallop ? ICING : gbTex(u, v + side);
  };
  const RL = 1.18;
  S3.poly(piece(6.0, [-1.5, 3, 0]), [[0, PEAK + 0.06, -RL], [0, PEAK + 0.06, RL], [-W2 - 0.2, WH - 0.12, RL], [-W2 - 0.2, WH - 0.12, -RL]], roofTex(0), { dens: 44 });
  S3.poly(piece(6.6, [1.5, 3, 0]), [[0, PEAK + 0.06, RL], [0, PEAK + 0.06, -RL], [W2 + 0.2, WH - 0.12, -RL], [W2 + 0.2, WH - 0.12, RL]], roofTex(1), { dens: 44 });
  S3.box(piece(7.1, [0, 3, 0]), [0.42, 1.55, -0.4], [0.11, 0.25, 0.11], gbTex, { dens: 44 });
  // Zuckerguss an allen Kanten, wird nach und nach "gespritzt"
  {
    const ic = piece(7.6, [0, 0, 0], "pipe"), seg = (a, b) => S3.tube(ic, a, b, 0.04, 0.04, ICING, { dens: 30 });
    for (const z of [-RL, RL]) { seg([0, PEAK + 0.08, z], [-W2 - 0.2, WH - 0.1, z]); seg([0, PEAK + 0.08, z], [W2 + 0.2, WH - 0.1, z]); }
    seg([0, PEAK + 0.1, -RL], [0, PEAK + 0.1, RL]);
    for (const x of [-W2 - 0.2, W2 + 0.2]) for (let i = 0; i < 12; i++) {                // Eiszapfen-Bögen an der Traufe
      const z0 = -RL + i / 12 * 2 * RL, z1 = z0 + 2 * RL / 12;
      seg([x, WH - 0.12, z0], [x, WH - 0.2, (z0 + z1) / 2]); seg([x, WH - 0.2, (z0 + z1) / 2], [x, WH - 0.12, z1]);
    }
    for (const x of [-W2, W2]) for (const z of [-D2, D2]) seg([x, 0, z], [x, WH, z]);     // Hausecken
    seg([-W2, 0.02, D2 + 0.02], [W2, 0.02, D2 + 0.02]);
    ic.forEach((q, i) => q.ord = i / ic.length);
  }
  // Bonbons auf dem Dach
  {
    const cd = piece(8.6, [0, 0, 0], "pop");
    let i = 0;
    for (const side of [-1, 1]) for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const v = (r + 0.5) / 4, z = -RL + (c + 0.5 + (r % 2) * 0.5) / 6.5 * 2 * RL;
      const x = side * (W2 + 0.2) * v, y = PEAK + 0.06 - (PEAK - WH + 0.18) * v + 0.06;
      const tmp = [];
      S3.ellipsoid(tmp, [x, y, z], [0.07, 0.05, 0.07], CANDY[(i * 3 + r) % CANDY.length], { den: 5000 });
      const ord = i++ / 48; tmp.forEach(q => { q.ord = ord; cd.push(q); });
    }
  }
  // Lichterkette an der Traufe
  const lights = piece(9.6, [0, 0, 0], "lights");
  for (const x of [-W2 - 0.22, W2 + 0.22]) for (let i = 0; i <= 14; i++) {
    const z = -RL + i / 14 * 2 * RL, tmp = [];
    S3.ellipsoid(tmp, [x, WH - 0.2 - Math.sin(i / 14 * Math.PI * 7) ** 2 * 0.05, z], [0.035, 0.045, 0.035], [0, 0, 100], { den: 9000 });
    tmp.forEach(q => { q.li = i + (x > 0 ? 100 : 0); lights.push(q); });
  }
  // Tannen mit Zuckerguss-Spirale
  const tree = (t0, x, z, h) => {
    const tr = piece(t0, [0, 3, 0]);
    S3.tube(tr, [x, 0, z], [x, h * 0.2, z], 0.06, 0.05, GBD, { dens: 40 });
    for (let k = 0; k < 3; k++) S3.tube(tr, [x, h * (0.15 + k * 0.25), z], [x, h * (0.55 + k * 0.22), z], h * (0.32 - k * 0.07), 0.01, [135, 50, 30], { dens: 34 });
    for (let i = 0; i < 80; i++) { const s = i / 80, a = s * Math.PI * 7, r = h * 0.3 * (1 - s) + 0.02; S3.ellipsoid(tr, [x + Math.cos(a) * r, h * (0.18 + s * 0.8), z + Math.sin(a) * r], [0.025, 0.025, 0.025], ICING, { den: 6000 }); }
    S3.ellipsoid(tr, [x, h * 1.02, z], [0.06, 0.06, 0.06], [48, 100, 60], { den: 6000, extra: { glow: true } });
  };
  tree(10.2, -1.6, 0.9, 1.3); tree(10.5, 1.65, 1.1, 1.0); tree(10.8, -1.4, -1.3, 1.5); tree(11.0, 1.5, -1.2, 1.2);
  // Zaun aus Zuckerstangen rundherum
  {
    const fence = piece(11.6, [0, 0, 0], "pop");
    const N = 36;
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2, x = Math.cos(a) * 2.35, z = Math.sin(a) * 2.35, tmp = [];
      for (let k = 0; k < 6; k++) S3.tube(tmp, [x, k * 0.07, z], [x, (k + 1) * 0.07, z], 0.035, 0.035, k % 2 ? [0, 0, 97] : [355, 85, 50], { dens: 50 });
      const a2 = (i + 1) / N * Math.PI * 2;
      S3.tube(tmp, [x, 0.3, z], [Math.cos(a2) * 2.35, 0.3, Math.sin(a2) * 2.35], 0.02, 0.02, [0, 0, 95], { dens: 30 });
      tmp.forEach(q => { q.ord = i / N; fence.push(q); });
    }
  }
  const FIREWORKS = 12.5;

  registerDay(8, {
    cols: 140, rows: 80,
    vary: true,
    caption: "Türchen 8",
    frame(g, T) {
      const { clamp, ease, hash, stars } = ASCII;
      const t = T % LOOP, W = g.cols, R = g.rows;
      stars(g, T, 160, 8);

      // ----- Feuerwerk im Hintergrund (weiß / dunkelgrün, mit Herzen) -----
      if (t > FIREWORKS) for (let b = 0; b < 14; b++) {
        const tb = FIREWORKS + b * 1.15 + hash(b, 1) * 0.4, age = t - tb;
        if (age < -0.8 || age > 2.4) continue;
        const bx = 16 + hash(b, 2) * (W - 32), by = 7 + hash(b, 3) * 12, heart = b % 3 === 1;
        if (age < 0) {                                              // Rakete steigt auf
          const k = (age + 0.8) / 0.8;
          g.set(bx, R * 0.55 - (R * 0.55 - by) * k, "|", "rgba(255,240,200,.9)", -500);
          continue;
        }
        const n = heart ? 56 : 48;
        for (let i = 0; i < n; i++) {
          let dx, dy;
          if (heart) { const a = i / n * Math.PI * 2; dx = 16 * Math.sin(a) ** 3 / 16; dy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16; }
          else { const a = i / n * Math.PI * 2; dx = Math.cos(a); dy = Math.sin(a); }
          const sp = (heart ? 15 : 13 + hash(b, i) * 5) * (1 - Math.exp(-age * 2.5));
          const x = bx + dx * sp, y = by + dy * sp * 0.6 + age * age * 2.2;
          const fade = clamp(1 - age / 2.4), col = (i + b) % 2 ? `rgba(255,255,255,${fade})` : `rgba(60,200,120,${fade})`;
          g.set(x, y, i % 7 === 0 ? "♥" : fade > 0.4 ? "*" : "·", i % 7 === 0 ? `rgba(255,120,160,${fade})` : col, -500);
        }
      }

      // ----- Kamera schwenkt langsam hin und her -----
      const cam = S3.camera({ yaw: 0.55 + 0.45 * Math.sin(T * 0.22), pitch: 0.42, dist: 8, F: 150, cx: W / 2, cy: R * 0.62, at: [0, 0.6, 0] });
      const L = S3.nrm([-0.45, 0.75, 0.5]);
      for (const pc of pieces) {
        const k = (t - pc.t0) / (pc.kind === "pipe" ? 1.2 : pc.kind === "pop" ? 0.9 : 0.8);
        if (k <= 0) continue;
        const e = ease(k), off = (1 - e) * (1 - e);
        for (const q of pc.pts) {
          if ((pc.kind === "pipe" || pc.kind === "pop") && q.ord > k) continue;
          const p = [q.p[0] + pc.from[0] * off, q.p[1] + pc.from[1] * off, q.p[2] + pc.from[2] * off];
          const s = cam.project(p); if (!s) continue;
          if (q.glow) {                                             // leuchtet selbst
            const fl = 0.85 + 0.15 * Math.sin(T * 9 + q.p[0] * 20);
            g.set(s[0], s[1], "●", S3.hsl(q.c[0], q.c[1], q.c[2] * fl + 8), s[2] + 0.01);
            continue;
          }
          if (pc.kind === "lights") {                               // bunte Lichter, blinken im Lauf
            const c = CANDY[(q.li + Math.floor(T * 3)) % CANDY.length], on = (q.li + Math.floor(T * 3)) % 3 !== 0;
            g.set(s[0], s[1], on ? "●" : "•", S3.hsl(c[0], c[1], on ? 68 : 30), s[2] + 0.02);
            continue;
          }
          const n = cam.rotN(q.n), l = clamp(0.25 + 0.85 * S3.light(n, L, q.two));
          if (q.snow) { g.set(s[0], s[1], l > 0.7 ? ":" : ".", S3.hsl(215, 30, 45 + l * 30), s[2]); continue; }
          const ch = q.c === ICING ? (l > 0.5 ? "●" : "•") : l > 0.7 ? "#" : l > 0.5 ? "%" : l > 0.35 ? "=" : ":";
          g.set(s[0], s[1], ch, S3.hsl(q.c[0], q.c[1], Math.min(97, q.c[2] * (0.45 + l * 0.7))), s[2]);
        }
      }
      // leiser Schneefall
      for (let i = 0; i < 90; i++) {
        const y = (hash(i, 5) * R + T * (2 + hash(i, 6) * 2)) % R, x = (hash(i, 7) * W + Math.sin(T * 0.7 + i) * 2 + W) % W;
        g.set(x, y, "·", "rgba(255,255,255,.7)", 100);
      }
      // Ausblenden vor dem Neustart
      if (t > LOOP - 1) { const a = t - (LOOP - 1); for (let i = 0; i < g.ch.length; i++) if (ASCII.hash(i, Math.floor(t * 10)) < a) g.ch[i] = " "; }
    },
  });
})();
