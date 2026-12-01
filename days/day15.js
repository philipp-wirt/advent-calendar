// Türchen 15: Die beiden radeln nebeneinander im Abendlicht durch Sizilien: Pinienallee, weiße Mauern mit
// Bougainvillea, Palmen, Stromleitungen und die goldenen Hügel von Erice. Alles in 3D, die Kamera kreist mit.
(() => {
  const { hash } = ASCII;
  const LOOP = 40, SPEED = 4, PER = LOOP * SPEED;                         // Landschaft wiederholt sich alle 160 m
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const wrap = z => ((z % PER) + PER) % PER;
  const n2 = (x, y, sd) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi, sd), b = hash(xi + 1, yi, sd), c = hash(xi, yi + 1, sd), d = hash(xi + 1, yi + 1, sd); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, sd) => 0.5 * n2(x, y, sd) + 0.3 * n2(x * 2.1, y * 2.1, sd + 1) + 0.2 * n2(x * 4.3, y * 4.3, sd + 2);
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
  // Zwei-Knochen-IK: Knie/Ellbogen zwischen A und B, Beugung Richtung "hint"
  const ik = (A, B, l1, l2, hint) => {
    let d = sub(B, A), dl = Math.min(len(d), l1 + l2 - 1e-3); d = mul(d, 1 / (len(d) || 1));
    const a = (l1 * l1 - l2 * l2 + dl * dl) / (2 * dl), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    let p = sub(hint, mul(d, dot(hint, d))); p = mul(p, 1 / (len(p) || 1));
    return add(add(A, mul(d, a)), mul(p, h));
  };
  // Wandsegmente rechts (weiß mit Steinfeld), Bäume, Masten: alles an z (periodisch) gebunden
  const wallOn = z => { const q = wrap(z) % 20; return q > 1 && q < 15; };

  registerDay(15, {
    cols: 160, rows: 90, vary: true,
    caption: "Türchen 15",
    frame(g, T) {
      const { clamp } = ASCII, { hsl, camera, light, nrm, tube, ellipsoid, box } = ASCII.S3;
      const W = g.cols, R = g.rows, t = T % LOOP;
      const zr = -t * SPEED;                                                  // Position der beiden (fahren Richtung -z)
      const tau = Math.PI * 2 / LOOP;
      // ---------- Kamera: kreist langsam hinter und neben den beiden ----------
      const yaw = 0.62 * Math.sin(tau * t) + 0.22 * Math.sin(2 * tau * t + 0.6), pitch = 0.13 + 0.04 * Math.sin(tau * t * 3 + 1);
      const dist = 4.3 + 0.9 * Math.sin(tau * t * 2 + 2), F = 118, cyS = R * 0.5;
      const at = [0.1 * Math.sin(tau * t * 3), 0.95, zr - 0.2];
      const cam = camera({ yaw, pitch, dist, F, cx: W / 2, cy: cyS, at });
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const toWorld = (X, Y, Z) => { const y = Y * cp + Z * sp, Z1 = -Y * sp + Z * cp; return [X * cyw + Z1 * syw, y, -X * syw + Z1 * cyw]; };
      const C = add(toWorld(0, 0, dist), at);
      const SUN = nrm([-0.62, 0.36, 0.7]), Lc = cam.rotN(SUN);              // tiefe Abendsonne von hinten links

      const drift = Math.sin(tau * t * 2) * 0.35;
      const RIDERS = [[-0.62, zr + drift], [0.62, zr - drift]];
      const SHX = -SUN[0] / SUN[1] * 1.75, SHZ = -SUN[2] / SUN[1] * 1.75, SHL2 = SHX * SHX + SHZ * SHZ;
      // ---------- Himmel, Hügel, Boden, Mauern, Hecke: pro Zelle per Strahl ----------
      for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
        const d = toWorld((x - W / 2) / F, (cyS - y) / (0.6 * F), -1), dn = len(d);
        let best = 1e9, ch = " ", col = null;
        // Boden
        if (d[1] < -0.002) {
          const tt = -C[1] / d[1];
          if (tt < 170) {
            const wx = C[0] + d[0] * tt, wz = C[2] + d[2] * tt, zp = wrap(wz), fog = clamp((tt - 40) / 120);
            let shade = Math.abs(wx) < 9 && fbm(wx * 0.28 + 3, zp * 0.28, 5) > 0.56;   // Schatten der Pinien
            if (!shade) for (const [rx, rz] of RIDERS) {                     // lange Abendschatten der beiden
              const px = wx - rx, pz = wz - rz, u = clamp((px * SHX + pz * SHZ) / SHL2);
              const ex = px - SHX * u, ez = pz - SHZ * u, wdt = u < 0.38 ? 0.36 : 0.22;
              if (ex * ex + ez * ez < wdt * wdt) { shade = true; break; }
            }
            let h, s, l, c;
            const ax = Math.abs(wx);
            if (ax < 2.6) {                                                     // Asphalt mit Randlinien
              const edge = ax > 2.42, dash = Math.abs(wx + 0.05) < 0.07 && (zp % 6) < 3;
              const hn = hash(Math.floor(wx * 8), Math.floor(zp * 5), 4);
              h = 225; s = 10; l = edge || dash ? 86 : 40 + (hash(Math.floor(wx * 6), Math.floor(zp * 4), 3) - 0.5) * 8;
              c = edge || dash ? "=" : hn > 0.6 ? "%" : hn > 0.25 ? "+" : "=";
            } else if (ax < 3.7) {                                              // Steinplatten
              const seam = (zp % 1.3) < 0.08 || Math.abs(ax - 3.15) < 0.04;
              h = 36; s = 30; l = seam ? 45 : 70 + (hash(Math.floor(zp / 1.3), wx > 0 ? 1 : 2, 6) - 0.5) * 10; c = seam ? "-" : "#";
            } else {                                                            // trockene Erde, Gras, Nadeln
              const n = fbm(wx * 0.5, zp * 0.5, 7), grass = n > 0.55;
              h = grass ? 70 : 28; s = grass ? 35 : 45; l = grass ? 36 : 46 + n * 14; c = hash(Math.floor(wx * 5), Math.floor(zp * 3), 8) > 0.5 ? (grass ? "%" : "#") : grass ? "&" : "+";
            }
            if (shade) { l *= 0.62; h = lerp(h, 225, 0.35); } else { h = lerp(h, 35, 0.25); l = Math.min(92, l * 1.12); }
            l = lerp(l, 72, fog); s = lerp(s, 25, fog);
            best = tt; ch = c; col = hsl(h, s, l);
          }
        }
        // weiße Mauer rechts (x = 4) mit Steinfeld, niedrige Steinmauer links (x = -4.2)
        for (const [px, top, right] of [[4.0, 1.1, true], [-4.2, 0.6, false]]) {
          if ((right && d[0] <= 0) || (!right && d[0] >= 0)) continue;
          const tw = (px - C[0]) / d[0]; if (tw <= 0 || tw >= best) continue;
          const yw = C[1] + d[1] * tw, zw = C[2] + d[2] * tw; if (yw < 0 || yw > top) continue;
          const zp = wrap(zw);
          if (right) {
            if (!wallOn(zw)) continue;
            const q = zp % 20, panel = yw > 0.3 && yw < 0.85 && q > 4 && q < 11;
            if (panel) { const n = fbm(zp * 3, yw * 6, 9); ch = n > 0.55 ? "%" : n > 0.4 ? "#" : "+"; col = hsl(38, 45, 48 + n * 20); }
            else { ch = yw > top - 0.06 ? "=" : hash(Math.floor(zp * 8), Math.floor(yw * 10), 10) > 0.8 ? ":" : "+"; col = hsl(34, 35, 86 - (yw > top - 0.06 ? 8 : 0)); }
          } else {
            const blk = (Math.floor(yw / 0.2) % 2 ? zp + 0.3 : zp) % 0.6 < 0.04 || (yw % 0.2) < 0.03;
            ch = blk ? "-" : "#"; col = hsl(30, 40, blk ? 38 : 58 + (hash(Math.floor(zp / 0.6), Math.floor(yw / 0.2), 11) - 0.5) * 12);
          }
          best = tw;
        }
        // Bougainvillea-Hecke hinter der weißen Mauer (x = 4.7), wogende Oberkante
        if (d[0] > 0) {
          const th = (4.7 - C[0]) / d[0];
          if (th > 0 && th < best) {
            const yh = C[1] + d[1] * th, zh = C[2] + d[2] * th, zp = wrap(zh), top = 1.4 + 1.9 * fbm(zp * 0.18, 1, 12) + 0.4 * n2(zp * 1.3, 2, 13);
            if (yh > 0 && yh < top) {
              const f = fbm(zp * 1.6, yh * 2.2, 14), fl = fbm(zp * 2.6 + 9, yh * 3.1, 15), litE = 1 - clamp((top - yh) / 0.5) * 0.3;
              if (fl > 0.6) { ch = hash(Math.floor(zp * 12), Math.floor(yh * 9), 16) > 0.5 ? "*" : "@"; col = fl > 0.66 && n2(zp * 0.7, yh, 17) > 0.45 ? hsl(330, 85, 50 + (fl - 0.6) * 90) : hsl(40, 30, 88); }
              else { ch = f > 0.55 ? "&" : f > 0.42 ? "%" : "#"; col = hsl(95 + f * 30, 45, (16 + f * 26) * (0.8 + litE * 0.3)); }
              best = th;
            }
          }
        }
        if (col) { g.set(x, y, ch, col, -best); continue; }
        // Himmel mit den goldenen Hügeln von Erice am Horizont
        const az = Math.atan2(d[0], -d[2]), el = Math.asin(d[1] / dn);
        const hill = 0.02 + 0.13 * Math.exp(-(((az + 0.12) / 0.33) ** 2)) + 0.07 * Math.exp(-(((az - 0.45) / 0.3) ** 2)) + 0.012 * (fbm(az * 14, 0, 18) - 0.5) * 2;
        if (el < hill) {
          const u = (hill - el) / Math.max(0.02, hill), n = fbm(az * 40, el * 60, 19), tree = n > 0.6 && u > 0.15;
          g.set(x, y, tree ? "&" : n > 0.45 ? "%" : ":", tree ? hsl(100, 35, 26 + (1 - u) * 10) : hsl(24 + n * 10, 70, 62 - u * 22), -1e5);
          if (Math.abs(az + 0.12) < 0.01 && hill - el < 0.012) g.set(x, y - 1, "‡", hsl(0, 0, 85), -1e5 + 1);   // Antenne auf dem Gipfel
          continue;
        }
        const k = clamp(el / 0.5), cl = fbm(az * 3 + T * 0.01, el * 14, 20), cirrus = cl > 0.6 && el > 0.08;
        const kk = Math.pow(k, 0.55); g.set(x, y, cirrus ? (cl > 0.68 ? "~" : "-") : hash(x, y, 21) > 0.5 ? "=" : "+", cirrus ? hsl(25, 70, 88) : `rgb(${Math.round(lerp(255, 110, kk))},${Math.round(lerp(208, 165, kk))},${Math.round(lerp(168, 240, kk))})`, -2e5);
      }

      // ---------- Stromleitung links ----------
      const pole = z => [-6.2, z];
      const kz0 = Math.floor((zr - 130) / 32), kz1 = Math.ceil((zr + 20) / 32);
      for (let k = kz0; k <= kz1; k++) {
        const [px, pz] = pole(k * 32), b = cam.project([px, 0, pz]), tp = cam.project([px, 8, pz]);
        if (b && tp) { const w = Math.max(0, Math.round(0.14 * F / -b[2])); for (let yy = Math.round(tp[1]); yy <= b[1]; yy++) for (let dx = -w; dx <= w; dx++) g.set(tp[0] + (b[0] - tp[0]) * (yy - tp[1]) / Math.max(1, b[1] - tp[1]) + dx, yy, "|", hsl(35, 25, 60), b[2]); }
        for (const [wx, wy] of [[-6.6, 7.7], [-5.8, 7.7]]) for (let i = 0; i < 60; i++) {
          const u = i / 60, z = (k + u) * 32, sag = 4 * u * (1 - u) * 1.2, q = cam.project([wx, wy - sag, z]);
          if (q) g.set(q[0], q[1], "-", "rgba(40,40,50,.8)", q[2]);
        }
      }

      // ---------- Pinien (Schirmpinien über der Straße) und Palmen ----------
      const pine = (bx, bz, h, lean, cr, seed) => {
        const b = cam.project([bx, 0, bz]); if (!b || -b[2] < 1.5) return;
        const top = [bx + lean, h, bz], tp = cam.project(top); if (!tp) return;
        const steps = Math.max(2, Math.ceil(b[1] - tp[1]));
        for (let i = 0; i <= steps; i++) {
          const u = i / steps, p = [bx + lean * u * u, h * u, bz], q = cam.project(p); if (!q) continue;
          const w = Math.max(0, Math.round((0.28 - u * 0.14) * F / -q[2]));
          for (let dx = -w; dx <= w; dx++) g.set(q[0] + dx, q[1], dx < 0 ? "(" : dx > 0 ? ")" : "|", hsl(20, 25, (dx <= 0 ? 34 : 22) + 6 * Math.sin(u * 40)), q[2]);
        }
        // Krone: flaches Polster aus Nadelbüscheln
        const rx = cr * F / -tp[2], ry = cr * 0.38 * 0.6 * F / -tp[2]; if (rx > 140) return;
        for (let yy = Math.floor(tp[1] - ry); yy <= tp[1] + ry * 0.7; yy++) for (let xx = Math.floor(tp[0] - rx); xx <= tp[0] + rx; xx++) {
          const ex = (xx - tp[0]) / rx, ey = (yy - tp[1]) / ry, e = ex * ex + ey * ey; if (e > 1) continue;
          const n = fbm(ex * 3.2 + seed, ey * 2.4, 22); if (n < 0.36 + e * 0.18) continue;
          const lit = clamp(0.5 - ex * 0.4 - ey * 0.6);
          g.set(xx, yy, n > 0.62 ? "&" : n > 0.5 ? "%" : "#", hsl(lerp(140, 80, lit), 35 + lit * 15, 14 + n * 16 + lit * 16), tp[2] - e);
        }
      };
      const palm = (bx, bz, h) => {
        const b = cam.project([bx, 0, bz]), tp = cam.project([bx + 0.3, h, bz]); if (!b || !tp || -b[2] < 2) return;
        const steps = Math.max(2, Math.ceil(b[1] - tp[1]));
        for (let i = 0; i <= steps; i++) { const u = i / steps, q = cam.project([bx + 0.3 * u, h * u, bz]); if (q) g.set(q[0], q[1], i % 2 ? ")" : "(", hsl(30, 30, 40), q[2]); }
        for (let f = 0; f < 11; f++) {
          const a = f / 11 * Math.PI * 2 + Math.sin(T + f) * 0.05;
          for (let k = 1; k <= 12; k++) { const u = k / 12, q = cam.project([bx + 0.3 + Math.cos(a) * u * 2.4, h - u * u * 1.6 + 0.3, bz + Math.sin(a) * u * 2.4]); if (q) g.set(q[0], q[1], Math.abs(Math.cos(a)) < 0.4 ? "|" : Math.cos(a) * Math.sin(a) > 0 ? "\\" : "/", hsl(95, 45, 26 + (1 - u) * 18), q[2]); }
        }
      };
      for (let k = Math.floor((zr - 110) / 8); k <= Math.ceil((zr + 14) / 8); k++) {
        const z = k * 8, kk = ((k % 20) + 20) % 20;
        for (const side of [-1, 1]) {
          const r = hash(kk, side + 3, 23);
          if (side > 0 && r > 0.72) { palm(8 + r * 3, z + 2, 6 + r * 3); continue; }
          if (r < 0.15) continue;
          pine(side * (6.2 + r * 3), z + r * 3, 6.2 + r * 2.5, -side * (1.6 + r * 1.4), 3 + r * 1.6, kk * 3 + side);
        }
      }
      // Wegweiser links: "ERICE ←"
      for (let k = Math.floor((zr - 90) / PER); k <= Math.ceil((zr + 10) / PER); k++) {
        const z = k * PER - 70, b = cam.project([-3.3, 0, z]), tp = cam.project([-3.3, 1.9, z]); if (!b || !tp || -b[2] < 2) continue;
        for (let yy = Math.round(tp[1]); yy <= b[1]; yy++) g.set(b[0], yy, "|", hsl(0, 0, 60), b[2]);
        const hw = 0.7 * F / -tp[2], hh = 0.35 * 0.6 * F / -tp[2];
        for (let yy = Math.round(tp[1] - hh); yy <= tp[1] + hh; yy++) for (let xx = Math.round(tp[0] - hw); xx <= tp[0] + hw; xx++) g.set(xx, yy, "▓", hsl(150, 50, 18), tp[2] + 0.1);
        if (hw * 2 > 9) g.text(Math.round(tp[0] - 3), Math.round(tp[1]), "ERICE ←", "#f4f4f4", tp[2] + 0.2);
      }

      // ---------- die beiden auf ihren Rädern ----------
      const pts = [];
      const rider = (bx, bz, who) => {
        const her = who === "her", k = her ? 0.93 : 1;
        const Wp = (lx, ly, lz) => [bx + lx, ly, bz - lz];                  // lokal: lz nach vorne
        const dist_ = -zr + (her ? 0.2 : 0), phi = dist_ / 0.34 * 0.45 + (her ? 1.3 : 0);
        const FR = { h: 220, s: 8, l: 16 }, MET = { h: 220, s: 6, l: 62 }, BASK = { h: 30, s: 10, l: 14 };
        // Räder
        for (const hz of [-0.52, 0.55]) {
          const hub = Wp(0, 0.34, hz), rot = dist_ / 0.34;
          for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2; for (const [r, c] of [[0.34, FR], [0.3, MET]]) pts.push({ p: [hub[0], hub[1] + Math.sin(a) * r, hub[2] + Math.cos(a) * r], n: [her ? -1 : 1, 0, 0], c, two: 1 }); }
          for (let s = 0; s < 12; s++) { const a = s / 12 * Math.PI * 2 + rot; for (let j = 1; j < 9; j++) pts.push({ p: [hub[0], hub[1] + Math.sin(a) * j * 0.034, hub[2] + Math.cos(a) * j * 0.034], n: [1, 0, 0], c: MET, two: 1 }); }
        }
        // Rahmen (Tiefeinsteiger), Gabel, Lenker, Sattel, Korb vorne, Gepäckträger
        const BB = Wp(0, 0.3, 0), ST = Wp(0, 0.9 * k, -0.17), HT = Wp(0, 0.98, 0.42), HB = Wp(0, 0.62, 0.48), FH = Wp(0, 0.34, 0.55), RH = Wp(0, 0.34, -0.52);
        tube(pts, HB, Wp(0, 0.36, 0.1), 0.025, 0.025, FR, { dens: 40 }); tube(pts, Wp(0, 0.36, 0.1), BB, 0.025, 0.025, FR, { dens: 40 });
        tube(pts, BB, ST, 0.022, 0.022, FR, { dens: 40 }); tube(pts, ST, RH, 0.015, 0.015, FR, { dens: 40 }); tube(pts, BB, RH, 0.015, 0.015, FR, { dens: 40 });
        tube(pts, HB, HT, 0.025, 0.025, FR, { dens: 40 }); tube(pts, HB, FH, 0.018, 0.018, MET, { dens: 40 });
        const bar = Wp(0, 1.03, 0.36); tube(pts, HT, bar, 0.018, 0.018, FR, { dens: 40 });
        tube(pts, Wp(-0.3, 1.03, 0.34), Wp(0.3, 1.03, 0.34), 0.016, 0.016, FR, { dens: 40 });
        ellipsoid(pts, Wp(0, 0.95 * k + 0.02, -0.2), [0.08, 0.035, 0.13], FR, { den: 3000 });
        box(pts, Wp(0, 0.86, 0.66), [0.17, 0.12, 0.13], (u, v, p) => ((Math.floor(p[1] * 30) + Math.floor((p[0] + p[2]) * 30)) % 2 ? BASK : { h: 30, s: 10, l: 24 }), { dens: 36 });
        box(pts, Wp(0, 0.72, -0.48), [0.1, 0.01, 0.24], FR, { dens: 40 });
        if (!her) for (let i = 0; i < 2; i++) box(pts, Wp(0, 1.0 + i * 0.05, 0.66), [0.08, 0.03, 0.07], i ? { h: 0, s: 0, l: 85 } : { h: 210, s: 20, l: 60 }, { dens: 40 });   // Sachen im Korb
        // Pedale
        const ped = [Wp(-0.13, 0.3 + Math.sin(phi) * 0.17, Math.cos(phi) * 0.17), Wp(0.13, 0.3 - Math.sin(phi) * 0.17, -Math.cos(phi) * 0.17)];
        ped.forEach(p => box(pts, p, [0.05, 0.012, 0.04], FR, { dens: 60 }));
        // Körper
        const SKIN = { h: 24, s: 45, l: 64 }, SHIRT = { h: 40, s: 15, l: 92 }, SHORTS = her ? { h: 45, s: 12, l: 58 } : { h: 210, s: 22, l: 46 }, SHOE = her ? { h: 0, s: 0, l: 88 } : { h: 220, s: 10, l: 30 };
        const hipC = Wp(0, 0.98 * k + 0.06, -0.16), chest = Wp(0, 1.48 * k, 0.04), headC = Wp(0, 1.48 * k + 0.24, 0.1);
        for (const [sx, P] of [[-1, ped[0]], [1, ped[1]]]) {
          const hip = Wp(sx * 0.1, 0.98 * k + 0.06, -0.16), foot = add(P, [0, 0.05, 0]);
          const knee = ik(hip, foot, 0.47 * k, 0.47 * k, [0, 0.2, -1]);
          const mid = add(hip, mul(sub(knee, hip), 0.6));
          tube(pts, hip, mid, 0.085, 0.08, SHORTS, { dens: 34 }); tube(pts, mid, knee, 0.07, 0.065, SKIN, { dens: 34 }); tube(pts, knee, foot, 0.06, 0.045, SKIN, { dens: 34 });
          ellipsoid(pts, add(foot, [0, -0.03, -0.04]), [0.05, 0.045, 0.12], SHOE, { den: 2600 });
        }
        tube(pts, hipC, chest, 0.17 * k, 0.16 * k, SHIRT, { dens: 30 });
        ellipsoid(pts, add(chest, [0, -0.02, 0]), [0.2 * k, 0.1, 0.13], SHIRT, { den: 2200 });
        tube(pts, add(chest, [0, 0.05, 0]), add(headC, [0, -0.12, -0.02]), 0.05, 0.05, SKIN, { dens: 40 });
        // Arme: Lenker, Trinken (er), Händchenhalten
        const hold = smooth(19, 20.5, t) * (1 - smooth(25.5, 27, t));
        const drink = her ? 0 : smooth(8, 9, t) * (1 - smooth(11.5, 12.5, t)) + smooth(31, 32, t) * (1 - smooth(34, 35, t));
        const look = her ? Math.max(smooth(13, 14, t) * (1 - smooth(17, 18, t)), hold) : hold * 0.7;
        let headTilt = drink * 0.35;
        for (const sx of [-1, 1]) {
          const sh = Wp(sx * 0.19 * k, 1.45 * k, 0.04);
          let hand = Wp(sx * 0.29, 1.05, 0.33);
          const inner = her ? sx > 0 : sx < 0;
          if (inner && hold > 0) hand = add(mul(hand, 1 - hold), mul(Wp(her ? 0.62 : -0.62, 1.12, 0.22), hold));
          if (!her && sx > 0 && drink > 0) hand = add(mul(hand, 1 - drink), mul(Wp(0.1, 1.48 * k + 0.24, 0.32), drink));
          const el = ik(sh, hand, 0.31 * k, 0.29 * k, [sx * 0.8, -0.6, -0.4]);
          tube(pts, sh, el, 0.055, 0.05, SHIRT, { dens: 34 }); tube(pts, el, hand, 0.048, 0.042, SHIRT, { dens: 34 });
          ellipsoid(pts, hand, [0.045, 0.045, 0.05], SKIN, { den: 3000 });
          if (!her && sx > 0 && drink > 0.02) {                           // gelbe Flasche
            const bt = add(hand, [0, 0.12 * drink, 0.05]), bb = add(hand, [0, -0.14 + 0.2 * drink, -0.12 * drink - 0.08 * (1 - drink)]);
            tube(pts, bb, bt, 0.045, 0.022, { h: 46, s: 95, l: 52 }, { dens: 40 });
          }
        }
        // Kopf
        const hc = add(headC, [0, -headTilt * 0.03, -headTilt * 0.05]);
        const turn = (her ? 1 : -1) * look * 0.5;
        ellipsoid(pts, hc, [0.1, 0.12, 0.11], SKIN, { den: 2600 });
        if (her) {                                                             // lange blonde Haare, wehen im Fahrtwind
          const HAIR = { h: 44, s: 70, l: 66 };
          ellipsoid(pts, add(hc, [0, 0.03, -0.02]), [0.115, 0.12, 0.12], HAIR, { den: 2600, keep: (p, dd) => dd[2] < 0.55 - turn * dd[0] || dd[1] > 0.5 });
          for (let s = 0; s < 7; s++) {
            const ox = (s - 3) * 0.035, sw = Math.sin(T * 3 + s) * 0.03;
            const a = add(hc, [ox, 0.02, -0.08]), m = add(hc, [ox * 1.4 + sw, -0.22, -0.18 - 0.03 * s % 2]), e = add(hc, [ox * 1.6 + sw * 2, -0.42, -0.27]);
            tube(pts, a, m, 0.035, 0.032, HAIR, { dens: 40 }); tube(pts, m, e, 0.032, 0.015, { h: 42, s: 65, l: 60 }, { dens: 40 });
          }
        } else {                                                               // dunkelblaue NY-Kappe
          const CAP = { h: 222, s: 45, l: 18 };
          ellipsoid(pts, add(hc, [0, 0.05, 0]), [0.112, 0.08, 0.12], CAP, { den: 3000, keep: (p, dd) => dd[1] > -0.1 });
          ellipsoid(pts, add(hc, [turn * 0.08, 0.03, 0.15]), [0.08, 0.012, 0.08], CAP, { den: 3500 });
          ellipsoid(pts, add(hc, [0, -0.02, -0.07]), [0.1, 0.06, 0.06], { h: 25, s: 30, l: 22 }, { den: 2000 });   // kurze Haare hinten
        }
      };
      rider(-0.62, zr + drift, "her"); rider(0.62, zr - drift, "him");
      const RAMP = ":-=+*%#@";
      for (const pt of pts) {
        const q = cam.project(pt.p); if (!q) continue;
        let nc = cam.rotN(pt.n); if (pt.two && nc[2] < 0) nc = mul(nc, -1); if (nc[2] < -0.2) continue;
        const dif = light(nc, Lc, false), rim = Math.pow(1 - Math.abs(nc[2]), 3) * 0.2;
        const b = clamp(0.32 + dif * 0.7 + rim), c = pt.c;
        g.set(q[0], q[1], RAMP[Math.min(7, Math.floor(b * 8))], hsl(lerp(c.h, 35, dif * 0.08 * (c.s > 30 ? 0 : 1)), c.s, Math.min(95, c.l * (0.55 + b * 0.6))), q[2] + 0.02);
      }

      // ---------- fliegende Blütenblätter und Vögel ----------
      for (let i = 0; i < 60; i++) {
        const lz = wrap(hash(i, 1, 30) * PER - T * 1.5) - PER / 2, p = [4.5 - hash(i, 2, 30) * 7 + Math.sin(T + i) * 0.4, 0.4 + hash(i, 3, 30) * 2.6 + Math.sin(T * 1.7 + i) * 0.2, zr + lz * 0.18 - 4];
        const q = cam.project(p); if (q) g.set(q[0], q[1], "•", hash(i, 4, 30) > 0.4 ? hsl(330, 85, 62) : "#fff6f0", q[2] + 0.05);
      }
      for (let i = 0; i < 5; i++) {
        const x = ((hash(i, 1, 31) * W + T * (3 + i)) % (W + 20)) - 10, y = 6 + hash(i, 2, 31) * 12 + Math.sin(T + i) * 1.5;
        g.text(Math.round(x), Math.round(y), Math.sin(T * 6 + i) > 0 ? "v" : "-", "rgba(40,40,60,.7)", -1.5e5);
      }
    },
  });
})();
