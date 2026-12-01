// Türchen 4: Eine Schneekugel mit dem Bergstädtchen Erice (Sizilien).
// Die Kugel dreht sich langsam: erst sieht man den Berg mit seinen Klippen von der Seite, dann das Kastell.
// Eine linsenförmige Wolke zieht auf, legt sich auf den Berg und hüllt alles in Nebel.
// Dann wird die Kugel geschüttelt, Schnee und Nebel wirbeln herum und setzen sich langsam wieder.
(() => {
  const { S3, hash } = ASCII;
  const LOOP = 26;
  const TOP = 0.2, BASE = -0.6, RAD = 0.8;               // Plateauhöhe, Boden der Kugel, Radius des Bodens
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

  // ---------- Berg als Höhenfeld ----------
  // Plateau (Ellipse) mit steilen Kalkklippen nach +x (Süden) und bewaldetem Hang nach -x
  function height(x, z) {
    const dx = x / 0.36, dz = (z + 0.02) / 0.3, d = Math.hypot(dx, dz);
    const cliff = Math.min(1, Math.max(0, (x + 0.02) / 0.3));                 // 1 = Klippenseite
    const w = 0.32 - 0.22 * cliff;
    let h;
    if (d <= 1) h = TOP + 0.012 * Math.sin(x * 30) * Math.cos(z * 25);
    else {
      const k = (d - 1) * 0.34 / w;
      const f = cliff > 0.5 ? (k < 0.35 ? 1 - k * 1.6 : 0.44 * Math.exp(-(k - 0.35) * 2.4)) : Math.exp(-k * k * 1.4);
      h = BASE + (TOP - BASE) * f;
      h += 0.02 * Math.sin(x * 23 + z * 9) * (1 - f) * 2 * f;                 // Rippen und Terrassen
      if (cliff > 0.5 && k < 0.5) h += 0.018 * Math.sin(Math.atan2(dz, dx) * 26);
    }
    // Felsnadel mit der Torretta Pepoli
    const ps = Math.hypot(x - 0.46, z - 0.22);
    if (ps < 0.13) h = Math.max(h, -0.1 - Math.max(0, ps - 0.05) * 6);
    const r = Math.hypot(x, z);
    h = BASE + (h - BASE) * (1 - smooth(0.6, 0.78, r));
    return Math.max(BASE, h);
  }
  const grad = (x, z, e = 0.01) => [(height(x + e, z) - height(x - e, z)) / (2 * e), (height(x, z + e) - height(x, z - e)) / (2 * e)];

  const PTS = [];
  const ROCK = [38, 22, 74], ROCK2 = [30, 30, 58], GREEN = [105, 40, 34], GREEN2 = [125, 35, 26], SNOW = [210, 25, 92], DRY = [40, 45, 55];
  const STEP = 0.011;
  for (let x = -RAD; x <= RAD; x += STEP) for (let z = -RAD; z <= RAD; z += STEP) {
    if (x * x + z * z > RAD * RAD) continue;
    const h = height(x, z), [gx, gz] = grad(x, z), slope = Math.hypot(gx, gz);
    const n = S3.nrm([-gx, 1, -gz]), nz = hash(Math.round(x * 300), Math.round(z * 300), 3);
    let c;
    if (h < BASE + 0.015) c = SNOW;
    else if (slope > 2.2) c = nz > 0.75 ? ROCK2 : ROCK;
    else if (x > 0.25 && h < TOP - 0.15 && nz > 0.55) c = DRY;                 // trockene Hänge unter den Klippen
    else c = nz > 0.5 ? GREEN : GREEN2;
    PTS.push({ p: [x, h, z], n, c, tree: c === GREEN || c === GREEN2 });
    // steile Stellen senkrecht auffüllen, damit die Klippen keine Löcher haben
    const hn = Math.min(height(x + STEP, z), height(x - STEP, z), height(x, z + STEP), height(x, z - STEP));
    if (h - hn > STEP * 1.5) {
      const hn2 = S3.nrm([-gx, 0.15, -gz]);
      for (let y = h - STEP; y > hn; y -= STEP * 0.9) {
        const s = hash(Math.round(x * 300), Math.round(y * 300), 4);
        PTS.push({ p: [x, y, z], n: hn2, c: s > 0.8 ? ROCK2 : ROCK, strata: Math.round(y * 90) % 3 === 0 });
      }
    }
  }
  // ---------- Bauwerke ----------
  const STONE = [36, 22, 70], STONE2 = [34, 18, 60], WHITE = [40, 15, 92], ROOF = [18, 55, 50], DARK = [0, 0, 12];
  const B = (c, h, col, dens = 110) => S3.box(PTS, c, h, col, { dens });
  const crenels = (cx, cy, cz, hx, hz, col) => {                           // Zinnen rundum
    for (let a = -hx; a <= hx + 1e-6; a += 0.028) { B([cx + a, cy + 0.008, cz - hz], [0.007, 0.008, 0.007], col, 160); B([cx + a, cy + 0.008, cz + hz], [0.007, 0.008, 0.007], col, 160); }
    for (let a = -hz; a <= hz + 1e-6; a += 0.028) { B([cx - hx, cy + 0.008, cz + a], [0.007, 0.008, 0.007], col, 160); B([cx + hx, cy + 0.008, cz + a], [0.007, 0.008, 0.007], col, 160); }
  };
  const tower = (cx, cz, base, hx, hy, hz, col) => { B([cx, base + hy, cz], [hx, hy, hz], col); crenels(cx, base + 2 * hy, cz, hx, hz, col); };
  // Castello di Venere an der Klippenkante: hoher Turm, Mauern, zweiter Turm
  tower(0.24, -0.15, TOP, 0.065, 0.2, 0.065, STONE);
  B([0.27, TOP + 0.06, -0.01], [0.035, 0.06, 0.12], STONE2); crenels(0.27, TOP + 0.12, -0.01, 0.035, 0.12, STONE2);
  B([0.13, TOP + 0.05, -0.2], [0.09, 0.05, 0.03], STONE2); crenels(0.13, TOP + 0.1, -0.2, 0.09, 0.03, STONE2);
  tower(0.25, 0.13, TOP, 0.05, 0.12, 0.05, STONE);
  // Torri del Balio: breiter Bau mit Zinnen und schlankem Turm
  tower(0.07, 0.07, TOP, 0.08, 0.07, 0.06, STONE);
  tower(-0.01, -0.06, TOP, 0.045, 0.14, 0.045, STONE2);
  // Städtchen auf dem Plateau: kleine Häuser mit Ziegeldächern, eine Kirche mit Kuppel
  for (let i = 0; i < 18; i++) {
    const x = -0.3 + hash(i, 1, 44) * 0.26, z = -0.24 + hash(i, 2, 44) * 0.44, s = 0.028 + hash(i, 3, 44) * 0.022;
    if (Math.hypot(x / 0.36, (z + 0.02) / 0.3) > 0.85) continue;
    B([x, TOP + s, z], [s, s, s * 0.8], hash(i, 4, 44) > 0.5 ? WHITE : STONE, 120);
    B([x, TOP + 2 * s + 0.004, z], [s + 0.004, 0.005, s * 0.8 + 0.004], ROOF, 140);
  }
  B([-0.16, TOP + 0.05, 0.12], [0.05, 0.05, 0.04], WHITE);
  S3.ellipsoid(PTS, [-0.16, TOP + 0.1, 0.12], [0.04, 0.045, 0.04], STONE, { den: 30000, keep: p => p[1] > TOP + 0.098 });
  // Torretta Pepoli auf der Felsnadel: weißes Haus, runder Turm mit Schachbrett-Band und Zinnen
  B([0.43, -0.1 + 0.045, 0.19], [0.06, 0.045, 0.04], WHITE);
  B([0.5, -0.1 + 0.07, 0.17], [0.03, 0.07, 0.03], [40, 30, 78]);
  S3.tube(PTS, [0.47, -0.1, 0.25], [0.47, 0.06, 0.25], 0.033, 0.033, [40, 35, 72], { dens: 200 });
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * Math.PI * 2, cr = 0.034;
    for (const [dy, off] of [[0.006, 0], [0.016, 1]]) {
      const p = [0.47 + Math.cos(a) * cr, 0.06 + dy, 0.25 + Math.sin(a) * cr];
      PTS.push({ p, n: [Math.cos(a), 0, Math.sin(a)], c: (Math.floor(i / 2) + off) % 2 ? DARK : WHITE });
    }
    if (i % 6 < 3) for (const dy of [0.028, 0.036]) PTS.push({ p: [0.47 + Math.cos(a) * cr, 0.06 + dy, 0.25 + Math.sin(a) * cr], n: [Math.cos(a), 0, Math.sin(a)], c: [40, 35, 78] });
  }
  // ein paar Pinien als dunkle Kugeln auf dem Plateau und am Hang
  for (let i = 0; i < 40; i++) {
    const x = -0.6 + hash(i, 1, 55) * 1.0, z = -0.6 + hash(i, 2, 55) * 1.2;
    if (x * x + z * z > 0.36 || x > 0.2) continue;
    const y = height(x, z);
    if (y < BASE + 0.05) continue;
    S3.ellipsoid(PTS, [x, y + 0.03, z], [0.035, 0.03, 0.035], hash(i, 3, 55) > 0.5 ? GREEN : GREEN2, { den: 9000 });
  }
  // ---------- Sockel ----------
  const WOOD = [16, 50, 26], GOLD = [44, 80, 55];
  S3.tube(PTS, [0, -0.72, 0], [0, -1.0, 0], 0.84, 0.96, WOOD, { dens: 46 });
  S3.tube(PTS, [0, -0.7, 0], [0, -0.75, 0], 0.83, 0.85, GOLD, { dens: 60 });
  S3.tube(PTS, [0, -0.98, 0], [0, -1.04, 0], 0.97, 0.98, GOLD, { dens: 46 });
  for (const q of PTS) if (q.c === WOOD || q.c === GOLD) q.base = true;

  // ---------- Wolke, Nebel und Schnee als Teilchen ----------
  const FOG = [], FLAKES = [];
  for (let i = 0; i < 2600; i++) {
    // Linsenwolke über dem Berg (Lagen wie im Foto)
    const a = hash(i, 1, 71) * Math.PI * 2, r = Math.sqrt(hash(i, 2, 71));
    const lens = [0.05 + Math.cos(a) * r * 0.74, 0.5 + (hash(i, 3, 71) - 0.5) * 0.12 * (1 - r * r), Math.sin(a) * r * 0.55];
    // Nebel, der den Berg ganz einhüllt
    let fx = (hash(i, 4, 71) - 0.5) * 1.4, fz = (hash(i, 5, 71) - 0.5) * 1.4;
    if (fx * fx + fz * fz > 0.4) { fx *= 0.65; fz *= 0.65; }
    const fy = Math.max(height(fx, fz), BASE + 0.15) + 0.01 + Math.pow(hash(i, 6, 71), 1.6) * 0.42;
    FOG.push({ lens, fog: [fx, fy, fz], tIn: 2.5 + hash(i, 7, 71) * 3.5, tDown: 6.5 + hash(i, 8, 71) * 3.5, tOut: 15 + hash(i, 9, 71) * 5,
      sw: [hash(i, 10, 71), hash(i, 11, 71), hash(i, 12, 71)], ch: hash(i, 13, 71) });
  }
  for (let i = 0; i < 700; i++) {
    let x, z, k = 0; do { x = (hash(i, 1 + k, 81) - 0.5) * 2 * RAD; z = (hash(i, 2 + k, 81) - 0.5) * 2 * RAD; k += 2; } while (x * x + z * z > RAD * RAD * 0.92);
    FLAKES.push({ rest: [x, height(x, z) + 0.012, z], sw: [hash(i, 9, 81), hash(i, 10, 81), hash(i, 11, 81)], dur: 4 + hash(i, 12, 81) * 6 });
  }
  // Wirbel-Lage eines Teilchens nach dem Schütteln (zufällig in der Kugel, dreht sich um die Achse)
  const swirl = (sw, t) => {
    const r = 0.15 + sw[0] * 0.72, y = -0.45 + sw[1] * 1.15, a = sw[2] * 6.28 + (t - 12.8) * (2.5 - sw[0] * 1.5);
    const rr = Math.min(r, Math.sqrt(Math.max(0.01, 0.85 - y * y)));
    return [Math.cos(a) * rr, y, Math.sin(a) * rr];
  };
  const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const FOGCOL = Array.from({ length: 11 }, (_, i) => `rgba(205,212,230,${(i / 10) * 0.85})`);
  const LENSCOL = Array.from({ length: 11 }, (_, i) => `rgba(150,158,182,${(i / 10) * 0.95})`);

  registerDay(4, {
    cols: 150, rows: 88,
    vary: true,
    caption: "Türchen 4",
    frame(g, T) {
      const { clamp, ease, stars } = ASCII;
      const W = g.cols, R = g.rows, t = T % LOOP;
      stars(g, T, 160, 4);

      // Schütteln: 12.8 – 14.6 s
      const shake = Math.sin(Math.PI * clamp((t - 12.8) / 1.8)) * (t > 12.8 && t < 14.6 ? 1 : 0);
      const yaw = -1.75 + (t / LOOP) * Math.PI * 2 + Math.sin(T * 31) * 0.1 * shake;
      const cam = S3.camera({ yaw, pitch: 0.32, dist: 6, F: 300, cx: W / 2 + Math.sin(T * 43) * 3.5 * shake, cy: R * 0.4 + Math.sin(T * 37) * 1.2 * shake, at: [0, 0, 0] });
      const L = S3.nrm([-0.35, 0.7, 0.6]);
      // Nebeldichte (0..1) über die Zeit, damit die Szene darunter etwas blasser wird
      const fogK = smooth(7, 10.5, t) * (1 - smooth(14.6, 20, t));

      for (const q of PTS) {
        const s = cam.project(q.p); if (!s) continue;
        const n = cam.rotN(q.n), l = clamp(0.22 + 0.85 * S3.light(n, L, true));
        let ch;
        if (q.c === SNOW) ch = l > 0.6 ? ":" : ".";
        else if (q.tree) ch = l > 0.7 ? "%" : l > 0.45 ? "#" : "*";
        else if (q.base) ch = l > 0.6 ? "=" : "-";
        else ch = q.strata ? "-" : l > 0.75 ? "@" : l > 0.55 ? "#" : l > 0.38 ? "=" : ":";
        const lum = q.c[2] * (0.4 + l * 0.75) * (q.base ? 1 : 1 - fogK * 0.35);
        g.set(s[0], s[1], ch, S3.hsl(q.c[0], q.c[1] * (q.base ? 1 : 1 - fogK * 0.6), Math.min(97, lum)), s[2]);
      }

      // Wolke und Nebel
      for (const f of FOG) {
        let p, a, lensy = false;
        if (t < f.tIn) continue;
        if (t < 12.8) {
          const kd = ease(clamp((t - f.tDown) / 2.2));
          const lens = [f.lens[0] + Math.sin(T * 0.3 + f.sw[0] * 6) * 0.02, f.lens[1], f.lens[2]];
          p = lerp3(lens, f.fog, kd);
          p[0] += Math.sin(T * 0.6 + f.sw[1] * 9) * 0.03 * kd; p[2] += Math.cos(T * 0.5 + f.sw[2] * 9) * 0.03 * kd;
          a = clamp((t - f.tIn) / 1.2); lensy = kd < 0.5;
        } else {
          const ks = ease(clamp((t - 12.8) / 0.9)), sp = swirl(f.sw, t);
          const settle = clamp((t - 14.6) / 6);
          p = lerp3(f.fog, sp, ks); p[1] -= settle * 0.35;
          a = 1 - clamp((t - f.tOut) / 2.5);
        }
        if (a <= 0) continue;
        const s = cam.project(p); if (!s) continue;
        const ai = Math.round(a * 10);
        g.set(s[0], s[1], lensy ? (f.ch > 0.5 ? "=" : "-") : f.ch > 0.6 ? "~" : f.ch > 0.25 ? ":" : "·", lensy ? LENSCOL[ai] : FOGCOL[ai], s[2] + 0.04);
      }

      // Schnee: liegt erst auf dem Berg, wirbelt beim Schütteln auf und rieselt zurück
      for (const fl of FLAKES) {
        let p = fl.rest;
        if (t > 12.8) {
          const ks = ease(clamp((t - 12.8) / 0.7)), sp = swirl(fl.sw, Math.min(t, 14.6));
          if (t < 14.6) p = lerp3(fl.rest, sp, ks);
          else {
            const u = clamp((t - 14.6) / fl.dur), e = 1 - (1 - u) * (1 - u);
            p = lerp3(sp, fl.rest, e);
            p[0] += Math.sin(T * 1.5 + fl.sw[0] * 9) * 0.03 * (1 - u); p[2] += Math.cos(T * 1.3 + fl.sw[1] * 9) * 0.03 * (1 - u);
          }
        }
        const s = cam.project(p); if (!s) continue;
        const flying = t > 12.8 && p !== fl.rest;
        g.set(s[0], s[1], flying ? (fl.sw[2] > 0.7 ? "*" : "•") : "·", flying ? "#ffffff" : "rgba(240,246,255,.85)", s[2] + 0.06);
      }

      // Glaskugel: Umriss mit Spiegelung
      const c0 = cam.project([0, 0, 0]), rx = 300 / Math.sqrt(36 - 1), ry = rx * 0.6;
      for (let i = 0; i < 520; i++) {
        const a = i / 520 * Math.PI * 2, x = c0[0] + Math.cos(a) * rx, y = c0[1] + Math.sin(a) * ry;
        if (Math.sin(a) > 0.83) continue;                                       // unten steckt die Kugel im Sockel
        const hl = Math.cos(a - 3.9);                                            // Glanz oben links
        g.set(x, y, hl > 0.85 ? "'" : "·", hl > 0.85 ? "rgba(255,255,255,.85)" : "rgba(190,215,255,.4)", 200);
      }
      for (let i = 0; i < 30; i++) {
        const a = 3.6 + i * 0.018;
        g.set(c0[0] + Math.cos(a) * rx * 0.86, c0[1] + Math.sin(a) * ry * 0.86, "`", "rgba(255,255,255,.35)", 200);
      }
      // Schild am Sockel
      const plate = cam.project([0, -0.86, 0]);
      g.text(Math.round(c0[0]) - 6, Math.round(plate[1]) + 5, " E R I C E ", "#f0c860", 300);
    },
  });
})();
