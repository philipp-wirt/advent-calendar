// Türchen 18: Eislaufen auf dem Teich. Zwei gleiten frei in Schleifen und Bögen übers Eis,
// ziehen Kufenspuren und drehen ab und zu eine Pirouette.
(() => {
  const { hash } = ASCII;
  const LOOP = 32;
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

  registerDay(18, {
    cols: 160, rows: 90, vary: true,
    caption: "Türchen 18",
    frame(g, T) {
      const { clamp, ease } = ASCII, { hsl } = ASCII.S3;
      const W = g.cols, R = g.rows, t = T % LOOP;
      const CX = W / 2, CY = 60, RX = 66, RY = 19;                           // Teich (Ellipse)
      const toScreen = (u, v) => [CX + u * RX, CY + v * RY];
      const P2 = ASCII.P2(g, { light: [0.3, -0.6, 0.75] });

      // ---------- Himmel, Stadt, Bäume ----------
      for (let y = 0; y < 40; y++) for (let x = 0; x < W; x++) {
        const n = hash(x, y, 3);
        if (n > 0.986) { const tw = 0.5 + 0.5 * Math.sin(T * 2 + x * 3); g.set(x, y, tw > 0.8 ? "+" : ".", `rgba(220,230,255,${0.3 + 0.5 * tw})`, -100); }
      }
      ASCII.disc(g, 26, 9, 4, 2.6, (dx, dy) => [Math.hypot(dx + 0.4, dy) < 0.75 ? null : "@", hsl(48, 70, 80)], -95);
      for (let x = 0; x < W; x++) {                                         // Stadtsilhouette mit Fenstern
        const bh = 6 + Math.round(8 * hash(Math.floor(x / 7), 1, 5)) + (Math.floor(x / 7) % 5 === 2 ? 7 : 0);
        for (let y = 38 - bh; y < 40; y++) {
          const win = (x % 7 === 2 || x % 7 === 4) && y % 2 === 0 && y < 38 && hash(x, y, 6) > 0.4;
          g.set(x, y, win ? "▒" : ":", win ? hsl(42, 90, 55 + 20 * hash(x, y, 7)) : hsl(230, 25, 14), -90);
        }
        if (Math.floor(x / 7) % 5 === 2 && x % 7 === 3) for (let k = 1; k < 5; k++) g.set(x, 38 - bh - k, "|", hsl(230, 25, 18), -90);
      }
      // verschneite Fläche um den Teich
      for (let y = 40; y < R; y++) for (let x = 0; x < W; x++) {
        const n = hash(x, y, 8), sp = hash(x, y, Math.floor(T * 3)) > 0.996;
        g.set(x, y, sp ? "*" : n > 0.7 ? ":" : ".", sp ? "#fff" : hsl(215, 25, 48 + (y - 40) * 0.5), -80);
      }
      const fir = (cx, base, h, z) => {
        for (let r = 0; r <= h; r++) {
          const w = (r / h) * h * 0.32 * (0.7 + 0.3 * ((r % 4) / 4));
          for (let k = -Math.floor(w / 0.6); k <= Math.floor(w / 0.6); k++) {
            const snow = r % 4 === 0 && Math.abs(k) > w / 0.6 - 3, bulb = hash(cx + k, r, 9) > 0.93;
            const bc = [0, 45, 130, 200, 280][Math.floor(hash(cx + k, r, 10) * 5)], on = (Math.floor(T * 2) + k + r) % 3 !== 0;
            g.set(cx + k, base - h + r, bulb ? "o" : snow ? "^" : k < 0 ? "/" : "\\", bulb ? hsl(bc, 90, on ? 65 : 35) : snow ? "#e8f0ff" : hsl(150, 40, 18 + (k < 0 ? 6 : 0)), z);
          }
        }
        g.set(cx, base - h - 1, "*", hsl(48, 100, 70), z);
      };
      [[8, 48, 18], [20, 45, 13], [140, 46, 15], [152, 49, 20], [128, 43, 10], [34, 43, 10]].forEach(([x, b, h], i) => fir(x, b, h, -60 + i));

      // ---------- Laternen und Lichterkette hinter dem Teich ----------
      const posts = [-0.95, -0.5, 0, 0.5, 0.95].map(u => [CX + u * (RX + 4), CY - RY * Math.sqrt(1 - u * u * 0.8) - 2]);
      for (const [px, py] of posts) {
        for (let y = py - 14; y <= py; y++) g.set(px, y, "|", hsl(200, 10, 30), -50);
        g.text(Math.round(px) - 1, Math.round(py - 16), "[@]", hsl(45, 100, 70), -49);
        for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; g.set(px + Math.cos(a) * 3.5, py - 15 + Math.sin(a) * 1.8, "·", "rgba(255,210,140,.35)", -51); }
      }
      for (let i = 0; i < posts.length - 1; i++) {
        const [x0, y0] = posts[i], [x1, y1] = posts[i + 1];
        for (let k = 0; k <= 40; k++) {
          const u = k / 40, x = x0 + (x1 - x0) * u, y = y0 - 14 + (y1 - y0) * u + Math.sin(u * Math.PI) * 4;
          if (k % 4 === 2) {
            const c = [0, 45, 130, 200, 290][(k / 4 + i * 3) % 5 | 0], on = (Math.floor(T * 2) + k / 4 + i) % 4 !== 0;
            g.set(x, y + 1, "o", hsl(c, 95, on ? 65 : 30), -48);
          } else g.set(x, y, "-", hsl(120, 15, 25), -48);
        }
      }

      // ---------- Eis ----------
      for (let y = Math.floor(CY - RY); y <= Math.ceil(CY + RY); y++) for (let x = Math.floor(CX - RX); x <= Math.ceil(CX + RX); x++) {
        const u = (x - CX) / RX, v = (y - CY) / RY, d = u * u + v * v;
        if (d > 1) continue;
        const n = hash(x, y, 12), streak = Math.abs(Math.sin(x * 0.15 + y * 0.6)) > 0.97;
        const glow = Math.max(...posts.map(([px]) => Math.max(0, 1 - Math.abs(x - px) / 5))) * (1 - (v + 1) / 2);   // Spiegelung der Laternen
        let ch = streak ? "-" : n > 0.72 ? "." : n > 0.6 ? "," : " ", col = hsl(195, 50, (streak ? 72 : 52) + (1 - d) * 18);
        if (glow > 0.35 && n > 0.75) { ch = "|"; col = hsl(42, 80, 30 + glow * 25); }
        if (d > 0.9) { ch = "~"; col = hsl(205, 30, 80); }
        g.set(x, y, ch, col, -40);
      }
      // Schneewall am Ufer
      for (let i = 0; i < 360; i++) {
        const a = i / 360 * Math.PI * 2, x = CX + Math.cos(a) * (RX + 2), y = CY + Math.sin(a) * (RY + 1);
        g.set(x, y, hash(i, 1, 13) > 0.5 ? "@" : "%", hsl(210, 20, 85 + hash(i, 2, 13) * 10), -35);
      }

      // ---------- Ablauf: beide gleiten frei übers Eis, in Schleifen und Bögen, ab und zu eine Pirouette ----------
      const w = Math.PI * 2 / LOOP;                                          // alle Frequenzen passen in den Loop
      const path = (tt, k) => {
        const u = k ? 0.56 * Math.sin(w * tt + 2.1) + 0.24 * Math.sin(3 * w * tt + 0.4) + 0.06 * Math.sin(7 * w * tt)
                    : 0.56 * Math.sin(w * tt) + 0.22 * Math.sin(4 * w * tt + 1.3) + 0.06 * Math.sin(9 * w * tt + 2);
        const v = k ? 0.42 * Math.sin(2 * w * tt + 0.9) + 0.18 * Math.cos(5 * w * tt + 1.7)
                    : 0.44 * Math.sin(2 * w * tt + 2.6) + 0.16 * Math.cos(3 * w * tt + 0.3);
        return [u * 0.92, v * 0.92 + 0.05];
      };
      // Pirouetten: [Mitte, Dauer]
      const SPINS = [[[7, 4], [21, 4]], [[13.5, 4], [27.5, 4]]];
      const spinK = (k, tt) => Math.max(...SPINS[k].map(([c, d]) => { const x = Math.abs(((tt - c) % LOOP + LOOP * 1.5) % LOOP - LOOP / 2); return x < d / 2 ? Math.sin((1 - x / (d / 2)) * Math.PI / 2) : 0; }));
      // Kufenspuren der letzten Sekunden
      for (const k of [0, 1]) for (let i = 1; i < 90; i++) {
        const tt = t - i * 0.05, [u, v] = path(tt, k), [x, y] = toScreen(u, v), a = 1 - i / 90;
        g.set(x, y + 0.5, i % 3 ? "~" : "-", `rgba(235,248,255,${0.75 * a})`, -30 + a);
        if (spinK(k, tt) > 0.3) for (let j = 0; j < 3; j++) { const ang = tt * 2.4 + j * 2.1; g.set(x + Math.cos(ang) * 3, y + 0.5 + Math.sin(ang) * 0.8, "·", `rgba(235,248,255,${0.6 * a})`, -30); }
      }
      // Blickrichtung: Bewegungsrichtung, beim Drehen gemächlicher Seitenwechsel; über 0,8 s gemittelt, damit nichts flackert
      const rawDir = (k, tt) => {
        if (spinK(k, tt) > 0.35) return Math.sin(tt * 2.4 + k * 1.3) > 0 ? 1 : -1;
        return path(tt + 0.5, k)[0] >= path(tt - 0.5, k)[0] ? 1 : -1;
      };
      const pose = k => {
        let sum = 0; for (let i = 0; i < 13; i++) sum += rawDir(k, t - i * 0.06);
        return [path(t, k), sum > 0 ? 1 : -1, spinK(k, t)];
      };
      const [A, dirA, spA] = pose(0), [B, dirB, spB] = pose(1);
      const fadeP = 1;

      // ---------- Läufer (mit Spiegelbild im Eis) ----------
      const skater = (pos, dir, mats, kind, phase, spin = 0) => {
        const [fx, fy] = toScreen(pos[0], pos[1]);
        const sc = 0.72 + 0.16 * (pos[1] + 1);                                 // weiter hinten kleiner
        const stride = Math.sin(T * 3.2 + phase), lean = 0.35;
        for (const mirror of [false, true]) {
          const P = (lx, ly) => [fx * 0.6 + dir * lx * sc, mirror ? fy + 0.4 - ly * sc * 0.55 : fy + ly * sc];
          const dim = mirror ? 0.22 : 1, z = mirror ? -29 : 20 + pos[1];
          const M = m => ({ h: m.h, s: m.s, l: m.l * dim * fadeP });
          const cap = (a, b, r0, r1, m, dz = 0) => { const p = P(...a), q = P(...b); P2.cap(p[0], p[1], q[0], q[1], r0 * sc, r1 * sc, M(m), z + dz); };
          const ell = (a, rx, ry, m, dz = 0) => { const p = P(...a); P2.ell(p[0], p[1], rx * sc, ry * sc, M(m), z + dz); };
          const hip = [lean * 4, -12], sh = [lean * 9, -22];
          // Beine: eines gleitet vorne, eines schwingt nach hinten
          const f1 = [2 + stride * 3, 0], f2 = [-3 - stride * 2, -1.5 - Math.max(0, -stride) * 2];
          for (const [f, dz] of [[f1, 0.2], [f2, -0.2]]) {
            cap(hip, [(hip[0] + f[0]) / 2 + 1, -6 + f[1] * 0.3], 1.4, 1.2, mats.legs, dz);
            cap([(hip[0] + f[0]) / 2 + 1, -6 + f[1] * 0.3], [f[0], f[1] - 1], 1.2, 1.1, mats.legs, dz);
            cap([f[0] - 1.5, f[1] - 0.6], [f[0] + 1.6, f[1] - 0.6], 0.8, 0.8, mats.boot, dz + 0.1);
            if (!mirror) { const b = P(f[0] - 2, f[1]); g.text(Math.round(b[0] / 0.6), Math.round(b[1]), "‾‾‾", hsl(200, 10, 85 * fadeP), z + 0.5); }
          }
          cap(hip, sh, kind === "her" ? 3.4 : 3, kind === "her" ? 2.8 : 3.2, mats.body);
          if (kind === "her") cap(hip, [hip[0] - 0.5, -8], 3.6, 3.6, mats.body, 0.1);        // Mantelsaum
          cap([sh[0] - 1.5, sh[1] + 0.5], [sh[0] + 1.8, sh[1] + 0.3], 1.1, 1.1, mats.scarf, 0.5);
          // Arme zur Seite ausgestreckt (Gleichgewicht), wiegen sich
          const arm = Math.sin(T * 3.2 + phase) * 2;
          cap([sh[0], sh[1] + 1], [sh[0] + 6 - spin * 4, sh[1] + 3 + arm - spin * 11], 1.1, 1, mats.body, 0.3);
          cap([sh[0], sh[1] + 1], [sh[0] - 6 + spin * 4, sh[1] + 4 - arm - spin * 11], 1.1, 1, mats.body, -0.3);
          const hd = [sh[0] + 1, sh[1] - 4];
          if (kind === "her") cap([hd[0] - 1.5, hd[1]], [hd[0] - 3, hd[1] + 7], 2, 1.4, mats.hair, -0.4);
          ell(hd, 2.3, 2.8, mats.skin, 0.6);
          ell([hd[0], hd[1] - 1.8], 2.6, 1.6, mats.hat, 0.8);
          ell([hd[0] - 0.5, hd[1] - 3.6], 0.9, 0.8, { h: 0, s: 0, l: 95 }, 0.9);
        }
        // Funken an den Kufen
        if (hash(Math.floor(T * 10), phase * 10, 1) > 0.5) g.set(fx + dir * 2, fy, "*", "rgba(220,240,255,.9)", 25);
      };
      const HIM = { legs: { h: 220, s: 30, l: 45 }, boot: { h: 25, s: 30, l: 30 }, body: { h: 215, s: 45, l: 42 }, scarf: { h: 355, s: 75, l: 50 }, skin: { h: 24, s: 45, l: 66 }, hat: { h: 215, s: 30, l: 25 }, hair: {} };
      const HER = { legs: { h: 220, s: 25, l: 42 }, boot: { h: 0, s: 0, l: 92 }, body: { h: 356, s: 70, l: 48 }, scarf: { h: 40, s: 40, l: 85 }, skin: { h: 22, s: 50, l: 70 }, hat: { h: 0, s: 0, l: 93 }, hair: { h: 44, s: 70, l: 62 } };
      const order = A[1] < B[1] ? [[A, dirA, HIM, "him", 0, spA], [B, dirB, HER, "her", 1.5, spB]] : [[B, dirB, HER, "her", 1.5, spB], [A, dirA, HIM, "him", 0, spA]];
      for (const o of order) skater(...o);
      // ---------- Schneefall ----------
      for (let i = 0; i < 180; i++) {
        const y = (hash(i, 1, 30) * (R + 6) + T * (2 + hash(i, 2, 30) * 3)) % (R + 6) - 3;
        const x = (hash(i, 3, 30) * W + Math.sin(T * 0.7 + i) * 2.5) % W;
        g.set(x, y, hash(i, 4, 30) > 0.75 ? "*" : "·", "rgba(240,246,255,.8)", 70);
      }
    },
  });
})();
