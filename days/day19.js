// Türchen 19: Schneeflocken-Kaleidoskop. Ein großer Eiskristall wächst Ast für Ast, Zweig für Zweig, sechsfach
// gespiegelt, bis er fast das ganze Bild füllt, dehnt sich noch ein Stück weiter aus, schimmert und zerspringt.
// Jeder neue Kristall hat eine andere Form und wird aus einer anderen Mischung von Farben gebaut.
(() => {
  const { hash, clamp, ease } = ASCII;
  const W = 180, R = 108, CX = W / 2, CY = R / 2;
  const LOOP = 30, GROW = 16, BREAK = 24.5;
  const SZ = 44;                                   // Armlänge (Einheit 1) in Zeilen
  const RES = 1.5;                                 // Abtastpunkte pro Zelle (je Richtung)
  const NX = Math.ceil(W * RES), NY = Math.ceil(R * RES);
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

  // Farbmischungen: jeder Kristall bekommt eine davon (Farbton, Sättigung, Helligkeit)
  const PALETTES = [
    [[195, 85, 70], [225, 80, 68], [268, 70, 74], [178, 75, 80]],      // Eis
    [[48, 95, 62], [22, 92, 60], [345, 85, 64], [292, 70, 68]],        // Sonnenuntergang
    [[150, 80, 56], [176, 85, 58], [278, 72, 68], [320, 80, 66]],      // Nordlicht
    [[330, 88, 72], [198, 90, 70], [52, 95, 66], [282, 75, 74]],       // Bonbon
    [[8, 90, 60], [40, 95, 62], [195, 88, 64], [222, 80, 72]],         // Feuer und Eis
    [[128, 60, 52], [88, 70, 56], [45, 92, 62], [0, 0, 94]],           // Tannenwald
    [[350, 72, 72], [24, 82, 66], [44, 72, 76], [0, 0, 96]],           // Rosé und Gold
    [[262, 80, 68], [302, 80, 66], [202, 90, 62], [168, 80, 66]],      // Galaxie
    [[0, 85, 60], [120, 60, 50], [0, 0, 96], [45, 95, 60]],            // Weihnachten
    [[185, 90, 62], [315, 90, 66], [55, 100, 62], [135, 75, 58]],      // Neon
  ];

  // ---------- Kristall erzeugen: Strecken im Grundkeil (Arm entlang +x, obere Hälfte) ----------
  function crystal(seed) {
    const Rn = (i, k = 0) => hash(seed * 131 + i, k, 9);
    let rc = 0; const rnd = () => Rn(rc++, 1);
    const segs = [];
    const inWedge = p => p[1] >= -1e-4 && Math.atan2(p[1], p[0]) <= Math.PI / 6 - 0.012 && Math.hypot(p[0], p[1]) <= 1.02;
    const branch = (a, ang, L, depth, d0, w, cat) => {
      let b = [a[0] + Math.cos(ang) * L, a[1] + Math.sin(ang) * L];
      if (depth > 0) { let tries = 0; while (!inWedge(b) && tries++ < 14) { L *= 0.82; b = [a[0] + Math.cos(ang) * L, a[1] + Math.sin(ang) * L]; } if (!inWedge(b) || L < 0.025) return; }
      segs.push({ a, b, L, w0: w, w1: w * (depth === 0 ? 0.45 : 0.6), d0, cat });
      if (depth >= 3 || L < 0.06) return;
      const n = depth === 0 ? 6 + Math.floor(rnd() * 4) : depth === 1 ? 2 + Math.floor(rnd() * 2) : rnd() > 0.45 ? 1 : 0;
      for (let k = 1; k <= n; k++) {
        const p = clamp((k + (rnd() - 0.5) * 0.7) / (n + 1), 0.08, 0.95);
        const base = [a[0] + Math.cos(ang) * L * p, a[1] + Math.sin(ang) * L * p];
        const rest = L * (1 - p);
        const L2 = depth === 0 ? Math.min(base[0] * 0.95, rest * (0.55 + rnd() * 0.6)) : rest * (0.45 + rnd() * 0.5);
        const sides = depth === 0 ? [1] : rnd() > 0.35 ? [1, -1] : [rnd() > 0.5 ? 1 : -1];
        for (const s of sides) branch(base, ang + s * Math.PI / 3, L2 * (s < 0 ? 0.8 : 1), depth + 1, d0 + L * p, w * 0.62, depth + 1);
      }
    };
    branch([0, 0], 0, 1, 0, 0, 0.034, 0);
    // Zwischenarme auf der Winkelhalbierenden (zwölfstrahliger Eindruck), wachsen etwas später
    if (Rn(5) > 0.25) branch([0.12, 0.12 * Math.tan(Math.PI / 6)], Math.PI / 6, 0.22 + Rn(6) * 0.25, 1, 0.25, 0.018, 1);
    const plate = { r: 0.1 + Rn(7) * 0.08, ring: Rn(8) > 0.4 };
    const tipPlates = segs.filter(s => s.cat <= 1 && Rn(20 + segs.indexOf(s)) > 0.55).map(s => ({ c: s.b, r: 0.02 + 0.03 * Rn(40 + segs.indexOf(s)), d0: s.d0 + s.L }));
    let maxD = 0; for (const s of segs) maxD = Math.max(maxD, s.d0 + s.L);
    const pal = PALETTES[Math.floor(hash(seed, 3, 17) * PALETTES.length)];
    const shift = Math.floor(hash(seed, 4, 17) * 4);
    return { segs, plate, tipPlates, maxD, pal: pal.map((_, i) => pal[(i + shift) % pal.length]) };
  }

  // ---------- Kristall auf feine Abtastpunkte rastern (zwölf Kopien: 6 Drehungen x Spiegelung) ----------
  const DIRS = "-/|\\";
  const dirIdx = (dx, dy) => { let a = Math.atan2(dy, dx) * 180 / Math.PI; if (a < 0) a += 180; return a < 22 || a >= 158 ? 0 : a < 68 ? 1 : a < 112 ? 2 : 3; };
  function rasterize(C) {
    const N = NX * NY;
    const tA = new Float32Array(N).fill(1e9), lev = new Float32Array(N).fill(-1), cat = new Int8Array(N), dir = new Int8Array(N), piece = new Int32Array(N), rad = new Float32Array(N);
    const speed = (GROW - 1.2) / C.maxD;
    const put = (i, t, l, c, d, pc, r) => { if (l > lev[i] || (l === lev[i] && t < tA[i])) { tA[i] = Math.min(tA[i], t); lev[i] = l; cat[i] = c; dir[i] = d; piece[i] = pc; rad[i] = r; } else if (t < tA[i]) tA[i] = t; };
    const toS = ([x, y]) => [CX * RES + x * SZ / 0.6 * RES, CY * RES - y * SZ * RES];          // Einheit -> Abtastgitter
    const fromS = (sx, sy) => [((sx / RES) - CX) * 0.6 / SZ, (CY - sy / RES) / SZ];
    const xf = [];
    for (let k = 0; k < 6; k++) for (const m of [1, -1]) { const A = k * Math.PI / 3, c = Math.cos(A), s = Math.sin(A); xf.push(p => [p[0] * c - p[1] * m * s, p[0] * s + p[1] * m * c]); }
    C.segs.forEach((sg, si) => xf.forEach((f, fi) => {
      const a = f(sg.a), b = f(sg.b), dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9;
      const wMax = Math.max(sg.w0, 0.75 / SZ * 0.6 * 1.2);
      const pa = toS(a), pb = toS(b), pad = wMax * SZ / 0.6 * RES + 1;
      const d = dirIdx(dx / 0.6 * 0.6, dy);                                        // Bildschirmrichtung (x in Einheiten)
      for (let sy = Math.floor(Math.min(pa[1], pb[1]) - pad); sy <= Math.ceil(Math.max(pa[1], pb[1]) + pad); sy++) {
        if (sy < 0 || sy >= NY) continue;
        for (let sx = Math.floor(Math.min(pa[0], pb[0]) - pad); sx <= Math.ceil(Math.max(pa[0], pb[0]) + pad); sx++) {
          if (sx < 0 || sx >= NX) continue;
          const [px, py] = fromS(sx, sy), k = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / L2);
          const qx = a[0] + dx * k - px, qy = a[1] + dy * k - py, dist = Math.hypot(qx, qy);
          const w = Math.max(sg.w0 + (sg.w1 - sg.w0) * k, 0.62 / SZ);                // mindestens gut eine halbe Zeile
          if (dist > w) continue;
          const f2 = dist / w, l = (3 - sg.cat) + (1 - f2);
          put(sy * NX + sx, 0.5 + (sg.d0 + sg.L * k) * speed + f2 * 0.15, l, sg.cat, f2 < 0.4 && w * SZ > 1.1 ? 4 : f2 < 0.75 && w * SZ > 0.9 ? 5 : d, si * 12 + fi, Math.hypot(px, py));
        }
      }
    }));
    // Sechseck-Plättchen in der Mitte und kleine Plättchen an Astspitzen
    const hexD = (px, py) => { let m = 0; for (let j = 0; j < 3; j++) { const a = j * Math.PI / 3; m = Math.max(m, Math.abs(px * Math.cos(a) + py * Math.sin(a))); } return m; };
    const plateAt = (c, r, t0, dur, pc, ring) => {
      for (let k = 0; k < (c[0] === 0 && c[1] === 0 ? 1 : 12); k++) {
        const cc = k === 0 ? c : xf[k](c);
        const ps = toS(cc), pad = r * SZ / 0.6 * RES + 2;
        for (let sy = Math.floor(ps[1] - pad); sy <= Math.ceil(ps[1] + pad); sy++) for (let sx = Math.floor(ps[0] - pad); sx <= Math.ceil(ps[0] + pad); sx++) {
          if (sx < 0 || sy < 0 || sx >= NX || sy >= NY) continue;
          const [px, py] = fromS(sx, sy), h = hexD(px - cc[0], py - cc[1]) / (r * Math.cos(Math.PI / 6));
          if (h > 1) continue;
          const ridge = Math.abs(h - 0.55) < 0.07 || (ring && Math.abs(h - 0.82) < 0.05) || h > 0.9;
          put(sy * NX + sx, t0 + h * dur, ridge ? 2.6 : 2.2, 4, ridge ? 6 : 7, pc + k, Math.hypot(px, py));
        }
      }
    };
    plateAt([0, 0], C.plate.r, 0.2, 1.6, 1e6, C.plate.ring);
    C.tipPlates.forEach((tp, i) => plateAt(tp.c, tp.r, 0.5 + tp.d0 * speed, 0.6, 2e6 + i * 12, false));
    // nur gefüllte Punkte merken
    const idx = []; for (let i = 0; i < N; i++) if (tA[i] < 1e8) idx.push(i);
    return { idx: Int32Array.from(idx), tA, lev, cat, dir, piece, rad };
  }

  const cache = new Map();
  const getC = s => { if (!cache.has(s)) { if (cache.size > 2) cache.delete(cache.keys().next().value); const C = crystal(s); C.ras = rasterize(C); cache.set(s, C); } return cache.get(s); };

  // Farbe zwischen zwei Palettenfarben mischen (Farbton auf kürzestem Weg)
  const mix = (a, b, k) => { let dh = b[0] - a[0]; if (dh > 180) dh -= 360; if (dh < -180) dh += 360; return [(a[0] + dh * k + 360) % 360, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };

  registerDay(19, {
    cols: W, rows: R, vary: true,
    caption: "Türchen 19",
    frame(g, T) {
      const { hsl } = ASCII.S3;
      const t = T % LOOP, round = Math.floor(T / LOOP);
      const C = getC(round), P = C.pal, ras = C.ras;
      if (t > LOOP - 4 && !cache.has(round + 1)) getC(round + 1);           // nächsten Kristall rechtzeitig vorbereiten

      // ---------- Hintergrund: tiefe Nacht in der Farbe des Kristalls, Sterne, bunte Flöckchen ----------
      const bgH = P[0][0];
      for (let i = 0; i < 700; i++) {
        const x = hash(i, 1, 3) * W, y = hash(i, 2, 3) * R, d = Math.hypot((x - CX) * 0.6, y - CY) / 60;
        const tw = 0.5 + 0.5 * Math.sin(T * (0.5 + hash(i, 4, 3)) + i);
        g.set(x, y, tw > 0.8 ? ":" : ".", hsl((bgH + 40 * Math.sin(T * 0.1 + d * 3) + 360) % 360, 45, 8 + tw * 9 * (1 - Math.min(1, d))), -100);
      }
      ASCII.stars(g, T, 90, 11);
      for (let i = 0; i < 80; i++) {
        const sp = 1.5 + hash(i, 5, 4) * 2.5, y = (hash(i, 6, 4) * (R + 8) + T * sp) % (R + 8) - 4;
        const x = (hash(i, 7, 4) * W + Math.sin(T * 0.6 + i) * 3) % W, c = P[i % P.length];
        g.set(x, y, hash(i, 8, 4) > 0.7 ? "*" : "+", hsl(c[0], c[1], Math.min(85, c[2] + 5)), -50);
      }

      // ---------- Kristall ----------
      const brk = clamp((t - BREAK) / 4.5);                                  // 0..1: Zerspringen
      const scale = 0.84 + 0.14 * ease(t / GROW) + 0.2 * smooth(GROW, BREAK, t);   // wächst und dehnt sich weiter aus
      const shim = smooth(GROW - 2, GROW + 1, t);
      const CH = ["-", "/", "|", "\\", "@", "#", "=", ":"];
      const { idx, tA, lev, cat, dir, piece, rad } = ras;
      for (let n = 0; n < idx.length; n++) {
        const i = idx[n], ta = tA[i];
        if (ta > t) continue;
        const sx = i % NX, sy = (i / NX) | 0;
        let X = (sx / RES - CX) * 0.6, Y = CY - sy / RES;                    // in Zeilen-Einheiten, Mitte = 0
        X *= scale; Y *= scale;
        const pc = piece[i];
        if (brk > 0) {
          if (hash(pc, 3, 7) < brk * 1.25 - 0.35 && hash(sx, sy, Math.floor(T * 10)) < brk) continue;   // Splitter lösen sich auf
          const r = Math.hypot(X, Y) + 1, f = brk * brk * (14 + hash(pc, 1, 7) * 36);
          X += X / r * f; Y += Y / r * f - brk * brk * 10 * hash(pc, 2, 7);
        }
        const col = CX + X / 0.6, row = CY - Y;
        const r = rad[i], c = cat[i];
        // Farbe: wandert von der Mitte nach außen durch die Palette, Äste etwas versetzt
        const f = (r * 2.6 + c * 0.55 - T * 0.22) % P.length, f0 = ((Math.floor(f) % P.length) + P.length) % P.length;
        const base = mix(P[f0], P[(f0 + 1) % P.length], ((f % 1) + 1) % 1);
        const wave = 0.5 + 0.5 * Math.sin(r * 11 - T * 3.2);
        const fresh = t - ta < 0.22;                                          // frisch gewachsene Spitze funkelt
        const L = Math.min(97, base[2] * (0.72 + 0.12 * (lev[i] - 3 + c)) + wave * 18 * (0.25 + 0.75 * shim) - brk * 30);
        g.set(col, row, fresh ? "*" : CH[dir[i]], fresh ? "#ffffff" : hsl(base[0], base[1], Math.max(10, L)), 10 + lev[i]);
      }
      // Funken, die an den Hauptarmen entlanglaufen
      if (t > 2 && brk <= 0) for (let k = 0; k < 6; k++) for (let j = 0; j < 3; j++) {
        const u = ((T * 0.22 + j / 3 + k * 0.13) % 1) * Math.min(1, t / GROW), A = k * Math.PI / 3;
        g.set(CX + Math.cos(A) * u * SZ * scale / 0.6, CY - Math.sin(A) * u * SZ * scale, "*", `rgba(255,255,255,${(0.6 + 0.4 * Math.sin(T * 8 + j)).toFixed(2)})`, 25);
      }
      const core = 0.5 + 0.5 * Math.sin(T * 2);
      if (brk < 1) g.set(CX, CY, "@", hsl(P[0][0], 60, 82 + core * 14), 30);
    },
  });
})();
