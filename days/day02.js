// Türchen 2: Der Schlitten fliegt in 3D durch den Schnee, Rudolphs Nase leuchtet den Weg.
// Alle Figuren bestehen aus Punkten auf einfachen Körpern (Ellipsoid, Zylinder, Kegel, Kiste).
// Jedes Bild: Punkte bewegen/drehen -> perspektivisch projizieren -> z-Buffer entscheidet.
(() => {
  let seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const DEN = 2000;                                  // Punkte pro Flächeneinheit
  const nrm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

  // ---------- Bausteine ----------
  // jeder Punkt: p (Position), n (Normale), c ([Farbton, Sättigung, Helligkeit]), leg (für Beinbewegung)
  function ellipsoid(out, c, r, col, keep = () => true, extra = {}) {
    const area = 4 * Math.PI * Math.pow((Math.pow(r[0] * r[1], 1.6) + Math.pow(r[0] * r[2], 1.6) + Math.pow(r[1] * r[2], 1.6)) / 3, 1 / 1.6);
    const n = Math.max(30, Math.round(area * DEN)), ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n, rr = Math.sqrt(1 - y * y), a = i * ga;
      const d = [Math.cos(a) * rr, y, Math.sin(a) * rr];
      const p = [c[0] + d[0] * r[0], c[1] + d[1] * r[1], c[2] + d[2] * r[2]];
      if (keep(p, d)) out.push({ p, n: nrm([d[0] / r[0], d[1] / r[1], d[2] / r[2]]), c: col, ...extra });
    }
  }
  function tube(out, a, b, r0, r1, col, extra = {}, dens = 42) {             // Zylinder oder Kegel (r1 = 0)
    const ax = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...ax), d = nrm(ax);
    const u = nrm(Math.abs(d[1]) < 0.9 ? [d[2], 0, -d[0]] : [1, 0, 0]);
    const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const rings = Math.max(2, Math.ceil(len * dens)), per = Math.max(4, Math.ceil(Math.max(r0, r1) * 2 * Math.PI * dens));
    for (let i = 0; i <= rings; i++) {
      const s = i / rings, r = r0 + (r1 - r0) * s;
      for (let k = 0; k < per; k++) {
        const ang = (k / per) * Math.PI * 2 + i * 0.4, cs = Math.cos(ang), sn = Math.sin(ang);
        const n = [u[0] * cs + v[0] * sn, u[1] * cs + v[1] * sn, u[2] * cs + v[2] * sn];
        out.push({ p: [a[0] + ax[0] * s + n[0] * r, a[1] + ax[1] * s + n[1] * r, a[2] + ax[2] * s + n[2] * r], n, c: col, ...extra });
      }
    }
  }
  function box(out, c, h, col) {
    for (let f = 0; f < 6; f++) {
      const ax = f >> 1, sg = f & 1 ? 1 : -1, o1 = (ax + 1) % 3, o2 = (ax + 2) % 3;
      const n1 = Math.ceil(h[o1] * 2 * 30), n2 = Math.ceil(h[o2] * 2 * 30);
      for (let i = 0; i <= n1; i++) for (let j = 0; j <= n2; j++) {
        const p = [...c], n = [0, 0, 0];
        p[ax] += sg * h[ax]; p[o1] += (i / n1 * 2 - 1) * h[o1]; p[o2] += (j / n2 * 2 - 1) * h[o2]; n[ax] = sg;
        // goldenes Geschenkband: Kreuz in der Mitte jeder Fläche
        const ribbon = Math.abs(i / n1 - 0.5) < 0.1 || Math.abs(j / n2 - 0.5) < 0.1;
        out.push({ p, n, c: ribbon ? GOLD : col });
      }
    }
  }
  const curve = (out, fn, r, col, steps = 60) => { for (let i = 0; i < steps; i++) tube(out, fn(i / steps), fn((i + 1) / steps), r, r, col); };

  const RED = [358, 80, 46], DRED = [355, 75, 32], GOLD = [44, 90, 55], WHITE = [210, 15, 92], SKIN = [24, 60, 72];
  const BROWN = [26, 55, 38], LBROWN = [30, 45, 62], DARK = [20, 30, 18], ANTLER = [40, 30, 80], GREEN = [140, 50, 34];

  // ---------- Schlitten mit Weihnachtsmann (x = vorne, y = oben, z = rechts) ----------
  const sleigh = [];
  ellipsoid(sleigh, [0, 0.3, 0], [1.0, 0.45, 0.5], RED, p => p[1] > 0.02 && p[1] < 0.55);         // Wanne
  ellipsoid(sleigh, [-0.78, 0.55, 0], [0.24, 0.5, 0.5], DRED, p => p[1] > 0.1 && p[0] < -0.7);    // hohe Rückenlehne
  curve(sleigh, s => { const a = s * Math.PI * 2; return [0.83 * Math.cos(a), 0.55, 0.415 * Math.sin(a)]; }, 0.035, GOLD, 80); // Goldrand
  for (const z of [-0.36, 0.36]) {
    curve(sleigh, s => [-0.95 + s * 1.85, -0.15, z], 0.03, GOLD, 30);                              // Kufe
    curve(sleigh, s => { const a = -Math.PI / 2 + s * Math.PI * 1.25; return [0.9 + Math.cos(a) * 0.25, 0.1 + Math.sin(a) * 0.25, z]; }, 0.03, GOLD, 30); // Locke vorne
    for (const x of [-0.55, 0.45]) tube(sleigh, [x, -0.15, z], [x, 0.12, z], 0.025, 0.025, GOLD);
  }
  ellipsoid(sleigh, [-0.5, 0.78, 0], [0.32, 0.34, 0.3], [30, 40, 35]);                             // Sack
  box(sleigh, [-0.88, 0.72, 0.22], [0.12, 0.12, 0.12], [140, 60, 38]);                              // Geschenke
  box(sleigh, [-0.82, 0.66, -0.24], [0.1, 0.1, 0.1], [210, 60, 45]);
  box(sleigh, [-0.3, 0.95, 0.15], [0.09, 0.09, 0.09], [300, 50, 50]);
  ellipsoid(sleigh, [0.05, 0.78, 0], [0.3, 0.36, 0.32], RED);                                       // Santa: Körper
  curve(sleigh, s => { const a = s * Math.PI * 2; return [0.05 + 0.29 * Math.cos(a), 0.72, 0.31 * Math.sin(a)]; }, 0.03, DARK, 50); // Gürtel
  ellipsoid(sleigh, [0.1, 1.24, 0], [0.16, 0.17, 0.16], SKIN);                                      // Kopf
  ellipsoid(sleigh, [0.2, 1.12, 0], [0.1, 0.17, 0.16], WHITE, p => p[0] > 0.18);                    // Bart
  tube(sleigh, [0.08, 1.36, 0], [-0.12, 1.72, 0], 0.16, 0.01, RED);                                 // Mütze
  curve(sleigh, s => { const a = s * Math.PI * 2; return [0.08 + 0.17 * Math.cos(a), 1.36, 0.17 * Math.sin(a)]; }, 0.04, WHITE, 40);
  ellipsoid(sleigh, [-0.13, 1.74, 0], [0.06, 0.06, 0.06], WHITE);                                   // Bommel
  for (const z of [-0.26, 0.26]) {
    tube(sleigh, [0.08, 0.98, z], [0.45, 0.85, z * 0.6], 0.07, 0.06, RED);                          // Arme
    ellipsoid(sleigh, [0.48, 0.85, z * 0.6], [0.06, 0.06, 0.06], [0, 0, 20]);                        // Handschuhe
  }
  const HANDS = [[0.5, 0.85, -0.16], [0.5, 0.85, 0.16]];

  // ---------- Rentier ----------
  function reindeer(rudolph) {
    const d = [];
    ellipsoid(d, [0, 0.55, 0], [0.45, 0.2, 0.17], BROWN);                                            // Körper
    ellipsoid(d, [0.05, 0.47, 0], [0.38, 0.12, 0.14], LBROWN, p => p[1] < 0.45);                     // heller Bauch
    tube(d, [0.32, 0.62, 0], [0.55, 0.92, 0], 0.1, 0.08, BROWN);                                     // Hals
    ellipsoid(d, [0.64, 0.98, 0], [0.18, 0.09, 0.08], BROWN);                                        // Kopf
    ellipsoid(d, [0.6, 1.03, 0.07], [0.02, 0.02, 0.02], DARK); ellipsoid(d, [0.6, 1.03, -0.07], [0.02, 0.02, 0.02], DARK); // Augen
    for (const z of [-1, 1]) {
      tube(d, [0.55, 1.06, z * 0.05], [0.45, 1.32, z * 0.16], 0.015, 0.012, ANTLER);                // Geweih
      tube(d, [0.5, 1.18, z * 0.1], [0.62, 1.3, z * 0.13], 0.012, 0.01, ANTLER);
      tube(d, [0.47, 1.26, z * 0.14], [0.36, 1.36, z * 0.2], 0.012, 0.01, ANTLER);
      ellipsoid(d, [0.52, 1.07, z * 0.1], [0.05, 0.02, 0.04], LBROWN);                               // Ohren
      tube(d, [0.3, 0.6, z * 0.18], [0.3, 0.6, z * 0.18], 0.02, 0.02, GOLD);
    }
    curve(d, s => { const a = s * Math.PI * 2; return [0.25, 0.55 + 0.21 * Math.sin(a), 0.18 * Math.cos(a)]; }, 0.022, RED, 40); // Geschirr
    ellipsoid(d, [-0.45, 0.62, 0], [0.06, 0.06, 0.05], WHITE);                                       // Schwänzchen
    // Beine: Drehpunkt an der Hüfte, Phase für den Galopp
    [[0.3, 0.12, 0], [0.3, -0.12, 0.6], [-0.3, 0.12, Math.PI], [-0.3, -0.12, Math.PI + 0.6]].forEach(([x, z, ph]) => {
      const leg = { pivot: [x, 0.45], ph };
      tube(d, [x, 0.45, z], [x + 0.05, 0.2, z], 0.05, 0.04, BROWN, { leg });
      tube(d, [x + 0.05, 0.2, z], [x, 0.02, z], 0.035, 0.03, BROWN, { leg });
      ellipsoid(d, [x, 0.0, z], [0.04, 0.03, 0.04], DARK, () => true, { leg });
    });
    if (rudolph) ellipsoid(d, [0.83, 0.97, 0], [0.045, 0.045, 0.045], [0, 100, 60], () => true, { glow: true });
    else ellipsoid(d, [0.82, 0.97, 0], [0.03, 0.03, 0.03], DARK);
    return d;
  }
  // Gespann: Schlitten hinten, zwei Rentiere nebeneinander, Rudolph vorne
  const TEAM = [
    { pts: sleigh, at: [0, 0, 0], bob: 0 },
    { pts: reindeer(false), at: [2.0, 0.15, -0.35], bob: 0.5 },
    { pts: reindeer(false), at: [2.0, 0.15, 0.35], bob: 1.9 },
    { pts: reindeer(true), at: [3.3, 0.25, 0], bob: 3.1 },
  ];
  const NOSE = [3.3 + 0.86, 0.25 + 0.97, 0];

  // ---------- Landschaft ----------
  const ground = [];
  const G = -5;                                                      // Höhe des Schneefelds
  for (let k = 0; k < 11; k++) {                                     // verschneite Tannen
    const x = (rnd() * 2 - 1) * 16, z = -24 + rnd() * 18, h = 2.4 + rnd() * 1.6;
    for (let lvl = 0; lvl < 3; lvl++) {
      const tmp = [];
      tube(tmp, [x, G + h * (0.2 + lvl * 0.25), z], [x, G + h * (0.6 + lvl * 0.25), z], h * (0.4 - lvl * 0.09), 0.02, GREEN, {}, 12);
      for (const q of tmp) ground.push({ ...q, c: q.n[1] > 0.2 && rnd() < 0.65 ? [210, 20, 92] : GREEN });
    }
    tube(ground, [x, G, z], [x, G + h * 0.25, z], 0.14, 0.12, BROWN, {}, 14);
  }

  // ---------- Schnee ----------
  const SNOW = Array.from({ length: 800 }, () => ({ x: (rnd() * 2 - 1) * 16, y: rnd() * 12 - 5, z: -30 + rnd() * 37, sp: 0.5 + rnd() * 0.8, ph: rnd() * 6.28 }));

  const RAMP = " .:-=+*#%@";
  let FIELD = null, TREES = null;
  // Farbtexte zwischenspeichern: einen String pro Bild und Punkt zu bauen ist teuer
  const CC = new Map();
  const hsl = (h, s, l) => { const k = h * 1e6 + s * 1e3 + Math.round(l); let v = CC.get(k); if (!v) CC.set(k, v = `hsl(${h},${s}%,${Math.round(l)}%)`); return v; };
  const CONE = Array.from({ length: 21 }, (_, i) => { const k = i / 20; return `rgba(255,${Math.round(110 + k * 120)},${Math.round(80 + k * 80)},${(0.35 + k * 0.65).toFixed(2)})`; });
  const LIGHT = nrm([-0.5, 0.65, 0.55]);                             // Mondlicht von links oben
  const FILL = nrm([0.6, 0.2, 0.8]);

  registerDay(2, {
    cols: 160, rows: 90,
    caption: "Türchen 2",
    frame(g, t) {
      const { clamp, hash, stars, disc } = ASCII;
      const W = g.cols, H = g.rows, F = 190, cx = W / 2, cy = H * 0.45;
      // Kamera bei (0, 0, 12), schaut leicht nach oben
      const pitch = -0.04, cp = Math.cos(pitch), sp = Math.sin(pitch);
      const project = p => {
        const Y = p[1], fwd = 12 - p[2];
        const yc = Y * cp + fwd * sp, f = fwd * cp - Y * sp;
        if (f < 0.5) return null;
        return [cx + F * p[0] / f, cy - F * yc / f * 0.6, -f];
      };
      const shade = (n, base) => clamp(0.18 + 0.72 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) + 0.3 * Math.max(0, n[0] * FILL[0] + n[1] * FILL[1] + n[2] * FILL[2]));

      // Himmel
      stars(g, t, 260, 2);
      for (let i = 0; i < 160; i++) {                                // Mondschein-Hof
        const a = hash(i, 1) * 6.28, r = 11 + hash(i, 2) * 9;
        g.set(128 + Math.cos(a) * r, 15 + Math.sin(a) * r * 0.6, "·", `rgba(230,235,255,${0.25 * (1 - (r - 11) / 9)})`, -1950);
      }
      disc(g, 128, 15, 11, 6.6, (dx, dy, x, y) => {
        const crater = hash(Math.floor(x / 2), Math.floor(y / 2), 9) > 0.8 ? 0.2 : 0;
        const l = clamp(0.85 - dx * 0.2 - dy * 0.2 - crater);
        return [l > 0.6 ? "●" : l > 0.35 ? "•" : "·", `hsl(50,30%,${55 + l * 40}%)`];
      }, -1900);

      // Schneefeld: für jede Zelle unter dem Horizont ausrechnen, wo der Blick den Boden trifft.
      // Das Feld bewegt sich nicht, also nur einmal berechnen und dann wiederverwenden.
      if (!FIELD) {
        FIELD = [];
        for (let row = 0; row < H; row++) {
          const k = (cy - row) / (F * 0.6);
          const den = sp - k * cp; if (den <= 0.0005) continue;
          const fwd = -G * (cp + k * sp) / den; if (fwd <= 0 || fwd > 120) continue;
          const f = fwd * cp - G * sp, fog = clamp(1 - fwd / 70);
          for (let col = 0; col < W; col++) {
            const x = (col - cx) * f / F, z = 12 - fwd;
            const n = hash(Math.floor(x * 1.5), Math.floor(z * 1.5), 5), drift = 0.5 + 0.5 * Math.sin(x * 0.4 + z * 0.3);
            const l = clamp(0.25 + drift * 0.35 + (n - 0.5) * 0.2) * (0.35 + 0.65 * fog);
            if (hash(col, row, 7) > 0.35 + l * 0.6) continue;           // locker gestreut, spart Zeichen
            FIELD.push([col, row, fwd > 40 ? "_" : RAMP[Math.max(1, Math.round(l * 5))], `hsl(220,${25 + fog * 10}%,${12 + l * 55}%)`, -1100 - fwd * 0.001, n > 0.985 ? x * 7 + z : null]);
          }
        }
      }
      for (const [col, row, ch, color, d, sp2] of FIELD) {
        if (sp2 !== null && Math.sin(t * 3 + sp2) > 0.3) g.set(col, row, "*", "#ffffff", d);   // Glitzern im Schnee
        else g.set(col, row, ch, color, d);
      }
      // ferne Hügel am Horizont
      const hz = cy - F * 0.6 * sp / cp;
      for (let col = 0; col < W; col++) {
        const hh = 3 + 2.5 * Math.sin(col * 0.05 + 1) + 1.5 * Math.sin(col * 0.13);
        for (let r = 0; r < hh; r++) g.set(col, hz - r, r > hh - 1 ? "^" : ".", r > hh - 1 ? "#9aa8d8" : "#3a4470", -1200);
      }
      if (!TREES) {                                                 // Tannen stehen still: einmal projizieren
        const zb = new Map();
        for (const q of ground) {
          const sc = project(q.p); if (!sc) continue;
          const key = Math.round(sc[1]) * 1000 + Math.round(sc[0]);
          if (zb.has(key) && zb.get(key)[4] > sc[2]) continue;
          const l = shade(q.n);
          zb.set(key, [sc[0], sc[1], RAMP[Math.max(1, Math.round(l * 9))], hsl(q.c[0], q.c[1], q.c[2] * (0.3 + l * 0.7)), sc[2]]);
        }
        TREES = [...zb.values()];
      }
      for (const [x, y, ch, col, d] of TREES) g.set(x, y, ch, col, -1000 + d * 0.01);

      // Flugbahn: Ellipse vor der Kamera, mit Auf und Ab
      const A = t * 0.32;
      const pos = a => [3.7 * Math.cos(a), 1.4 + 0.35 * Math.sin(2 * a), 2.6 * Math.sin(a) - 1.5];
      const P = pos(A), P2 = pos(A + 0.01);
      const yawAt = a => { const p0 = pos(a), p1 = pos(a + 0.01); return Math.atan2(-(p1[2] - p0[2]), p1[0] - p0[0]); };
      const yaw = yawAt(A), turn = yawAt(A + 0.05) - yaw;
      const roll = clamp(-turn * 6, -0.45, 0.45), pitchUp = Math.atan2(P2[1] - P[1], Math.hypot(P2[0] - P[0], P2[2] - P[2]));
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll), cpu = Math.cos(pitchUp), spu = Math.sin(pitchUp);
      // lokale Gespann-Koordinaten -> Welt (Neigen, Rollen in der Kurve, Drehen, Verschieben)
      const toWorld = v => {
        let x = v[0] * cpu - v[1] * spu, y = v[0] * spu + v[1] * cpu, z = v[2];
        const y2 = y * cr - z * sr, z2 = y * sr + z * cr;
        return [P[0] + x * cyw + z2 * syw, P[1] + y2, P[2] - x * syw + z2 * cyw];
      };
      const toWorldN = v => {
        let x = v[0] * cpu - v[1] * spu, y = v[0] * spu + v[1] * cpu, z = v[2];
        const y2 = y * cr - z * sr, z2 = y * sr + z * cr;
        return [x * cyw + z2 * syw, y2, -x * syw + z2 * cyw];
      };

      // Drehmatrix einmal pro Bild aus toWorldN bauen, dann pro Punkt nur noch multiplizieren
      const ex = toWorldN([1, 0, 0]), ey = toWorldN([0, 1, 0]), ez = toWorldN([0, 0, 1]);
      for (const part of TEAM) {
        const bob = Math.sin(t * 7 + part.bob) * 0.05;
        for (const q of part.pts) {
          let lx = q.p[0], ly = q.p[1];
          if (q.leg) {                                              // Galopp: Bein um die Hüfte schwingen
            const a = Math.sin(t * 7 + part.bob + q.leg.ph) * 0.55, dx = lx - q.leg.pivot[0], dy = ly - q.leg.pivot[1];
            const ca = Math.cos(a), sa = Math.sin(a);
            lx = q.leg.pivot[0] + dx * ca - dy * sa; ly = q.leg.pivot[1] + dx * sa + dy * ca;
          }
          lx += part.at[0]; ly += part.at[1] + bob; const lz = q.p[2] + part.at[2];
          const wx = P[0] + ex[0] * lx + ey[0] * ly + ez[0] * lz;
          const wy = P[1] + ex[1] * lx + ey[1] * ly + ez[1] * lz;
          const wz = P[2] + ex[2] * lx + ey[2] * ly + ez[2] * lz;
          const fwd = 12 - wz, f = fwd * cp - wy * sp; if (f < 0.5) continue;
          const sx = cx + F * wx / f, sy = cy - F * (wy * cp + fwd * sp) / f * 0.6;
          if (q.glow) {
            const pulse = 0.75 + 0.25 * Math.sin(t * 6);
            g.set(sx, sy, "@", hsl(0, 100, 55 + pulse * 25), -f + 0.05);
            continue;
          }
          const n = q.n;
          const nx = ex[0] * n[0] + ey[0] * n[1] + ez[0] * n[2], ny = ex[1] * n[0] + ey[1] * n[1] + ez[1] * n[2], nz = ex[2] * n[0] + ey[2] * n[1] + ez[2] * n[2];
          const l = clamp(0.18 + 0.72 * Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) + 0.3 * Math.max(0, nx * FILL[0] + ny * FILL[1] + nz * FILL[2]));
          g.set(sx, sy, l > 0.45 ? "●" : l > 0.25 ? "•" : "·", hsl(q.c[0], q.c[1], q.c[2] * (0.35 + l * 0.85)), -f);
        }
      }
      // Zügel: von Santas Händen zum Geschirr, leicht durchhängend
      for (const [i, hnd] of HANDS.entries()) {
        const a = toWorld(hnd), b = toWorld([2.25, 0.85, i ? 0.35 : -0.35]);
        for (let k = 0; k <= 40; k++) {
          const s = k / 40, p = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s - Math.sin(s * Math.PI) * 0.18, a[2] + (b[2] - a[2]) * s];
          const sc = project(p); if (sc) g.set(sc[0], sc[1], "-", "hsl(355,70%,45%)", sc[2]);
        }
      }

      // Lichtkegel aus Rudolphs Nase: Punkte im Kegel, vorne hell, hinten schwach
      const nose = toWorld(NOSE), dir = toWorldN(nrm([1, -0.18, 0]));
      const u = nrm([dir[2], 0, -dir[0]]), v = [dir[1] * u[2] - dir[2] * u[1], dir[2] * u[0] - dir[0] * u[2], dir[0] * u[1] - dir[1] * u[0]];
      const LEN = 5, pulse = 0.85 + 0.15 * Math.sin(t * 6);
      for (let i = 0; i < 2600; i++) {
        const s = Math.pow(hash(i, 21), 0.7) * LEN, rad = 0.05 + s * 0.32;
        const a = hash(i, 22) * 6.28, r = Math.sqrt(hash(i, 23)) * rad;
        const p = [0, 1, 2].map(j => nose[j] + dir[j] * s + (u[j] * Math.cos(a) + v[j] * Math.sin(a)) * r);
        const sc = project(p); if (!sc) continue;
        const k = (1 - s / LEN) * (1 - r / rad * 0.6) * pulse;
        g.set(sc[0], sc[1], k > 0.6 ? "•" : k > 0.3 ? ":" : "·", CONE[Math.round(clamp(k) * 20)], -500 + sc[2] * 0.01);
      }

      // Schnee in 3D; Flocken im Lichtkegel glühen warm
      for (const f of SNOW) {
        const y = ((f.y - t * f.sp) % 12 + 12) % 12 - 5;
        const p = [f.x + Math.sin(t * 0.6 + f.ph) * 0.4 + t * 0.15 % 32 - 0, y, f.z];
        p[0] = ((p[0] + 16) % 32 + 32) % 32 - 16;
        const sc = project(p); if (!sc) continue;
        const rel = [p[0] - nose[0], p[1] - nose[1], p[2] - nose[2]];
        const along = rel[0] * dir[0] + rel[1] * dir[1] + rel[2] * dir[2];
        const off = Math.hypot(rel[0] - dir[0] * along, rel[1] - dir[1] * along, rel[2] - dir[2] * along);
        const lit = along > 0 && along < LEN && off < 0.05 + along * 0.32;
        const near = -sc[2] < 7, mid = -sc[2] < 13;
        g.set(sc[0], sc[1], near ? "*" : mid ? "+" : ".", lit ? "#ffd2a0" : `rgba(235,240,255,${near ? 0.95 : mid ? 0.75 : 0.5})`, sc[2]);
      }
    },
  });
})();
