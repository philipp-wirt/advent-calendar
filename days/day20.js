// Türchen 20 (4. Advent): Ein Adventskranz aus Tannenzweigen mit Beeren, Kugeln, Zapfen und Schleife.
// Ein Streichholz zündet die vier Kerzen nacheinander an, die Flammen flackern und wärmen den Kranz.
// Später pustet ein Windhauch sie aus, und Rauch kräuselt sich nach oben.
(() => {
  const { S3, hash } = ASCII;
  const LOOP = 34, RM = 1.45, RT = 0.34;                     // Kranzradius, Dicke
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const GREENS = [[135, 50, 34], [145, 45, 40], [120, 40, 38], [155, 40, 30], [95, 35, 40]];
  const PTS = [];
  // Tannenzweige: viele Nadelpunkte rund um einen Ring, etwas zerzaust
  for (let i = 0; i < 11000; i++) {
    const a = hash(i, 1, 2) * Math.PI * 2, b = hash(i, 2, 2) * Math.PI * 2;
    if (Math.sin(b) < -0.4) continue;                                     // Unterseite sieht man nicht
    const r = RT * (0.75 + hash(i, 3, 2) * 0.45);
    const n = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
    const p = [Math.cos(a) * (RM + Math.cos(b) * r), Math.sin(b) * r * 0.8, Math.sin(a) * (RM + Math.cos(b) * r)];
    const snow = n[1] > 0.75 && hash(i, 4, 2) > 0.8;
    PTS.push({ p, n, c: snow ? [210, 25, 92] : GREENS[Math.floor(hash(i, 5, 2) * 5)], needle: !snow, k: Math.floor(hash(i, 6, 2) * 4) });
  }
  // rote Schleife, die sich um den Kranz windet
  for (let i = 0; i < 2600; i++) {
    const a = i / 2600 * Math.PI * 2, b = a * 10, w = (hash(i, 7, 2) - 0.5) * 0.18;
    const r = RT * 1.06, bb = b + w * 2;
    const n = [Math.cos(a) * Math.cos(bb), Math.sin(bb), Math.sin(a) * Math.cos(bb)];
    if (n[1] < -0.3) continue;
    PTS.push({ p: [Math.cos(a) * (RM + Math.cos(bb) * r), Math.sin(bb) * r * 0.8, Math.sin(a) * (RM + Math.cos(bb) * r)], n, c: Math.abs(w) > 0.07 ? [45, 85, 55] : [355, 80, 45] });
  }
  // Beeren, goldene Kugeln, Zapfen, kleine Sterne
  for (let k = 0; k < 26; k++) {
    const a = k / 26 * Math.PI * 2 + 0.12, b = 0.6 + hash(k, 1, 3) * 0.9;
    const c = [Math.cos(a) * (RM + Math.cos(b) * RT), Math.sin(b) * RT * 0.8 + 0.05, Math.sin(a) * (RM + Math.cos(b) * RT)];
    const kind = k % 4;
    if (kind === 0) for (let j = 0; j < 3; j++) S3.ellipsoid(PTS, [c[0] + (j - 1) * 0.06, c[1] + 0.04, c[2] + hash(k, j, 4) * 0.06], [0.045, 0.045, 0.045], [355, 85, 45], { den: 26000, extra: { shiny: true } });
    else if (kind === 1) S3.ellipsoid(PTS, c, [0.1, 0.1, 0.1], [44, 85, 52], { den: 12000, extra: { shiny: true } });
    else if (kind === 2) S3.ellipsoid(PTS, [c[0], c[1] + 0.03, c[2]], [0.08, 0.06, 0.13], [25, 50, 30], { den: 15000, extra: { cone: true } });
    else S3.ellipsoid(PTS, c, [0.08, 0.08, 0.08], [0, 0, 92], { den: 14000, extra: { shiny: true } });
  }
  // vier Kerzen
  const CANDLES = [0, 1, 2, 3].map(i => {
    const a = Math.PI / 4 + i * Math.PI / 2, x = Math.cos(a) * RM, z = Math.sin(a) * RM, h = 1.0 - i * 0.12;
    return { x, z, base: 0.18, top: 0.18 + h, a };
  });
  for (const c of CANDLES) {
    S3.tube(PTS, [c.x, c.base, c.z], [c.x, c.top, c.z], 0.15, 0.15, [355, 70, 46], { dens: 70, extra: { wax: true } });
    S3.tube(PTS, [c.x, c.base + 0.15, c.z], [c.x, c.base + 0.22, c.z], 0.155, 0.155, [44, 80, 55], { dens: 70 });
    for (let r = 0; r < 0.15; r += 0.02) for (let a = 0; a < Math.PI * 2; a += 0.06 / Math.max(r, 0.03))
      PTS.push({ p: [c.x + Math.cos(a) * r, c.top, c.z + Math.sin(a) * r], n: [0, 1, 0], c: [355, 55, 52], wax: true });
  }
  const SMOKE = Array.from({ length: 160 }, (_, i) => ({ c: i % 4, ph: hash(i, 1, 9) * 6.28, d: hash(i, 2, 9) }));
  // Zeiten: wann wird welche Kerze angezündet / ausgepustet
  const LIGHT = [6, 8.2, 10.4, 12.6], OUT = [24.5, 25.4, 26.3, 27.2];
  const FONT = {
    "4": ["#  #", "#  #", "####", "   #", "   #"], ".": [" ", " ", " ", " ", "#"],
    A: [" ## ", "#  #", "####", "#  #", "#  #"], D: ["### ", "#  #", "#  #", "#  #", "### "], V: ["#   #", "#   #", "#   #", " # # ", "  #  "],
    E: ["####", "#   ", "### ", "#   ", "####"], N: ["#   #", "##  #", "# # #", "#  ##", "#   #"], T: ["#####", "  #  ", "  #  ", "  #  ", "  #  "],
  };

  registerDay(20, {
    cols: 150, rows: 88, vary: true,
    caption: "Türchen 20 · 4. Advent",
    frame(g, T) {
      const { clamp, ease } = ASCII, { hsl } = S3;
      const W = g.cols, R = g.rows, t = T % LOOP;
      const fade = smooth(0, 1.2, t) * (1 - smooth(LOOP - 1.5, LOOP, t));
      const lit = CANDLES.map((c, i) => smooth(LIGHT[i], LIGHT[i] + 0.4, t) * (1 - smooth(OUT[i], OUT[i] + 0.3, t)));
      const glowAll = lit.reduce((a, b) => a + b, 0) / 4;

      // ---------- Hintergrund: warme Lichtpunkte (Bokeh) ----------
      for (let i = 0; i < 46; i++) {
        const x = hash(i, 1, 5) * W, y = hash(i, 2, 5) * R * 0.75, r = 2 + hash(i, 3, 5) * 4;
        const hue = [35, 45, 20, 350][i % 4], a = (0.06 + 0.1 * glowAll + 0.05 * Math.sin(T * 0.7 + i)) * fade;
        ASCII.disc(g, x + Math.sin(T * 0.1 + i) * 2, y, r / 0.6, r, (dx, dy) => Math.hypot(dx, dy) > 0.8 ? ["·", `hsla(${hue},80%,60%,${a})`] : (hash(Math.round(dx * 9), Math.round(dy * 9), i) > 0.6 ? [".", `hsla(${hue},80%,60%,${a * 0.5})`] : null), -200);
      }
      for (let i = 0; i < 70; i++) {
        const y = (hash(i, 4, 5) * R + T * (1 + hash(i, 5, 5))) % R, x = (hash(i, 6, 5) * W + Math.sin(T * 0.5 + i) * 3) % W;
        g.set(x, y, "·", `rgba(255,220,150,${(0.2 + 0.4 * glowAll) * fade})`, -150);
      }

      // ---------- Kranz ----------
      const cam = S3.camera({ yaw: T * 0.12, pitch: 0.58, dist: 7.2, F: 235, cx: W / 2, cy: R * 0.6, at: [0, 0.3, 0] });
      const L = S3.nrm([-0.4, 0.75, 0.5]);
      for (const q of PTS) {
        const s = cam.project(q.p); if (!s) continue;
        const n = cam.rotN(q.n);
        let l = 0.18 + 0.6 * S3.light(n, L, false);
        // warmes Kerzenlicht: je näher an einer brennenden Kerze, desto heller und goldener
        let warm = 0;
        for (let i = 0; i < 4; i++) if (lit[i] > 0) { const c = CANDLES[i]; const d2 = (q.p[0] - c.x) ** 2 + (q.p[1] - c.top) ** 2 + (q.p[2] - c.z) ** 2; warm += lit[i] / (1 + d2 * 3); }
        l = clamp(l + warm * 0.45);
        let ch;
        if (q.needle) ch = ["/", "\\", "|", "-"][q.k];
        else if (q.shiny) ch = l > 0.75 ? "@" : l > 0.5 ? "o" : "°";
        else if (q.cone) ch = (Math.round(q.p[1] * 80) % 2) ? "=" : "%";
        else if (q.wax) ch = l > 0.7 ? "#" : l > 0.5 ? "%" : l > 0.35 ? "=" : ":";
        else ch = l > 0.7 ? "#" : l > 0.45 ? "+" : ":";
        const hue = q.c[0] + (q.needle ? -warm * 40 : 0);
        g.set(s[0], s[1], ch, hsl((hue + 360) % 360, q.c[1], Math.min(95, q.c[2] * (0.5 + l * 1.1) * fade + warm * 12)), s[2]);
      }

      // ---------- Dochte, Flammen, Rauch ----------
      CANDLES.forEach((c, i) => {
        const w = cam.project([c.x, c.top + 0.08, c.z]); if (!w) return;
        g.set(w[0], w[1], "'", "#2a2020", w[2] + 0.02);
        const f = lit[i];
        // Flamme: Tropfenform aus Zeichen, flackert und neigt sich beim Auspusten
        if (f > 0.02) {
          const blow = smooth(OUT[i] - 0.5, OUT[i], t);
          const fl = Math.sin(T * 13 + i * 2) * 0.4 + Math.sin(T * 7.3 + i) * 0.3;
          const H = (8 + Math.sin(T * 9 + i) * 0.8) * f * (1 - blow * 0.4);
          for (let k = 0; k <= H; k++) {
            const u = k / H, wdt = Math.sin(Math.min(1, u * 1.3) * Math.PI) * 2.6 * (1 - u * 0.3);
            const lean = (fl * u * u + blow * u * 4);
            for (let dx = -Math.floor(wdt); dx <= Math.floor(wdt); dx++) {
              const core = Math.abs(dx) < wdt * 0.45 && u < 0.6;
              const col = core ? hsl(52, 100, 92) : u > 0.75 ? hsl(15, 95, 55) : hsl(38, 100, 62);
              g.set(w[0] + dx + lean, w[1] - 1 - k, core ? "●" : u > 0.8 ? "'" : "•", col, w[2] + 0.5);
            }
          }
          g.set(w[0], w[1] - 1, "o", hsl(220, 80, 60), w[2] + 0.6);          // blauer Kern unten
          for (let k = 0; k < 26; k++) {                                       // Lichthof
            const a = k / 26 * 6.28 + T * 0.3, r = 6 + Math.sin(T * 5 + k) * 0.8;
            g.set(w[0] + Math.cos(a) * r / 0.6 * 0.6, w[1] - 3 + Math.sin(a) * r * 0.7, "·", `hsla(42,100%,70%,${0.35 * f})`, w[2] + 0.1);
          }
        }
        // Rauch nach dem Auspusten (und kurz nach dem Anzünden ein Funke)
        const since = t - OUT[i];
        if (since > 0 && since < 6) for (const s of SMOKE) {
          if (s.c !== i) continue;
          const age = ((since * 0.35 + s.d) % 1), life = clamp(1 - since / 6);
          const y = w[1] - 2 - age * 30, x = w[0] + Math.sin(age * 7 + s.ph + since) * (1 + age * 5) + age * 6;
          g.set(x, y, age < 0.3 ? "S" : age < 0.6 ? "~" : "°", `rgba(200,200,210,${0.65 * (1 - age) * life})`, 50);
        }
        const sinceL = t - LIGHT[i];
        if (sinceL > 0 && sinceL < 0.6) for (let k = 0; k < 10; k++) {
          const a = k / 10 * 6.28, r = sinceL * 14;
          g.set(w[0] + Math.cos(a) * r, w[1] - 3 + Math.sin(a) * r * 0.6, "*", `rgba(255,230,150,${1 - sinceL / 0.6})`, 60);
        }
      });

      // ---------- Streichholz: wird angerissen, wandert von Kerze zu Kerze ----------
      if (t > 2 && t < 14.5) {
        let p;
        const start = [3.2, 2.2, 1.5];
        if (t < 4) p = start;
        else {
          const seg = LIGHT.findIndex(l => t < l);
          const i = seg < 0 ? 3 : seg, c = CANDLES[i];
          const from = i === 0 ? start : [CANDLES[i - 1].x + 0.15, CANDLES[i - 1].top + 0.35, CANDLES[i - 1].z];
          const t0 = i === 0 ? 4 : LIGHT[i - 1], t1 = LIGHT[i];
          const k = ease(clamp((t - t0) / (t1 - t0 - 0.3)));
          p = seg < 0 ? [c.x + 0.15 + (t - LIGHT[3]) * 1.2, c.top + 0.35 + (t - LIGHT[3]) * 0.8, c.z] : from.map((v, j) => v + ([c.x + 0.15, c.top + 0.35, c.z][j] - v) * k);
        }
        const tip = cam.project(p), end = cam.project([p[0] + 0.5, p[1] + 0.45, p[2] + 0.2]);
        if (tip && end) {
          ASCII.line(g, tip[0], tip[1], end[0], end[1], "/", hsl(35, 50, 70), 80);
          g.set(tip[0], tip[1], "@", hsl(5, 70, 40), 81);
          const strike = t < 4 ? smooth(2.3, 2.8, t) : 1, gone = smooth(13.6, 14.2, t);
          if (strike > 0 && gone < 1) for (let k = 0; k < 4; k++) g.set(tip[0] + Math.sin(T * 12 + k) * 0.4, tip[1] - 1 - k, k < 2 ? "●" : "•", k < 2 ? hsl(45, 100, 75) : hsl(20, 100, 58), 82);
          if (t > 2.3 && t < 2.8) for (let k = 0; k < 8; k++) g.set(tip[0] + (hash(k, Math.floor(T * 20), 1) - 0.5) * 8, tip[1] - hash(k, 2, Math.floor(T * 20)) * 5, "*", "#ffe08a", 83);
        }
      }

      // ---------- Schrift "4. Advent" ----------
      const tx = smooth(13.5, 15.5, t) * (1 - smooth(23.5, 24.5, t));
      if (tx > 0) {
        // große Buchstaben aus einer kleinen Pixelschrift
        const word = "4. ADVENT", wdt = [...word].reduce((a, c) => a + (FONT[c] ? FONT[c][0].length * 2 + 2 : 4), -2);
        let px = Math.round(W / 2 - wdt / 2);
        for (const c of word) {
          const f = FONT[c];
          if (!f) { px += 4; continue; }
          f.forEach((line, r) => [...line].forEach((b, k) => {
            if (b === " ") return;
            const col = `hsla(${42 + Math.sin(T * 2 + px * 0.1) * 8},95%,${62 + 18 * Math.sin(T * 3 - px * 0.08 + r * 0.5)}%,${tx})`;
            g.set(px + k * 2, 3 + r, "▓", col, 300); g.set(px + k * 2 + 1, 3 + r, "▓", col, 300);
          }));
          px += f[0].length * 2 + 2;
        }
        for (let k = 0; k < 40; k++) g.set(W / 2 - wdt / 2 - 4 + hash(k, 1, 7) * (wdt + 8), 1 + hash(k, 2, 7) * 8, "·", `rgba(255,220,140,${0.5 * tx * (0.5 + 0.5 * Math.sin(T * 4 + k))})`, 299);
      }
    },
  });
})();
