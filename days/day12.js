// Türchen 12: Zwei kommen von links und rechts durch den Schnee und umarmen sich unter der Laterne.
// Laterne mit Lichterkette als Spirale, Schneefall, Tannen, verschneite Büsche.
(() => {
  const LOOP = 22, XM = 46;                          // XM = Treffpunkt (Einheiten)
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

  registerDay(12, {
    cols: 150, rows: 84,
    caption: "Türchen 12",
    frame(g, T) {
      const { clamp, hash, ease } = ASCII, { hsl } = ASCII.S3;
      const W = g.cols, R = g.rows, GY = R - 13, t = T % LOOP;
      // warmes Licht von oben (Laterne)
      const { cap, ell, elbow, X } = ASCII.P2(g, { light: [0.1, -0.75, 0.65] });
      const fade = smooth(0, 1, t) * (1 - smooth(20.6, 21.8, t));   // Figuren blenden am Ende aus
      const M = (h, s, l, tex) => ({ h, s, l: l * (0.15 + 0.85 * fade), tex });

      // ---------- Himmel, Hügel, Tannen ----------
      for (let i = 0; i < 70; i++) {
        const tw = 0.5 + 0.5 * Math.sin(T * (1 + hash(i, 3, 12)) + i);
        g.set(hash(i, 1, 12) * W, hash(i, 2, 12) * (GY - 20), tw > 0.8 ? "+" : ".", `rgba(200,220,255,${0.2 + tw * 0.4})`, -90);
      }
      const hill = q => GY - 12 + 3 * Math.sin(q * 0.035 + 1) + 1.5 * Math.sin(q * 0.09);
      for (let q = 0; q < W; q++) for (let r = Math.ceil(hill(q)); r < GY; r++)
        g.set(q, r, r - hill(q) < 1 ? "~" : hash(q, r, 5) > 0.7 ? ":" : ".", hsl(205, 35, 30 + (r - hill(q)) * 1.2), -80);
      const fir = (cx, base, h, z) => {
        for (let r = 0; r < h; r++) {
          const w = (r / h) * h * 0.28 * (0.75 + 0.25 * ((r % 5) / 5));
          for (let k = -Math.floor(w / 0.6); k <= Math.floor(w / 0.6); k++) {
            const snow = (r % 5 === 0 || hash(cx + k, r, 4) > 0.85) && Math.abs(k) > w / 0.6 - 2.5;
            g.set(X(cx) + k, base - h + r, snow ? "*" : hash(k, r, 6) > 0.5 ? "#" : "^", snow ? "#e8f0ff" : hsl(160, 35, 18 + (r / h) * 10 + (k < 0 ? 4 : 0)), z);
          }
        }
        g.set(X(cx), base - h - 1, "^", "#e8f0ff", z);
      };
      [[4, GY - 6, 26], [13, GY - 9, 20], [-2, GY - 4, 30], [80, GY - 8, 24], [89, GY - 5, 30], [72, GY - 10, 16], [21, GY - 10, 14]].forEach(([x, b, h], i) => fir(x, b, h, -70 + i));

      // ---------- Schneeboden mit Fußspuren ----------
      const ground = q => GY - 1 + 0.8 * Math.sin(q * 0.05);
      for (let q = 0; q < W; q++) for (let r = Math.floor(ground(q)); r < R; r++) {
        const d = r - ground(q), n = hash(q, r, 9), glow = clamp(1 - Math.abs(q * 0.6 - XM) / 30) * clamp(1 - d / 12);
        const sp = hash(q, r, Math.floor(T * 3)) > 0.995;
        g.set(q, r, sp ? "*" : d < 1 ? "~" : n > 0.6 ? ":" : ".", sp ? "#ffffff" : glow > 0.25 ? hsl(38, 30 + glow * 40, 50 + glow * 35 - d) : hsl(212, 25, 52 - d * 1.5), -60);
      }

      // ---------- Laterne ----------
      const POLE = { h: 170, s: 15, l: 26 }, DARK = { h: 170, s: 12, l: 18 };
      cap(XM, GY - 1, XM, GY - 5, 1.8, 1.4, POLE, -20);
      cap(XM, GY - 4, XM, 19, 0.9, 0.8, POLE, -20);
      ell(XM, 18.5, 1.4, 1, POLE, -19); cap(XM, 18, XM, 9.5, 0.6, 0.4, POLE, -19);
      g.set(X(XM), 8.5, "*", "#fff6d0", -18);
      const lan = [];
      for (const s of [-1, 1]) {
        for (let k = 0; k <= 20; k++) {                                  // geschwungener Arm
          const u = k / 20, ax = XM + s * u * 7.5, ay = 18 - Math.sin(u * Math.PI * 0.9) * 4 - u * 1;
          cap(ax, ay, ax, ay, 0.5, 0.5, POLE, -19);
          if (k % 7 === 3) cap(ax, ay + 0.8, ax, ay + 0.8, 0.45, 0.45, POLE, -19);
        }
        const lx = XM + s * 7.5, ly = 11;
        lan.push([lx, ly]);
        cap(lx - 2.2, ly - 3.6, lx + 2.2, ly - 3.6, 0.5, 0.5, DARK, -17);            // Dach
        for (let k = -3; k <= 3; k++) g.set(X(lx) + k, ly - 5 + (Math.abs(k) > 2 ? 1 : 0), "^", "#f2f6ff", -16);  // Schnee auf dem Dach
        g.set(X(lx), ly - 6, "o", hsl(170, 10, 40), -16);
        const flick = 0.9 + 0.1 * Math.sin(T * 17 + s * 3) * Math.sin(T * 5.3);
        for (let r = ly - 3; r <= ly + 2; r++) for (let q = Math.round(X(lx - 1.7)); q <= Math.round(X(lx + 1.7)); q++) {
          const ox = (q * 0.6 - lx) / 1.7, oy = (r - ly) / 2.6, edge = Math.abs(ox) > 0.8;
          const l = clamp(1 - Math.hypot(ox, oy) * 0.5) * flick;
          const flame = Math.abs(ox) < 0.35 && oy > -0.6 && oy < 0.3;
          g.set(q, r, edge ? "|" : flame ? "@" : l > 0.7 ? "#" : "+", edge ? hsl(170, 12, 30) : hsl(flame ? 50 : 42, 95, 55 + l * 35), -15);
        }
        cap(lx - 1.6, ly + 3, lx + 1.6, ly + 3, 0.5, 0.5, DARK, -17);
        for (let i = 0; i < 40; i++) {                                    // Lichtschein
          const a = hash(i, 1, s + 7) * 6.28, rr = 2.5 + Math.sqrt(hash(i, 2, s + 7)) * 7, tw = 0.5 + 0.5 * Math.sin(T * 3 + i);
          g.set(X(lx + Math.cos(a) * rr), ly + Math.sin(a) * rr * 0.9, "·", `rgba(255,214,140,${(0.1 + 0.3 * tw) * (1 - (rr - 2.5) / 7)})`, -25);
        }
      }
      // warmer Schimmer rund um die Laterne
      for (let i = 0; i < 420; i++) {
        const a = hash(i, 1, 31) * 6.28, rr = Math.sqrt(hash(i, 2, 31)) * 30, tw = 0.5 + 0.5 * Math.sin(T * 1.5 + i);
        const y = 16 + Math.sin(a) * rr * 0.9; if (y > GY) continue;
        g.set(X(XM + Math.cos(a) * rr * 1.3), y, hash(i, 3, 31) > 0.9 ? "+" : "·", `rgba(255,190,110,${(0.08 + 0.22 * tw) * (1 - rr / 30)})`, -85);
      }
      // Lichtkreis um beide Laternen
      for (let i = 0; i < 160; i++) {
        const a = i / 160 * 6.28, tw = 0.5 + 0.5 * Math.sin(T * 2 + i * 0.7);
        g.set(X(XM + Math.cos(a) * 15), 12 + Math.sin(a) * 11, tw > 0.85 ? "•" : "·", `rgba(255,214,140,${0.25 + 0.5 * tw})`, -26);
      }

      // ---------- Lichterkette als Spirale um Laterne und die beiden ----------
      const spiral = (front) => {
        for (let i = 0; i < 1400; i++) {
          const k = i / 1400, a = k * 6.28 * 3.4 + T * 0.45, y = 20 + k * (GY - 24), rad = 3 + k * 17;
          const fz = Math.sin(a);
          if ((fz > 0) !== front) continue;
          const tw = 0.5 + 0.5 * Math.sin(T * 4 + i * 1.7), bulb = i % 11 === 0;
          const al = (0.45 + 0.55 * (fz + 1) / 2) * (bulb ? 0.7 + 0.3 * tw : 0.85);
          const sx = X(XM + Math.cos(a) * rad);
          g.set(sx, y, bulb ? (tw > 0.6 ? "*" : "@") : fz > 0.3 ? "=" : "-", bulb ? `rgba(255,${235 + Math.round(tw * 20)},${170 + Math.round(tw * 60)},${al})` : `rgba(255,${190 + Math.round(fz * 25)},${90 + Math.round(fz * 30)},${al})`, front ? 40 : -21);
          if (bulb && tw > 0.5) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.set(sx + dx, y + dy, "·", `rgba(255,220,140,${0.35 * tw})`, front ? 39 : -22);
        }
      };
      spiral(false); spiral(true);

      // ---------- verschneite Büsche mit roten Zweigen ----------
      const bush = (bx, s) => {
        const rec = (x, y, a, len, d) => {
          const x2 = x + Math.cos(a) * len, y2 = y - Math.sin(a) * len * 0.9;
          cap(x, y, x2, y2, 0.35, 0.3, { h: 355, s: 45, l: 38 }, -10);
          if (d === 0) { ell(x2, y2 - 0.3, 1.6, 1, { h: 210, s: 25, l: 92 }, -9); return; }
          rec(x2, y2, a + 0.45, len * 0.75, d - 1); rec(x2, y2, a - 0.4, len * 0.72, d - 1);
        };
        rec(bx, GY - 1, Math.PI / 2 + s * 0.1, 4, 3);
      };
      bush(22, 1); bush(30, -1); bush(66, 1); bush(73, -1);

      // ---------- die beiden ----------
      const walkA = smooth(0.4, 7.6, t), walkB = smooth(0.8, 7.9, t), hug = smooth(8.4, 9.6, t);
      const ax = -8 + (XM - 4.6 + 8) * walkA + 1.2 * hug;                // er kommt von links
      const bx = 100 - (100 - XM - 4.6) * walkB - 1.2 * hug;            // sie von rechts
      const sway = Math.sin((t - 9.6) * 1.6) * 0.5 * hug;
      // Fußspuren hinter den beiden
      for (const [x0, x1] of [[-8, ax], [bx, 100]]) for (let x = Math.ceil(x0 / 2.4) * 2.4; x < x1; x += 2.4) {
        const i = Math.round(x / 2.4);
        g.set(X(x), GY + 1 + (i % 2), "o", hsl(215, 25, 62), -50);
      }

      const JEANS = M(215, 30, 48), JACKET = M(205, 18, 52), SKIN = M(22, 45, 68), BROWN = M(25, 35, 26), SHOE = M(25, 40, 30);
      const COAT = M(356, 65, 48), BOOT = M(185, 40, 42), HAT = M(35, 35, 82), BLOND = M(44, 70, 64), BELT = M(25, 40, 22);
      // --- er ---
      {
        const ph = (ax + 8) / 3, amp = 0.42 * (1 - smooth(7, 7.6, t)) * (walkA < 1 ? 1 : 0), bob = Math.abs(Math.sin(ph * Math.PI)) * -0.6 * (amp > 0 ? 1 : 0);
        const hipY = GY - 18 + bob, x = ax + sway;
        for (const [s, z] of [[1, 8], [-1, 12]]) {
          const a = Math.sin(ph * Math.PI) * amp * s, fx = x + Math.sin(a) * 17, fy = hipY + Math.cos(a) * 17;
          cap(x, hipY, fx, fy, 1.7, 1.4, JEANS, z); ell(fx + 0.9, fy + 0.4, 1.9, 0.9, SHOE, z + 0.5);
        }
        cap(x, hipY + 0.5, x + 0.5 + hug * 0.6, hipY - 11, 3.3, 3.7, JACKET, 14);
        cap(x - 0.5, hipY - 11, x + 2.6, hipY - 11.5, 1.2, 1, M(0, 0, 40), 15);              // Kragen
        const hx = x + 1.1 + hug * 1.2, hy = hipY - 16 + hug * 0.8;
        ell(hx, hy, 2.4, 3.1, SKIN, 18); ell(hx + 2.2, hy + 0.3, 0.6, 0.6, SKIN, 18.5);
        ell(hx - 0.4, hy - 1.7, 2.7, 1.9, BROWN, 19); cap(hx - 2, hy - 1, hx - 1.9, hy + 1.2, 0.9, 0.8, BROWN, 19);
        g.set(X(hx + 1.3), hy - 0.3, hug > 0.8 ? "-" : "•", "#2a1d14", 20);
        g.set(X(hx + 1.8), hy + 1.6, hug > 0.5 ? "‿" : "-", "#7a3a2a", 20);
        const shY = hipY - 10.5;
        for (const [s, z] of [[1, 9], [-1, 32]]) {                     // hinterer Arm, vorderer Arm (vor ihr)
          const a = -Math.sin(ph * Math.PI) * amp * s * 0.8;
          const wx = x + Math.sin(a) * 11, wy = shY + Math.cos(a) * 11;
          const hx2 = XM + 3.6 + sway + (s > 0 ? 1.2 : 0.4), hy2 = shY + (s > 0 ? -0.5 : 3);  // Hände auf ihrem Rücken
          const tx = wx + (hx2 - wx) * hug, ty = wy + (hy2 - wy) * hug;
          const [ex, ey] = elbow(x + 0.4, shY, tx, ty, 6, 6, s > 0 ? 1 : -1);
          cap(x + 0.4, shY, ex, ey, 1.4, 1.2, JACKET, z); cap(ex, ey, tx, ty, 1.2, 1, JACKET, z); ell(tx, ty, 0.8, 0.8, SKIN, z + 0.2);
        }
      }
      // --- sie ---
      {
        const ph = (100 - bx) / 2.8, amp = 0.4 * (walkB < 1 ? 1 : 0), bob = Math.abs(Math.sin(ph * Math.PI)) * -0.5 * (amp > 0 ? 1 : 0);
        const hipY = GY - 16.5 + bob, x = bx + sway;
        for (const [s, z] of [[1, 7], [-1, 11]]) {
          let a = Math.sin(ph * Math.PI) * amp * s;
          let kx = x + Math.sin(a) * 8, ky = hipY + Math.cos(a) * 8, fx = x + Math.sin(a) * 16, fy = hipY + Math.cos(a) * 16;
          if (s > 0 && hug > 0) {                                        // hinteres Bein hebt sich beim Umarmen
            const lift = hug * (0.8 + 0.2 * Math.sin((t - 9.6) * 2));
            kx = x + 0.6 * lift; ky = hipY + 7.6; fx = kx + 6.5 * lift + (1 - lift) * 0.4; fy = ky + 8 - 3.5 * lift;
          }
          cap(x, hipY, kx, ky, 1.5, 1.3, M(220, 15, 25), z); cap(kx, ky, fx, fy, 1.4, 1.5, BOOT, z);
          ell(fx - 0.9, fy + 0.3, 1.8, 0.8, BOOT, z + 0.5);
        }
        cap(x, hipY + 6, x - 0.2 - hug * 0.4, hipY - 10, 3.6, 2.9, COAT, 14);                 // Mantel bis zum Knie
        cap(x - 3, hipY - 2.5, x + 3, hipY - 2.5, 0.6, 0.6, BELT, 15);
        for (let k = 0; k < 3; k++) g.set(X(x - 0.8), hipY - 8 + k * 3, "o", hsl(356, 40, 25), 15.5);
        const hx = x - 1.1 - hug * 1.6, hy = hipY - 14 + hug * 1.4;
        cap(hx + 1.2, hy - 1, hx + 2.4, hy + 7.5, 2.6, 1.8, BLOND, 13);                         // Haare hinten
        ell(hx, hy, 2.3, 2.9, SKIN, 18); ell(hx - 2.1, hy + 0.3, 0.6, 0.6, SKIN, 18.5);
        cap(hx + 1.6, hy - 1, hx + 2, hy + 3, 1, 0.9, BLOND, 18.6);
        ell(hx + 0.2, hy - 2.2, 2.8, 1.9, HAT, 19); cap(hx - 2.6, hy - 1.2, hx + 2.8, hy - 1.2, 0.7, 0.7, M(35, 30, 70), 19.5);
        ell(hx + 0.6, hy - 4.4, 0.9, 0.8, M(0, 0, 95), 19.6);
        g.set(X(hx - 1.2), hy - 0.1, hug > 0.8 ? "‿" : "•", "#1f2a40", 20);
        g.set(X(hx - 1.6), hy + 1.6, hug > 0.5 ? "‿" : "-", "#b04050", 20);
        if (hug > 0.6) g.set(X(hx - 0.6), hy + 0.9, "~", "rgba(255,130,150,0.8)", 20.5);   // rote Wangen
        const shY = hipY - 9.5;
        for (const [s, z] of [[1, 6], [-1, 30]]) {
          const a = Math.sin(ph * Math.PI) * amp * s * 0.8;
          const wx = x + Math.sin(a) * 10, wy = shY + Math.cos(a) * 10;
          const hx2 = ax + sway - (s > 0 ? 2.2 : 1.6), hy2 = shY + (s > 0 ? 3 : 5.5);           // Hände um seine Taille
          const tx = wx + (hx2 - wx) * hug, ty = wy + (hy2 - wy) * hug;
          const [ex, ey] = elbow(x - 0.3, shY, tx, ty, 5.5, 5.5, s > 0 ? -1 : 1);
          cap(x - 0.3, shY, ex, ey, 1.3, 1.1, COAT, z); cap(ex, ey, tx, ty, 1.1, 1, COAT, z); ell(tx, ty, 0.7, 0.7, SKIN, z + 0.2);
        }
      }

      // ---------- Herzen steigen auf ----------
      if (hug > 0.9) for (let i = 0; i < 14; i++) {
        const born = 9.8 + i * 0.75, age = t - born;
        if (age < 0 || age > 5) continue;
        const hx = XM + (hash(i, 1, 2) - 0.5) * 5 + Math.sin(age * 2 + i) * 1.5, hy = GY - 34 - age * 5;
        const a = clamp(Math.min(age * 3, (5 - age) / 2)) * fade;
        g.set(X(hx), hy, "♥", `hsla(${345 + hash(i, 2, 2) * 25},85%,${62 + hash(i, 3, 2) * 15}%,${a})`, 60);
      }

      // ---------- Schneefall (vorne und hinten) ----------
      for (let i = 0; i < 260; i++) {
        const sp = 3 + hash(i, 1, 21) * 5, front = i % 4 === 0;
        const y = (hash(i, 2, 21) * (R + 10) + T * sp) % (R + 10) - 5;
        const x = (hash(i, 3, 21) * W + Math.sin(T * 0.8 + i) * 2.5 + T * 1.2) % W;
        const near = hash(i, 4, 21);
        g.set(x, y, front && near > 0.6 ? "*" : near > 0.5 ? "+" : ".", `rgba(240,246,255,${0.35 + near * 0.55})`, front ? 50 : -24);
      }
    },
  });
})();
