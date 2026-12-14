// Türchen 16: Nordlichter in 3D. Bunte Lichtvorhänge (grün, türkis, violett, pink, gold) wogen hoch über einem
// zugefrorenen See in Lappland, spiegeln sich im Eis und färben Schnee, Tannen und Berge. Die Kamera gleitet langsam
// am Ufer entlang, an einer Holzhütte mit warmem Fenster vorbei, und schaut zum Himmel.
(() => {
  const { hash } = ASCII;
  const LOOP = 60;                                                          // Kamerafahrt wiederholt sich alle 60 s
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const n1 = (x, s) => { const i = Math.floor(x), f = x - i, a = hash(i, s, 1), b = hash(i + 1, s, 1); return a + (b - a) * f * f * (3 - 2 * f); };
  const n2 = (x, y, sd) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi, sd), b = hash(xi + 1, yi, sd), c = hash(xi, yi + 1, sd), d = hash(xi + 1, yi + 1, sd); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, sd) => 0.5 * n2(x, y, sd) + 0.3 * n2(x * 2.1, y * 2.1, sd + 1) + 0.2 * n2(x * 4.3, y * 4.3, sd + 2);
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

  // Farbtabelle: Farbton (0..359) -> kräftiges RGB, damit die Lichtpunkte schnell addiert werden können
  const HUE = [];
  for (let h = 0; h < 360; h++) {
    const f = n => { const k = (n + h / 30) % 12; return 0.5 - 0.5 * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
    HUE.push([f(0), f(8), f(4)]);
  }
  const hueRGB = h => HUE[((Math.round(h) % 360) + 360) % 360];
  // RGB-Farbtexte zwischenspeichern (auf 16 Stufen pro Kanal gerundet)
  const RC = new Map();
  const rgb = (r, g, b) => {
    const q = v => Math.max(0, Math.min(15, Math.round(v / 17)));
    const k = (q(r) << 8) | (q(g) << 4) | q(b); let s = RC.get(k);
    if (!s) RC.set(k, s = `rgb(${q(r) * 17},${q(g) * 17},${q(b) * 17})`); return s;
  };

  // ---------- Nordlicht-Vorhänge: geschwungene Bänder in der Höhe, jedes in eigenen Farben ----------
  //   z0: Abstand (Richtung -z), y0: Unterkante, h: Höhe, hue: Farbe unten, top: Farbverschiebung nach oben
  const CURTAINS = [
    { z0: -150, amp: 22, y0: 18, h: 34, hue: 135, top: 150, f: 0.018, sp: 0.07, x0: -170, x1: 170, s: 1, w: 1.0 },
    { z0: -105, amp: 16, y0: 20, h: 30, hue: 175, top: 140, f: 0.024, sp: -0.06, x0: -140, x1: 120, s: 2, w: 1.05 },
    { z0: -78, amp: 12, y0: 24, h: 26, hue: 300, top: 70, f: 0.03, sp: 0.09, x0: -60, x1: 140, s: 3, w: 0.95 },
    { z0: -55, amp: 9, y0: 30, h: 22, hue: 105, top: 200, f: 0.04, sp: -0.1, x0: -110, x1: 40, s: 4, w: 1.0 },
    { z0: -190, amp: 26, y0: 14, h: 26, hue: 40, top: 280, f: 0.014, sp: 0.05, x0: -220, x1: 220, s: 5, w: 0.55 },
  ];
  // Tannen: fest verteilt rund um den See (nicht im Wasser und nicht auf der Hütte)
  const LAKE = { x: 0, z: -36, rx: 40, rz: 30 };
  const inLake = (x, z) => ((x - LAKE.x) / LAKE.rx) ** 2 + ((z - LAKE.z) / LAKE.rz) ** 2 < 1;
  const CABIN = [-24, -14];
  const FIRS = [];
  for (let i = 0; FIRS.length < 70 && i < 600; i++) {
    const x = (hash(i, 1, 60) - 0.5) * 200, z = 12 - hash(i, 2, 60) * 120;
    if (inLake(x * 0.92, z * 0.92 - 4)) continue;
    if (Math.hypot(x - CABIN[0], z - CABIN[1]) < 9) continue;
    if (Math.abs(x) < 14 && z > -8) continue;                               // Kamerabahn frei halten
    FIRS.push([x, z, 3 + hash(i, 3, 60) * 4.5, i]);
  }
  // ein paar große Tannen nah an der Kamera als Rahmen
  FIRS.push([24, -9, 8, 904], [17, -13, 6, 905], [-34, -22, 7, 906], [-31, -12, 6, 907], [-17, -19, 5, 908], [-29, -4, 9, 909], [28, 0, 10, 910]);

  registerDay(16, {
    cols: 160, rows: 90, vary: true,
    caption: "Türchen 16",
    frame(g, T) {
      const { clamp } = ASCII, { hsl, camera } = ASCII.S3;
      const W = g.cols, R = g.rows, t = T % LOOP, tau = Math.PI * 2 / LOOP;
      const N = W * R;

      // ---------- Kamera: gleitet am Ufer entlang und schaut leicht nach oben ----------
      const yaw = 0.12 + 0.44 * Math.sin(tau * t + 0.3) + 0.05 * Math.sin(tau * t * 3 + 1);
      const pitch = -0.16 - 0.05 * Math.sin(tau * t * 2 + 0.5);
      const dist = 20, F = 104, cyS = R * 0.44;
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const toWorld = (X, Y, Z) => { const y = Y * cp + Z * sp, Z1 = -Y * sp + Z * cp; return [X * cyw + Z1 * syw, y, -X * syw + Z1 * cyw]; };
      const C = [5 * Math.sin(tau * t), 3.1 + 0.4 * Math.sin(tau * t * 2), 6 - 2.5 * Math.cos(tau * t)];   // Kamera gleitet am Ufer
      const at = add(C, toWorld(0, 0, -dist));
      const cam = camera({ yaw, pitch, dist, F, cx: W / 2, cy: cyS, at });

      // Gesamthelligkeit atmet langsam, ab und zu ein heller Ausbruch ("Substorm")
      const burst = smooth(0.0, 0.08, ((T / 23) % 1)) * (1 - smooth(0.12, 0.45, ((T / 23) % 1)));
      const glowAll = 0.75 + 0.2 * Math.sin(T * 0.21) + 0.45 * burst;
      const hueShift = 25 * Math.sin(T * 0.05);

      // ---------- Nordlicht als 3D-Punkte, additiv in einen Lichtpuffer (Himmel) und gespiegelt (See) ----------
      const AR = new Float32Array(N), AG = new Float32Array(N), AB = new Float32Array(N);
      const MR = new Float32Array(N), MG = new Float32Array(N), MB = new Float32Array(N);
      let ambR = 0, ambG = 0, ambB = 0, ambN = 0;
      const splat = (bufR, bufG, bufB, sx, sy, c, a) => {
        const x = Math.round(sx), y = Math.round(sy);
        if (x < 0 || y < 0 || x >= W || y >= R) return;
        const i = y * W + x; bufR[i] += c[0] * a; bufG[i] += c[1] * a; bufB[i] += c[2] * a;
      };
      for (const c of CURTAINS) {
        const len = c.x1 - c.x0;
        // Dichte je nach Entfernung, damit nahe Vorhänge keine Lücken bekommen
        const cols = Math.round(len * (c.z0 > -90 ? 3.4 : c.z0 > -160 ? 2.4 : 1.7)), rows = c.z0 > -90 ? 40 : 28;
        for (let i = 0; i <= cols; i++) {
          const s = i / cols, x = c.x0 + len * s;
          const fx = x * c.f + T * c.sp;
          // Falten: zwei Wellen und Rauschen verbiegen das Band, die Falten wandern
          const z = c.z0 + c.amp * Math.sin(fx * 2.2 + c.s) + c.amp * 0.6 * Math.sin(fx * 5.3 - T * 0.25 + c.s * 2) + (n1(fx * 3, c.s) - 0.5) * c.amp;
          const edge = smooth(0, 0.12, s) * smooth(1, 0.88, s);
          const pulse = 0.15 + 1.25 * smooth(0.25, 0.85, n1(x * 0.035 - T * 0.35 * Math.sign(c.sp) + c.s * 7, c.s + 10));
          const ray = Math.pow(n1(x * 1.1 + T * 0.9 * c.sp * 8 + c.s * 3, c.s + 20), 2.2) * 1.5 + 0.15 + 0.2 * n1(x * 0.2, c.s + 40);   // senkrechte Strahlen
          const amp = edge * pulse * ray * glowAll * c.w;
          if (amp < 0.04) continue;
          const hgt = c.h * (0.65 + 0.6 * n1(x * 0.04 + T * 0.08, c.s + 30));
          const yb = c.y0 + 3 * Math.sin(fx * 1.3 + T * 0.2 + c.s);
          const hb = c.hue + hueShift + 45 * Math.sin(x * 0.012 + T * 0.07 + c.s);
          for (let k = 0; k < rows; k++) {
            const u = k / rows;
            const prof = (u < 0.04 ? 0.55 + u / 0.04 * 0.75 : 1.3 * Math.exp(-(u - 0.04) * 2.6)) * amp;
            if (prof < 0.03) continue;
            const y = yb + u * hgt, p = [x, y, z];
            const col = hueRGB(hb + c.top * Math.pow(u, 0.8));
            const q = cam.project(p);
            if (q) {
              const a = prof * 0.15 * (c.z0 > -90 ? 1.45 : c.z0 > -160 ? 1.4 : 2);
              splat(AR, AG, AB, q[0], q[1], col, a);
              if (u < 0.3) { ambR += col[0] * a; ambG += col[1] * a; ambB += col[2] * a; ambN++; }
            }
            if (u < 0.5 && (k & 1) === 0 && (i & 1) === 0) {                                  // Spiegelbild im Eis (unter der Eisfläche)
              const m = cam.project([x, -y, z]); if (m) splat(MR, MG, MB, m[0], m[1], col, prof);
            }
          }
        }
      }
      // Farbe, mit der das Nordlicht die Landschaft anleuchtet
      const an = Math.max(1, ambN) / 3.2;
      const amb = [Math.min(1, ambR / an), Math.min(1, ambG / an), Math.min(1, ambB / an)];
      const ambL = Math.max(amb[0], amb[1], amb[2]) || 1;
      const tint = [amb[0] / ambL, amb[1] / ambL, amb[2] / ambL];
      const lit = (base, k) => rgb(base[0] * (1 - k) + tint[0] * 255 * k, base[1] * (1 - k) + tint[1] * 255 * k, base[2] * (1 - k) + tint[2] * 255 * k);

      const AUR = ".:;!|I";                                                  // Zeichen nach Lichtstärke
      const auroraCell = (i, r0, g0, b0, mul) => {
        const r = AR[i] * mul, gg = AG[i] * mul, b = AB[i] * mul, I = Math.max(r, gg, b);
        return [I, r, gg, b];
      };

      // ---------- pro Zelle: Strahl gegen Eis, Schnee, Berge und Himmel ----------
      for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const d = toWorld((x - W / 2) / F, (cyS - y) / (0.6 * F), -1), dn = Math.hypot(d[0], d[1], d[2]);
        const el = Math.asin(d[1] / dn), az = Math.atan2(d[0], -d[2]);
        // Berge rundherum (weit weg), mit Schneeflanken
        const ridge = 0.035 + 0.05 * fbm(az * 2.2 + 3, 0, 40) + 0.035 * Math.exp(-(((az - 0.35) / 0.18) ** 2)) + 0.02 * Math.exp(-(((az + 0.6) / 0.25) ** 2));
        if (d[1] < -0.0015) {
          const tt = -C[1] / d[1], wx = C[0] + d[0] * tt, wz = C[2] + d[2] * tt;
          if (tt < 260 && !(el > -0.004 && el < ridge && tt > 200)) {
            const fog = clamp((tt - 60) / 180);
            if (inLake(wx, wz)) {
              // Eis: dunkel, mit Rissen, darin das gespiegelte Nordlicht und Sterne
              const mr = MR[i], mg = MG[i], mb = MB[i], MI = Math.max(mr, mg, mb);
              const crack = Math.abs(n2(wx * 0.25, wz * 0.25, 41) - 0.5) < 0.02 || Math.abs(n2(wx * 0.6 + 7, wz * 0.6, 42) - 0.5) < 0.012;
              if (MI > 0.06) {
                const k = Math.min(1, MI), s = 255 * (0.35 + 0.6 * k) / Math.max(MI, 0.3);
                g.set(x, y, MI > 0.7 ? "=" : MI > 0.35 ? "-" : "~", rgb(Math.min(255, mr * s), Math.min(255, mg * s), Math.min(255, mb * s)), -tt);
              } else {
                const rel = [d[0], -d[1], d[2]], star = hash(Math.floor(Math.atan2(rel[0], -rel[2]) * 160), Math.floor(Math.asin(-d[1] / dn) * 160), 43) > 0.985;
                g.set(x, y, crack ? "/" : star ? "·" : hash(x, y, 44) > 0.75 ? "-" : " ", crack ? lit([150, 175, 205], 0.25) : star ? "rgba(220,230,255,.45)" : lit([40, 60, 90], 0.25), -tt);
              }
            } else {
              // Schnee: Wellen und Glitzern, vom Nordlicht gefärbt
              const n = fbm(wx * 0.15, wz * 0.15, 45), sparkle = hash(x, y, 46 + Math.floor(T * 3) % 7) > 0.995 && tt < 40;
              const shore = inLake(wx * 0.97, wz * 0.97 + 1.5) ? 0.75 : 1;
              const l = (0.42 + 0.3 * n) * shore * (1 - fog * 0.35);
              const k = 0.32 + 0.18 * (1 - fog);
              g.set(x, y, sparkle ? "•" : n > 0.62 ? "~" : n > 0.45 ? ":" : ".", sparkle ? "#ffffff" : lit([170 * l + 25, 185 * l + 25, 225 * l + 25], k), -tt);
            }
            continue;
          }
        }
        if (el < ridge) {
          const u = (ridge - el) / ridge, n = fbm(az * 30, el * 50, 47);
          const snow = u < 0.35 + 0.25 * n || n > 0.68;
          g.set(x, y, u < 0.06 ? "^" : snow ? (n > 0.5 ? "%" : ":") : n > 0.5 ? "%" : "-", snow ? lit([95, 105, 140], 0.4) : lit([16, 20, 38], 0.22), -1e5);
          continue;
        }
        // Himmel: Verlauf, Milchstraße, Sterne, darüber das Nordlicht
        const [I, ar, ag, ab] = auroraCell(i, 0, 0, 0, 1);
        if (I > 0.07) {
          const k = Math.min(1, I), s = 255 * (0.18 + 0.82 * Math.pow(k, 0.85)) / I;
          const ch = AUR[Math.min(AUR.length - 1, Math.floor(Math.min(0.999, I / 1.2) * AUR.length))];
          g.set(x, y, ch, rgb(Math.min(255, ar * s + 10), Math.min(255, ag * s + 10), Math.min(255, ab * s + 20)), -2e5 + I);
          continue;
        }
        const sx = Math.floor(az * 160), sy = Math.floor(el * 160), sh = hash(sx, sy, 48);
        const mw = Math.exp(-(((el - 0.55 - 0.3 * az) / 0.12) ** 2)) * fbm(az * 6, el * 6, 49);
        if (sh > 0.982) {
          const tw = 0.5 + 0.5 * Math.sin(T * (1 + sh * 40) + sx);
          g.set(x, y, tw > 0.8 && sh > 0.995 ? "*" : "·", `rgba(225,232,255,${(0.35 + tw * 0.6).toFixed(2)})`, -3e5);
        } else if (mw > 0.32 && hash(x, y, 50) > 0.55) g.set(x, y, ".", rgb(70 + mw * 60, 70 + mw * 50, 120 + mw * 60), -3e5);
        else if (hash(x, y, 51) > 0.8) g.set(x, y, ".", hsl(235, 45, 9 + Math.max(0, 1 - el * 2) * 7), -3e5);
      }

      // ---------- Tannen mit Schnee, Rand vom Nordlicht angeleuchtet ----------
      const fir = (bx, bz, h, seed) => {
        const b = cam.project([bx, 0, bz]), tp = cam.project([bx, h, bz]); if (!b || !tp || -b[2] < 1) return;
        const rows = Math.max(2, Math.ceil(b[1] - tp[1])), wBase = 0.36 * h * F / -b[2];
        if (wBase > 60) return;
        for (let r = 0; r <= rows; r++) {
          const u = r / rows, yy = Math.round(tp[1] + r), tier = (u * 4.2) % 1;
          const half = wBase * (0.12 + 0.88 * u) * (0.55 + 0.45 * tier);
          for (let dx = -Math.floor(half); dx <= Math.floor(half); dx++) {
            const edge = Math.abs(dx) >= Math.floor(half) - 0.5, snow = tier > 0.8 || (tier > 0.6 && Math.abs(dx) > half * 0.5) || hash(seed * 7 + dx, r, 52) > 0.93;
            const side = dx / Math.max(1, half);                             // Nordlicht kommt von vorne/oben: Ränder leuchten
            g.set(b[0] + dx, yy, edge ? (dx < 0 ? "/" : "\\") : snow ? "^" : hash(seed + dx, r, 56) > 0.5 ? "%" : "#",
              snow ? lit([200, 212, 238], 0.35) : edge ? lit([20, 70, 55], 0.5) : lit([8, 32 + (side < 0 ? 8 : 0), 26], 0.12), b[2] + 0.5);
          }
        }
        const tr = Math.max(1, Math.round(rows * 0.12));
        for (let r = 1; r <= tr; r++) g.set(b[0], b[1] - tr + r, "|", "rgb(70,45,30)", b[2] + 0.4);
      };
      for (const [fx, fz, h, s] of FIRS) fir(fx, fz, h, s);

      // ---------- Holzhütte mit Schneedach, warmem Fenster und Rauch ----------
      const flick = 0.85 + 0.15 * Math.sin(T * 7) * Math.sin(T * 3.3);
      {
        const [hx, hz] = CABIN, HW = 3.2, HD = 2.6, HH = 2.6, RH = 2.2;
        const pts = [];
        const face = (p0, ex, ey, nu, nv, fn) => {
          for (let a = 0; a <= nu; a++) for (let b2 = 0; b2 <= nv; b2++) {
            const u = a / nu, v = b2 / nv, o = fn(u, v); if (!o) continue;
            pts.push([[p0[0] + ex[0] * u + ey[0] * v, p0[1] + ex[1] * u + ey[1] * v, p0[2] + ex[2] * u + ey[2] * v], o]);
          }
        };
        const logs = (u, v) => { const ring = Math.floor(v * 9); return [(v * 9) % 1 < 0.2 ? "-" : "=", rgb(95 + ring % 2 * 18, 58, 36)]; };
        const win = (u, v, cu) => Math.abs(u - cu) < 0.13 && v > 0.3 && v < 0.75 ? [Math.abs(u - cu) < 0.015 || Math.abs(v - 0.52) < 0.03 ? "+" : "▒", Math.abs(u - cu) < 0.015 || Math.abs(v - 0.52) < 0.03 ? "rgb(90,50,30)" : hsl(40, 95, 52 + 18 * flick)] : null;
        // Vorderwand (zum See, +z), Seitenwände, Rückwand
        face([hx - HW, 0, hz + HD], [2 * HW, 0, 0], [0, HH, 0], 90, 40, (u, v) => win(u, v, 0.28) || win(u, v, 0.72) || (Math.abs(u - 0.5) < 0.08 && v < 0.62 ? ["|", "rgb(60,35,22)"] : logs(u, v)));
        face([hx + HW, 0, hz + HD], [0, 0, -2 * HD], [0, HH, 0], 70, 40, (u, v) => win(u, v, 0.5) || logs(u, v));
        face([hx - HW, 0, hz - HD], [0, 0, 2 * HD], [0, HH, 0], 70, 40, logs);
        face([hx + HW, 0, hz - HD], [-2 * HW, 0, 0], [0, HH, 0], 90, 40, logs);
        // Giebel vorne/hinten und Dach mit dicker Schneedecke
        for (const zz of [hz + HD, hz - HD]) face([hx - HW, HH, zz], [2 * HW, 0, 0], [0, RH, 0], 90, 30, (u, v) => Math.abs(u - 0.5) < 0.5 * (1 - v) ? logs(u, v * 0.4) : null);
        for (const sgn of [-1, 1]) face([hx, HH + RH + 0.15, hz - HD - 0.6], [0, 0, 2 * HD + 1.2], [sgn * (HW + 0.9), -RH - 0.6, 0], 70, 60, (u, v) => [v > 0.94 ? (Math.floor(u * 70) % 3 ? "-" : "!") : hash(Math.floor(u * 70), Math.floor(v * 60), 53) > 0.5 ? "≡" : "=", v > 0.94 ? "rgb(200,225,255)" : lit([225, 232, 248], 0.25)]);
        // Kamin
        face([hx + 1.2, HH + 1.2, hz + 0.3], [0.7, 0, 0], [0, 2.0, 0], 12, 24, () => ["#", "rgb(110,60,50)"]);
        for (const [p, o] of pts) { const q = cam.project(p); if (q) g.set(q[0], q[1], o[0], o[1], q[2] + 0.2); }
        // Lichtschein auf dem Schnee vor den Fenstern
        for (let k = 0; k < 140; k++) {
          const a = hash(k, 1, 54) * Math.PI, r = Math.sqrt(hash(k, 2, 54)) * 6;
          const q = cam.project([hx + Math.cos(a) * r, 0.02, hz + HD + Math.sin(a) * r * 0.8]);
          if (q) g.set(q[0], q[1], "·", `rgba(255,200,120,${(0.5 * flick * (1 - r / 6)).toFixed(2)})`, q[2] + 0.1);
        }
        // Rauch: steigt auf und treibt zur Seite
        for (let k = 0; k < 50; k++) {
          const age = (T * 0.09 + k / 50) % 1;
          const p = [hx + 1.55 + age * 6 + Math.sin(age * 6 + T * 0.6) * 0.8 * age, HH + 3.3 + age * 9, hz + 0.65 + Math.sin(k) * age];
          const q = cam.project(p); if (q) g.set(q[0], q[1], age < 0.3 ? "•" : age < 0.6 ? "°" : "·", `rgba(200,205,225,${(0.55 * (1 - age)).toFixed(2)})`, q[2] + 0.3);
        }
      }

      // ---------- fallende Schneeflocken nah an der Kamera ----------
      for (let k = 0; k < 90; k++) {
        const fall = (hash(k, 3, 55) * 14 - T * (0.8 + hash(k, 4, 55) * 0.6)) % 14;
        const local = [(hash(k, 1, 55) - 0.5) * 20 + Math.sin(T * 0.7 + k) * 0.5, ((fall % 14) + 14) % 14 - 4, -3 - hash(k, 2, 55) * 16];
        const q = cam.project(add(C, toWorld(...local)));
        if (q) g.set(q[0], q[1], hash(k, 5, 55) > 0.7 ? "•" : "·", "rgba(235,240,255,.75)", q[2] + 2);
      }
      // ---------- Sternschnuppe ----------
      const ss = (T % 19) / 1.3;
      if (ss < 1) for (let k = 0; k < 16; k++) {
        const q = ss - k * 0.016;
        g.set(W * 0.82 - q * 60, 5 + q * 12, k ? "·" : "*", `rgba(255,255,255,${(1 - k / 16).toFixed(2)})`, -1.5e5);
      }
    },
  });
})();
