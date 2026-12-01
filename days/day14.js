// Türchen 14: Heiße Schokolade. Kakao fließt in die Tasse, Marshmallows plumpsen hinein,
// der Dampf steigt in Schwaden auf und formt ein Herz. Dazu Plätzchen, Lichterkette und Schnee vor dem Fenster.
(() => {
  const { S3, hash } = ASCII;
  const LOOP = 30;
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const MR = 0.55, MH = 1.15;                                  // Tassenradius und -höhe
  const RED = [355, 70, 46], CREAM = [40, 40, 92], COCOA = [22, 55, 26];

  const MUG = [];
  // Außenwand: rot mit weißem Band, darin kleine Herzen und Punkte
  for (let i = 0; i < 260; i++) for (let j = 0; j <= 70; j++) {
    const a = i / 260 * Math.PI * 2, y = j / 70 * MH, r = MR * (1 + 0.04 * Math.sin(y * 2.6));
    const band = y > 0.5 && y < 0.78;
    const u = (a / (Math.PI * 2)) * 14, fu = u - Math.floor(u), fv = (y - 0.5) / 0.28;
    // kleines Herz im Band: Herzformel in (fu, fv)
    const hx = (fu - 0.5) * 2.6, hy = (fv - 0.45) * 2.6, heart = Math.pow(hx * hx + hy * hy - 1, 3) - hx * hx * hy * hy * hy < 0;
    const c = band ? (heart ? [350, 80, 55] : CREAM) : (j % 23 === 0 ? [355, 60, 36] : RED);
    MUG.push({ p: [Math.cos(a) * r, y, Math.sin(a) * r], n: [Math.cos(a), -0.1, Math.sin(a)], c });
  }
  // Innenwand (dunkel) und Rand
  for (let i = 0; i < 200; i++) for (let j = 0; j <= 20; j++) {
    const a = i / 200 * Math.PI * 2, y = MH - j / 20 * 0.6, r = MR * 0.92;
    MUG.push({ p: [Math.cos(a) * r, y, Math.sin(a) * r], n: [-Math.cos(a), 0, -Math.sin(a)], c: [355, 55, 40], inner: y });
  }
  for (let i = 0; i < 240; i++) for (let k = 0; k < 6; k++) {
    const a = i / 240 * Math.PI * 2, b = k / 6 * Math.PI * 2, R0 = MR * 0.97, r = 0.035;
    MUG.push({ p: [Math.cos(a) * (R0 + Math.cos(b) * r), MH + Math.sin(b) * r, Math.sin(a) * (R0 + Math.cos(b) * r)], n: [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], c: CREAM });
  }
  // Henkel: halber Ring an der Seite
  for (let i = 0; i <= 90; i++) for (let k = 0; k < 14; k++) {
    const a = -Math.PI / 2 + i / 90 * Math.PI, b = k / 14 * Math.PI * 2, R0 = 0.3, r = 0.075;
    const cx = MR + 0.02 + Math.cos(a) * (R0 + Math.cos(b) * r) * 0.85, cy = 0.6 + Math.sin(a) * (R0 + Math.cos(b) * r);
    MUG.push({ p: [cx, cy, Math.sin(b) * r], n: [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)], c: RED });
  }
  // Untertasse
  S3.ellipsoid(MUG, [0, 0.03, 0], [0.82, 0.05, 0.82], [40, 25, 80], { den: 1400, keep: p => p[1] > 0.02 });
  // Plätzchenteller mit Sternen und Lebkuchenherz
  const PLATE = [];
  S3.ellipsoid(PLATE, [-2.15, 0.03, 0.5], [0.75, 0.04, 0.75], [210, 15, 75], { den: 1400, keep: p => p[1] > 0.02 });
  const star = (cx, cz, R, rot, col, icing) => {
    for (let r = 0; r <= R; r += 0.018) for (let a = 0; a < Math.PI * 2; a += 0.02 / Math.max(r, 0.02)) {
      const lim = R * (0.62 + 0.38 * Math.abs(Math.cos((a + rot) * 2.5)));
      if (r > lim) continue;
      const edge = r > lim - 0.035;
      PLATE.push({ p: [cx + Math.cos(a) * r, 0.1 + (edge ? 0 : 0.03), cz + Math.sin(a) * r], n: [0, 1, 0], c: edge && icing ? [0, 0, 97] : col });
    }
  };
  star(-2.4, 0.35, 0.32, 0.2, [28, 60, 42], true);
  star(-1.85, 0.65, 0.28, 0.9, [32, 55, 50], true);
  star(-2.3, 0.85, 0.24, 0.5, [40, 70, 62], false);
  for (let i = 0; i < 18; i++) PLATE.push({ p: [-2.3 + Math.cos(i) * 0.08, 0.15, 0.85 + Math.sin(i) * 0.08], n: [0, 1, 0], c: [350, 80, 55] });
  // Zimtstangen
  S3.tube(PLATE, [0.9, 0.06, 0.9], [1.7, 0.06, 0.55], 0.05, 0.05, [20, 55, 32], { dens: 70 });
  S3.tube(PLATE, [0.95, 0.15, 0.98], [1.75, 0.15, 0.63], 0.05, 0.05, [22, 50, 38], { dens: 70 });
  // Tisch aus Holzdielen
  const TABLE = [];
  for (let x = -3.6; x <= 3.6; x += 0.075) for (let z = -1.6; z <= 2.2; z += 0.075) {
    const plank = Math.floor((z + 1.6) / 0.6), grain = Math.sin(x * 7 + plank * 3 + Math.sin(x * 2.3) * 2) * 0.5 + 0.5;
    TABLE.push({ p: [x, 0, z], n: [0, 1, 0], c: [26 + plank * 3, 50, 22 + grain * 10], seam: (z + 1.6) % 0.6 < 0.08 });
  }
  // Marshmallows: weiß und rosa, fallen nacheinander in die Tasse
  const MALLOWS = [];
  for (let k = 0; k < 6; k++) {
    const pts = [];
    S3.box(pts, [0, 0, 0], [0.085, 0.07, 0.085], k % 2 ? [345, 60, 85] : [40, 30, 96], { dens: 110 });
    MALLOWS.push({ pts, t0: 6 + k * 1.1, a: hash(k, 1, 2) * 6.28, r: 0.12 + hash(k, 2, 2) * 0.24, spin: hash(k, 3, 2) * 6 });
  }
  // Dampfteilchen und Herzform
  const STEAM = Array.from({ length: 420 }, (_, i) => ({ x: (hash(i, 1, 6) - 0.5) * 1.6, sp: 2.5 + hash(i, 2, 6) * 3, ph: hash(i, 3, 6) * 6.28, life: 6 + hash(i, 4, 6) * 5, h: (hash(i, 5, 6) * 2 - 1) }));

  registerDay(14, {
    cols: 150, rows: 86, vary: true,
    caption: "Türchen 14",
    frame(g, T) {
      const { clamp, ease } = ASCII, { hsl } = S3;
      const W = g.cols, R = g.rows, t = T % LOOP;
      const fade = smooth(0, 1, t) * (1 - smooth(LOOP - 1.2, LOOP, t));

      // ---------- Fenster mit Schnee und Lichterkette ----------
      const WX0 = 22, WX1 = W - 22, WY0 = 6, WY1 = 34;
      for (let y = WY0; y <= WY1; y++) for (let x = WX0; x <= WX1; x++) {
        const frame = y === WY0 || y === WY1 || x === WX0 || x === WX1 || x === Math.round(W / 2) || y === Math.round((WY0 + WY1) / 2);
        if (frame) { g.set(x, y, x === WX0 || x === WX1 || x === Math.round(W / 2) ? "|" : "=", hsl(25, 35, 30), -900); continue; }
        const sky = (y - WY0) / (WY1 - WY0), n = hash(x, y, 4);
        if (n > 0.93) g.set(x, y, ".", hsl(225, 40, 18 + sky * 14), -950);
      }
      // Mond und verschneite Dächer draußen
      ASCII.disc(g, WX1 - 18, 12, 4, 2.6, (dx, dy) => [Math.hypot(dx, dy) > 0.8 ? "o" : "@", hsl(48, 60, 82)], -940);
      for (let x = WX0 + 1; x < WX1; x++) {
        const roof = WY1 - 6 - Math.round(3 * Math.abs(Math.sin(x * 0.18)) + (x % 17 < 8 ? 2 : 0));
        for (let y = roof; y < WY1; y++) g.set(x, y, y === roof ? "^" : (x * 7 + y * 3) % 11 === 0 ? "#" : ":", y === roof ? "#eef4ff" : (x * 7 + y * 3) % 11 === 0 ? hsl(45, 90, 60) : hsl(225, 25, 22), -930);
      }
      for (let i = 0; i < 90; i++) {
        const y = WY0 + 1 + ((hash(i, 1, 8) * 40 + T * (2 + hash(i, 2, 8) * 2)) % (WY1 - WY0 - 2));
        const x = WX0 + 1 + ((hash(i, 3, 8) * (WX1 - WX0) + Math.sin(T + i) * 2 + (WX1 - WX0)) % (WX1 - WX0 - 2));
        if (Math.round(x) === Math.round(W / 2) || Math.round(y) === Math.round((WY0 + WY1) / 2)) continue;
        g.set(x, y, hash(i, 4, 8) > 0.6 ? "*" : "·", "rgba(240,246,255,.85)", -920);
      }
      const BULB = [[0, 85, 60], [45, 95, 58], [130, 70, 50], [200, 85, 60], [280, 70, 65]];
      for (let x = 2; x < W - 2; x++) {
        const y = 2 + Math.round(Math.sin((x / (W - 4)) * Math.PI * 4) * 1.5 + 1.5);
        g.set(x, y, "~", hsl(120, 30, 25), -800);
        if (x % 6 === 0) {
          const k = (x / 6) | 0, on = (k + Math.floor(T * 2.5)) % 3 !== 0, c = BULB[k % BULB.length];
          g.set(x, y + 1, on ? "@" : "o", hsl(c[0], c[1], on ? c[2] + 15 : c[2] - 25), -790);
          if (on) for (const [dx, dy] of [[-1, 1], [1, 1], [0, 2]]) g.set(x + dx, y + 1 + dy, "·", `hsla(${c[0]},90%,70%,.45)`, -795);
        }
      }

      // ---------- 3D-Szene ----------
      const cam = S3.camera({ yaw: 0.15 * Math.sin(T * 0.25), pitch: 0.42, dist: 8.5, F: 340, cx: W / 2 + 8, cy: R * 0.7, at: [0, 0.5, 0] });
      const L = S3.nrm([-0.5, 0.65, 0.55]);
      const draw = (q, p, extra = 0) => {
        const s = cam.project(p); if (!s) return null;
        const n = cam.rotN(q.n), l = clamp(0.32 + 0.75 * S3.light(n, L, true));
        const ch = l > 0.82 ? "%" : l > 0.68 ? "#" : l > 0.54 ? "=" : l > 0.42 ? "+" : l > 0.3 ? "-" : ":";
        g.set(s[0], s[1], ch, hsl(q.c[0], q.c[1], Math.min(96, q.c[2] * (0.4 + l * 0.8) * fade + extra)), s[2]);
        return s;
      };
      for (const q of TABLE) {
        const s = cam.project(q.p); if (!s) continue;
        const glow = clamp(1 - Math.hypot(q.p[0], q.p[2]) / 2.2) * 12;
        g.set(s[0], s[1], q.seam ? "_" : hash(Math.round(s[0]), Math.round(s[1]), 2) > 0.5 ? "=" : "-", hsl(q.c[0], q.c[1], (q.c[2] + glow) * fade), s[2]);
      }
      for (const q of PLATE) draw(q, q.p);
      // Füllstand: Kakao läuft hinein (0.6 – 5 s)
      const level = 0.12 + (MH - 0.2 - 0.12) * ease(clamp((t - 0.6) / 4.4));
      for (const q of MUG) {
        if (q.inner !== undefined && q.inner < level) continue;              // unter der Oberfläche verdeckt
        draw(q, q.p);
      }
      // Kakaooberfläche mit Wirbel
      const sw = T * 0.6;
      for (let r = 0; r < MR * 0.9; r += 0.022) for (let a = 0; a < Math.PI * 2; a += 0.03 / Math.max(r, 0.04)) {
        const s = cam.project([Math.cos(a) * r, level, Math.sin(a) * r]); if (!s) continue;
        const spiral = 0.5 + 0.5 * Math.sin(a * 2 - r * 18 + sw * 3);
        const foam = r > MR * 0.8;
        g.set(s[0], s[1], foam ? "o" : spiral > 0.7 ? "~" : "-", foam ? hsl(30, 45, 62 * fade) : hsl(COCOA[0], COCOA[1], (COCOA[2] + spiral * 14) * fade), s[2] + 0.001);
      }
      // Kakaostrahl beim Eingießen
      if (t > 0.4 && t < 5.2) {
        const top = cam.project([0.05, 4, 0]), bot = cam.project([0.05, level, 0]);
        for (let y = Math.round(top[1]); y <= bot[1]; y++) for (let dx = -1; dx <= 1; dx++)
          g.set(bot[0] + dx + Math.sin(y * 0.7 + T * 10) * 0.4, y, dx ? "|" : "#", hsl(22, 60, 30 + (dx ? 0 : 10)), 50);
        for (let i = 0; i < 10; i++) {
          const a = T * 5 + i, rr = 0.15 + ((T * 2 + i * 0.3) % 1) * 0.3, s = cam.project([Math.cos(a) * rr, level + 0.04, Math.sin(a) * rr]);
          if (s) g.set(s[0], s[1], "°", hsl(25, 50, 45), 50);
        }
      }
      // Marshmallows fallen hinein, spritzen und schwimmen dann im Kreis
      for (const m of MALLOWS) {
        const k = (t - m.t0) / 0.9;
        if (k < 0) continue;
        const a = m.a + Math.max(0, t - m.t0 - 0.9) * 0.35;
        let cx = Math.cos(a) * m.r, cz = Math.sin(a) * m.r, cy;
        if (k < 1) cy = level + 3 * (1 - k * k); else cy = level + 0.03 + Math.sin((t - m.t0) * 3) * 0.015 * Math.exp(-(t - m.t0 - 0.9));
        const sp = m.spin + Math.min(k, 1) * 4, c = Math.cos(sp), s = Math.sin(sp);
        for (const q of m.pts) {
          const p = [q.p[0] * c - q.p[2] * s + cx, q.p[1] + cy, q.p[0] * s + q.p[2] * c + cz];
          if (k >= 1 && p[1] < level) continue;
          const n = [q.n[0] * c - q.n[2] * s, q.n[1], q.n[0] * s + q.n[2] * c];
          draw({ n, c: q.c }, p, 6);
        }
        if (k > 1 && k < 1.8) for (let i = 0; i < 12; i++) {                      // Spritzer
          const u = (k - 1) / 0.8, ang = i / 12 * 6.28, rr = 0.05 + u * 0.25;
          const sp2 = cam.project([cx + Math.cos(ang) * rr, level + Math.sin(u * Math.PI) * 0.25, cz + Math.sin(ang) * rr]);
          if (sp2) g.set(sp2[0], sp2[1], "°", hsl(25, 55, 40), 60);
        }
      }

      // ---------- Dampf: steigt in Schwaden auf, formt dann ein Herz ----------
      const top = cam.project([0, MH + 0.1, 0]);
      const heartK = smooth(14, 16.5, t) * (1 - smooth(22, 24.5, t));
      const steamOn = smooth(4, 7, t) * (1 - smooth(LOOP - 2, LOOP - 0.5, t));
      STEAM.forEach((p, i) => {
        const age = (T * 0.25 * p.sp / 3 + p.ph) % 1;                          // 0..1 aufsteigen
        let x = top[0] + p.x * 18 + Math.sin(age * 6 + p.ph + T) * 4 * age, y = top[1] - 2 - age * 32;
        const ht = (i / STEAM.length) * Math.PI * 2;                         // Herzkurve
        const hx = 16 * Math.pow(Math.sin(ht), 3), hy = 13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht);
        const tx = top[0] + hx * 1.35 + Math.sin(T * 2 + i) * 0.4, ty = top[1] - 24 - hy * 0.8;
        x += (tx - x) * heartK; y += (ty - y) * heartK;
        const a = steamOn * (heartK > 0.5 ? 0.9 : Math.sin(age * Math.PI) * 0.7);
        if (a <= 0.03) return;
        const pink = heartK;
        g.set(x, y, heartK > 0.6 ? (hash(i, 7, 6) > 0.6 ? "♥" : "*") : age < 0.3 ? "~" : age < 0.7 ? "(" : "·",
          pink > 0.3 ? `hsla(${345 + Math.sin(T + i) * 10},${60 + pink * 30}%,${78}%,${a})` : `rgba(240,240,250,${a})`, 70);
      });
    },
  });
})();
