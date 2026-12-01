// Türchen 23: Eine Brieftaube holt am Strand von Costa Rica einen Brief ab, steigt auf, die Welt wird
// kleiner bis zum ganzen Globus, sie fliegt um die halbe Erde nach Tokio, alles zoomt wieder hinein
// bis ins nächtliche Neon-Tokio, wo der Brief ankommt: "miss you clara<3".
(() => {
  const { hash } = ASCII;
  const LOOP = 46;
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const D2R = Math.PI / 180;
  const n2 = (x, y, sd) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi, sd), b = hash(xi + 1, yi, sd), c = hash(xi, yi + 1, sd), d = hash(xi + 1, yi + 1, sd); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, sd) => 0.5 * n2(x, y, sd) + 0.3 * n2(x * 2.1, y * 2.1, sd + 1) + 0.2 * n2(x * 4.3, y * 4.3, sd + 2);
  const CR = [-84, 10], TK = [139.7, 35.7];                          // [Länge, Breite]

  // ---------- grobe Weltkarte: Kontinente als Vielecke (Länge, Breite) -> Raster 1°×1° ----------
  const POLYS = [
    [[-168, 66], [-162, 70], [-140, 70], [-125, 72], [-95, 72], [-80, 73], [-62, 66], [-55, 52], [-67, 45], [-70, 42], [-76, 35], [-81, 31], [-80, 25], [-82, 28], [-84, 30], [-90, 29], [-97, 26], [-97, 22], [-105, 22], [-112, 30], [-117, 32], [-124, 40], [-124, 48], [-133, 56], [-150, 60], [-165, 62]],
    [[-105, 22], [-97, 22], [-96, 19], [-91, 18], [-88, 21], [-87, 16], [-83, 15], [-83, 10], [-79, 9], [-77, 8], [-80, 7], [-85, 10], [-87, 13], [-92, 14], [-97, 16], [-105, 20]],
    [[-77, 8], [-72, 12], [-62, 10], [-52, 5], [-50, 0], [-35, -5], [-39, -15], [-48, -25], [-58, -34], [-65, -41], [-68, -52], [-74, -50], [-73, -40], [-71, -28], [-70, -18], [-76, -14], [-81, -5], [-80, 0]],
    [[-55, 60], [-45, 60], [-20, 70], [-20, 80], [-60, 82], [-70, 77], [-55, 68]],
    [[-85, 22], [-75, 20], [-74, 20], [-80, 23]],
    [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [2, 51], [8, 54], [8, 57], [5, 62], [12, 66], [18, 70], [28, 71], [40, 67], [44, 60], [30, 46], [28, 41], [24, 38], [20, 40], [16, 38], [12, 44], [8, 44], [3, 43], [-2, 37]],
    [[-6, 50], [1, 51], [2, 53], [-2, 56], [-5, 58], [-6, 56], [-4, 53], [-5, 52]],
    [[-17, 15], [-17, 21], [-10, 30], [-6, 36], [10, 37], [11, 33], [20, 31], [32, 31], [35, 28], [43, 12], [51, 12], [48, 5], [40, -3], [40, -15], [35, -24], [32, -29], [20, -35], [18, -30], [12, -17], [13, -5], [9, 4], [0, 5], [-8, 4], [-14, 10]],
    [[44, -25], [47, -25], [50, -15], [49, -12], [44, -17]],
    [[28, 41], [36, 36], [35, 32], [44, 29], [48, 29], [56, 25], [60, 25], [67, 24], [72, 21], [77, 8], [80, 13], [88, 22], [92, 21], [98, 16], [98, 8], [103, 1], [104, 10], [109, 12], [107, 21], [117, 23], [122, 30], [121, 37], [118, 39], [122, 40], [126, 37], [129, 35], [129, 42], [135, 43], [141, 46], [142, 53], [136, 54], [140, 59], [155, 59], [163, 61], [170, 64], [180, 66], [180, 72], [140, 73], [110, 77], [80, 73], [70, 70], [60, 69], [44, 60], [40, 67], [44, 60], [30, 46]],
    [[36, 36], [44, 29], [48, 29], [56, 25], [58, 20], [52, 15], [44, 12], [39, 20], [35, 28]],
    [[130, 31], [131, 34], [133, 35], [136, 36], [137, 37], [140, 40], [141, 41], [142, 39], [141, 36], [140, 35], [139, 34.5], [136, 34], [135, 33.5], [132, 33]],
    [[140, 42], [141, 45], [145, 44], [143, 42]],
    [[95, 5], [98, 4], [106, -6], [104, -6], [96, 1]], [[109, 1], [117, 7], [119, 1], [116, -4], [110, -3]], [[105, -6], [114, -7], [114, -8], [106, -7]],
    [[131, -1], [141, -3], [150, -10], [142, -9], [138, -8]], [[120, 18], [122, 18], [126, 7], [122, 7]],
    [[114, -22], [122, -18], [130, -12], [137, -12], [136, -15], [142, -11], [146, -19], [153, -26], [151, -34], [146, -39], [140, -38], [135, -35], [131, -31], [124, -34], [115, -34], [113, -26]],
    [[172, -34], [178, -38], [174, -41], [168, -46], [167, -45], [172, -41]],
  ];
  const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const LAND = new Uint8Array(360 * 180);
  for (let la = 0; la < 180; la++) for (let lo = 0; lo < 360; lo++) {
    const lon = lo - 180 + 0.5, lat = 90 - la - 0.5;
    LAND[la * 360 + lo] = lat < -68 ? 2 : POLYS.some(P => inPoly(lon, lat, P)) ? 1 : 0;
  }
  const land = (lon, lat) => { const lo = ((Math.floor(lon + 180) % 360) + 360) % 360, la = Math.min(179, Math.max(0, Math.floor(90 - lat))); return LAND[la * 360 + lo]; };

  // ---------- Flugbahn um die Welt (ostwärts über Atlantik, Europa, Asien) ----------
  const route = u => [lerp(CR[0], TK[0] + 0, u), lerp(CR[1], TK[1], u) + Math.sin(u * Math.PI) * 22];

  registerDay(23, {
    cols: 160, rows: 90, vary: true,
    caption: "Türchen 23",
    frame(g, T) {
      const { clamp, ease } = ASCII, { hsl } = ASCII.S3;
      const W = g.cols, R = g.rows, t = T % LOOP;
      const P2 = ASCII.P2(g, { light: [0.4, -0.6, 0.7] });
      const fadeAll = smooth(0, 1, t) * (1 - smooth(LOOP - 1.5, LOOP, t));

      // ---------- Brieftaube (Seitenansicht, schaut nach dir) ----------
      const pigeon = (x, y, s, dir, flap, letter, z = 100) => {
        const U = x * 0.6, M = (h, sa, l) => ({ h, s: sa, l: l * fadeAll });
        const P = (dx, dy) => [U + dir * dx * s, y + dy * s];
        const cap = (a, b, r0, r1, m, dz = 0) => { const p = P(...a), q = P(...b); P2.cap(p[0], p[1], q[0], q[1], r0 * s, r1 * s, m, z + dz); };
        const ell = (a, rx, ry, m, dz = 0) => { const p = P(...a); P2.ell(p[0], p[1], rx * s, ry * s, m, z + dz); };
        const wingA = Math.sin(flap) * 1.1;
        cap([-1, 0.4], [-3.8, -0.2], 1.2, 0.5, M(215, 10, 55), -1);                       // Schwanz
        ell([0, 0], 2.6, 1.6, M(210, 12, 70));                                            // Körper
        ell([1.8, -1.2], 1.1, 1.0, M(170, 35, 45), 0.5);                                  // schillernder Hals
        ell([2.6, -2.1], 1.0, 0.9, M(215, 12, 62), 1);                                    // Kopf
        g.set(Math.round(P(3.1, -2.3)[0] / 0.6), Math.round(P(3.1, -2.3)[1]), "•", "#ff9a3c", z + 2);
        cap([3.4, -1.9], [4.3, -1.7], 0.3, 0.2, M(30, 30, 75), 1.5);                      // Schnabel
        // Flügel schlagen
        cap([0.2, -0.4], [-1.5 + Math.cos(wingA) * 0.5, -0.4 - Math.sin(wingA) * 4.5], 1.3, 0.7, M(210, 12, 80), 2);
        cap([-0.4, -0.4], [-2.4, -0.4 - Math.sin(wingA) * 3.2], 1.0, 0.5, M(215, 10, 60), -2);
        if (letter) {                                                                     // Brief im Schnabel
          const [lx, ly] = P(4.6, -0.6), q = Math.round(lx / 0.6), r = Math.round(ly);
          g.text(q - 2, r - 1, "+---+", "#fff8ec", z + 3); g.text(q - 2, r, "|\\♥/|", "#fff8ec", z + 3); g.text(q - 2, r + 1, "+---+", "#fff8ec", z + 3);
          g.set(q, r, "♥", "#ff4060", z + 4);
        }
      };

      // ---------- Wolken, die Übergänge verdecken (weiches Rauschen) ----------
      const clouds = (k, night) => {
        if (k <= 0) return;
        const th = 1.02 - k * 1.12;
        for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
          const v = fbm(x * 0.045 + T * 0.12, y * 0.085 - T * 0.03, 60);
          if (v < th) continue;
          const d = clamp((v - th) / 0.22);
          g.set(x, y, d > 0.75 ? "@" : d > 0.45 ? "%" : d > 0.2 ? "*" : ":", night ? hsl(238, 30, 16 + d * 26) : hsl(212, 22, 66 + d * 28), 500 + d);
        }
      };

      // ---------- Globus ----------
      const globe = (r, lon0, lat0, cx, cy) => {
        const cl = Math.cos(lat0 * D2R), sl = Math.sin(lat0 * D2R);
        const SUN = [Math.cos(0) * Math.cos(-45 * D2R), 0.15, Math.sin(-45 * D2R)];        // Sonne über dem Atlantik
        const sunLon = -40;
        const x0 = Math.max(0, Math.floor(cx - r / 0.6 - 2)), x1 = Math.min(W - 1, Math.ceil(cx + r / 0.6 + 2));
        const y0 = Math.max(0, Math.floor(cy - r - 1)), y1 = Math.min(R - 1, Math.ceil(cy + r + 1));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const nx = (x - cx) * 0.6 / r, ny = (cy - y) / r, d = nx * nx + ny * ny;
          if (d > 1) { if (d < 1.06 && r < 200) g.set(x, y, "·", "rgba(120,180,255,.5)", -10); continue; }
          const nz = Math.sqrt(1 - d);
          const yy = ny * cl + nz * sl, zz = -ny * sl + nz * cl;
          const lon = lon0 + Math.atan2(nx, zz) / D2R, lat = Math.asin(Math.max(-1, Math.min(1, yy))) / D2R;
          const wv = r > 250 ? (fbm(lon * 0.9, lat * 0.9, 95) - 0.5) * 3 : 0, L = land(lon + wv, lat + wv * 0.7);
          // Tag/Nacht: Abstand zur Sonnenlänge
          const day = clamp(0.5 + 1.6 * Math.cos((lon - sunLon) * D2R) * Math.cos(lat * D2R) + 0.2 * Math.sin(lat * D2R));
          const rim = Math.pow(1 - nz, 3);
          const n = r > 250 ? hash(x, y, 7) : hash(Math.floor(lon * 4), Math.floor(lat * 4), 7);
          let ch, col;
          if (L === 2 || (L === 1 && Math.abs(lat) > 62)) { ch = n > 0.5 ? "%" : "#"; col = hsl(210, 15, 30 + 60 * day); }
          else if (L === 1) {
            const desert = Math.abs(lat) > 15 && Math.abs(lat) < 32 && ((lon > -15 && lon < 60) || (lon > 115 && lon < 145 && lat < 0));
            const tk = Math.hypot(lon - TK[0], (lat - TK[1]) * 1.3), glow = Math.max(0, 1 - tk / 5);
            if (day < 0.3 && (n > 0.84 - glow * 0.6)) { ch = n > 0.95 || glow > 0.5 ? "•" : "·"; col = hsl(40 + glow * 280 * (n > 0.7 ? 1 : 0.1), 100, 62 + glow * 20); }   // Lichter der Städte in der Nacht
            else { ch = n > 0.6 ? "#" : n > 0.3 ? "%" : "="; col = desert ? hsl(35, 50, 18 + 45 * day) : hsl(110 - Math.abs(lat), 45, 17 + 30 * day + glow * 8); }
          } else { ch = n > 0.92 ? "~" : n > 0.5 ? "-" : "."; col = hsl(214, 65, 15 + 36 * day + rim * 25); }
          g.set(x, y, ch, col, 0);
        }
      };
      const project = (r, lon0, lat0, cx, cy, lon, lat) => {
        const cl = Math.cos(lat0 * D2R), sl = Math.sin(lat0 * D2R);
        const dl = (lon - lon0) * D2R, X = Math.cos(lat * D2R) * Math.sin(dl), Y0 = Math.sin(lat * D2R), Z0 = Math.cos(lat * D2R) * Math.cos(dl);
        const Y = Y0 * cl - Z0 * sl, Z = Y0 * sl + Z0 * cl;
        return [cx + X * r / 0.6, cy - Y * r, Z];
      };
      const pin = (r, lon0, lat0, cx, cy, pos, label, col) => {
        const [x, y, z] = project(r, lon0, lat0, cx, cy, pos[0], pos[1]);
        if (z < 0.1) return;
        g.set(x, y, "@", col, 20); g.set(x, y - 1, "|", col, 20);
        g.text(Math.round(x) - Math.floor(label.length / 2), Math.round(y) - 3, label, col, 21);
      };
      const title = (text, col, k) => {
        if (k <= 0) return;
        const x0 = Math.round(W / 2 - text.length / 2);
        g.text(x0 - 2, 3, "-".repeat(text.length + 4), col, 600); g.text(x0 - 2, 5, "-".repeat(text.length + 4), col, 600);
        [...text].forEach((c, i) => c !== " " && g.set(x0 + i, 4, c, col, 601));
      };

      // =================== A: Strand in Costa Rica (0 – 11 s) ===================
      if (t < 11) {
        const lift = ease(clamp((t - 6.3) / 3.8)) * 80;                 // Kamera folgt der Taube nach oben
        const Y = y => y + lift;
        const HOR = 30;
        const shoreX = yy => 58 + (yy - HOR) * 0.8 + Math.sin(yy * 0.35 + T * 0.9) * 1.2 + Math.sin(T * 0.7) * 2;
        const jBot = x => HOR + (x - 56) * 0.2;
        const jTop = x => HOR - 3 - (x - 56) * 0.16 - 3 * Math.sin(x * 0.13) - 4 * n2(x * 0.12, 1, 80);
        // Himmel: heller Verlauf, darüber tieferes Blau, weiche Wolken
        for (let y = 0; y < R; y++) {
          const yy = y - lift; if (yy > HOR) continue;
          const h = clamp((HOR - yy) / (HOR + 80));
          for (let x = 0; x < W; x++) {
            const n = hash(x, Math.floor(yy), 4);
            const v = fbm(x * 0.03 + T * 0.04, yy * 0.11, 70) - h * 0.25;
            const cl = v > 0.6 && yy < HOR - 2;
            if (cl) { const d = clamp((v - 0.6) / 0.15); g.set(x, y, d > 0.6 ? "@" : d > 0.3 ? "%" : "#", hsl(214, 16, 80 + d * 16), -99); }
            else g.set(x, y, n > 0.55 ? "=" : n > 0.2 ? "+" : "-", hsl(204 + h * 16, 64, 78 - h * 34), -100);
          }
        }
        // Meer: tiefblau am Horizont, türkis zum Ufer, Wellen parallel zum Strand
        for (let y = Math.max(0, Math.ceil(Y(HOR))); y < R; y++) for (let x = 0; x < W; x++) {
          const yy = y - lift, sx = shoreX(yy);
          if (x > sx) continue;
          const d = (yy - HOR) / (R - HOR), ds = sx - x;
          const near = clamp(Math.max(d * 1.3, 1 - ds / 45));
          const wave = Math.sin(ds * 0.33 - T * 2.2 + n2(x * 0.1, yy * 0.2, 81) * 3);
          const foam = ds < 2.2 + Math.sin(T * 1.6 + yy * 0.3) || (wave > 0.86 && ds < 40 && d > 0.05) || (yy - HOR < 1 && hash(x, 0, 9) > 0.8);
          if (foam) g.set(x, y, hash(x, y, 5) > 0.5 ? "~" : "@", hsl(190, 40, 92), -79);
          else g.set(x, y, wave > 0.4 ? "%" : hash(x, y, 6) > 0.5 ? "=" : "+", hsl(lerp(208, 172, near), 72, 34 + near * 26 + wave * 5), -80);
        }
        // Sand
        for (let y = Math.max(0, Math.ceil(Y(HOR))); y < R; y++) for (let x = 0; x < W; x++) {
          const yy = y - lift, sx = shoreX(yy);
          if (x <= sx || yy < jBot(x)) continue;
          const n = hash(x, y, 7), wet = x - sx < 4;
          g.set(x, y, n > 0.75 ? "%" : n > 0.35 ? "#" : "=", wet ? hsl(32, 38, 50) : hsl(38, 55, 64 + n * 12), -70);
        }
        // Felsen im Wasser
        for (let i = 0; i < 40; i++) { const x = 44 + hash(i, 1, 82) * 22, yy = HOR + 1 + hash(i, 2, 82) * 4; g.set(x, Y(yy), hash(i, 3, 82) > 0.5 ? "@" : "%", hsl(30, 20, 28 + hash(i, 4, 82) * 15), -75); }
        // Dschungel
        for (let x = 52; x < W; x++) for (let yy = Math.floor(jTop(x)); yy < jBot(x); yy++) {
          const n = hash(x, yy, 8), v = n2(x * 0.25, yy * 0.4, 83);
          g.set(x, Y(yy), v > 0.6 ? "&" : v > 0.35 ? "%" : "#", hsl(95 + v * 45, 55, 14 + v * 26 + (yy - jTop(x) < 1.5 ? 12 : 0)), -60);
        }
        const palm = (bx, by, h, lean, z) => {
          for (let k = 0; k <= h; k++) { const u = k / h, x = bx + lean * u * u * h * 0.6; g.set(x, Y(by - k), k % 2 ? ")" : "(", hsl(32, 30, 42 + (k % 3) * 6), z); }
          const tx = bx + lean * h * 0.6, ty = by - h;
          for (let f = 0; f < 9; f++) {
            const a = -Math.PI * 1.05 + f / 8 * Math.PI * 1.1 + Math.sin(T * 1.3 + f + bx) * 0.07, len = 9 + (f % 3) * 2;
            for (let k = 1; k <= len; k++) {
              const u = k / len, x = tx + Math.cos(a) * k / 0.6 * 0.7, y = ty + Math.sin(a) * k * 0.5 + u * u * 4;
              g.set(x, Y(y), Math.abs(Math.cos(a)) < 0.35 ? "|" : (Math.cos(a) > 0) === (Math.sin(a) + u * 0.8 > 0) ? "\\" : "/", hsl(105 + f * 3, 62, 26 + (1 - u) * 22), z + 0.1);
            }
          }
          g.set(tx, Y(ty + 1), "@", hsl(30, 50, 30), z + 0.2); g.set(tx + 1, Y(ty + 1), "@", hsl(30, 50, 26), z + 0.2);
        };
        [[62, 0.4], [70, -0.6], [79, 0.3], [90, -0.5], [101, 0.2], [113, -0.4], [127, 0.5], [141, -0.3], [154, 0.2]].forEach(([bx, ln], i) =>
          palm(bx, jBot(bx) - 2, Math.round(jBot(bx) - jTop(bx) + 9 + hash(i, 1, 84) * 8), ln, -50 + i * 0.01));
        // Wegweiser "COSTA RICA" im Sand
        const sgx = 140, sgy = 66;
        for (let k = 0; k < 14; k++) g.set(sgx + 7, Y(sgy + k), "|", hsl(28, 40, 34), -41);
        g.text(sgx, Y(sgy - 1), "+------------+", hsl(28, 45, 42), -40); g.text(sgx, Y(sgy), "|            |", hsl(28, 45, 42), -40); g.text(sgx, Y(sgy + 1), "+------------+", hsl(28, 45, 42), -40);
        g.text(sgx + 2, Y(sgy), "COSTA RICA", hsl(48, 95, 68), -39);
        // Er: steht im Sand und hält den Brief hoch (linke Hand, zum Meer hin)
        const fx = 120 * 0.6, fy = 86 + lift, M = (h, s, l) => ({ h, s, l: l * fadeAll });
        const handUp = smooth(1.2, 2.4, t), gave = t > 5.2;
        P2.ell(fx - 1.6, fy, 1.8, 0.8, M(25, 30, 45), 10); P2.ell(fx + 1.6, fy, 1.8, 0.8, M(25, 30, 45), 10);
        P2.cap(fx - 1, fy - 13, fx - 1.4, fy - 1, 1.6, 1.3, M(24, 45, 62), 11); P2.cap(fx + 1, fy - 13, fx + 1.4, fy - 1, 1.6, 1.3, M(24, 45, 62), 11);
        P2.cap(fx, fy - 14, fx, fy - 20, 3.2, 3.2, M(205, 60, 45), 12);                                       // Shorts
        P2.cap(fx, fy - 19, fx - 0.2, fy - 31, 3.6, 4.2, M(0, 0, 94), 13);                                    // weißes T-Shirt
        P2.cap(fx - 0.2, fy - 33, fx - 0.3, fy - 35, 1.2, 1.2, M(24, 45, 62), 13);
        P2.ell(fx - 0.4, fy - 37.5, 2.6, 3.3, M(24, 45, 64), 14);
        P2.ell(fx - 0.1, fy - 39.8, 2.9, 1.9, M(22, 35, 22), 15);                                           // Haare
        g.set(Math.round((fx - 1.4) / 0.6), Math.round(fy - 37.8), "•", "#201510", 16); g.set(Math.round((fx + 0.4) / 0.6), Math.round(fy - 37.8), "•", "#201510", 16);
        g.set(Math.round((fx - 0.5) / 0.6), Math.round(fy - 35.8), "‿", "#7a3a2a", 16);
        P2.cap(fx + 3, fy - 30, fx + 4.3, fy - 18, 1.3, 1.1, M(24, 45, 62), 12);                             // rechter Arm hängt
        const hx = fx - 3 - handUp * 4, hy = fy - 18 - handUp * 22;
        const [ex, ey] = P2.elbow(fx - 3.2, fy - 30, hx, hy, 7, 7, -1);
        P2.cap(fx - 3.2, fy - 30, ex, ey, 1.3, 1.2, M(24, 45, 62), 17); P2.cap(ex, ey, hx, hy, 1.2, 1.1, M(24, 45, 62), 17);
        if (!gave) {
          const q = Math.round(hx / 0.6), r = Math.round(hy) - 2;
          g.text(q - 3, r - 1, "+-----+", "#fff8ec", 18); g.text(q - 3, r, "|\\ ♥ /|", "#fff8ec", 18); g.text(q - 3, r + 1, "+-----+", "#fff8ec", 18);
          g.set(q, r, "♥", "#ff4060", 19);
        }
        // Taube kommt übers Meer von links, schnappt den Brief, fliegt nach oben (Kamera folgt)
        const gx = hx / 0.6 - 9, gy = hy - 2;
        let px, py;
        if (t < 2.6) { px = -12; py = 14; }
        else if (t < 4.9) { const k = ease((t - 2.6) / 2.3); px = lerp(-12, gx, k); py = lerp(14, gy, k) - Math.sin(k * Math.PI) * 8; }
        else if (t < 5.7) { px = gx; py = gy; }
        else { const k = ease(clamp((t - 5.7) / 4)); px = lerp(gx, W / 2 - 4, k); py = lerp(gy, 34, k); }
        if (t > 2.5) pigeon(px, py, 1.3, 1, T * (t > 4.7 && t < 5.7 ? 5 : 14), gave);
        title("C O S T A   R I C A", hsl(45, 95, 65), smooth(0.5, 1.5, t) * (1 - smooth(6.5, 7.5, t)));
        clouds(smooth(8.4, 10, t), false);
      }

      // =================== B, C, D: Globus (10 – 31 s) ===================
      if (t >= 10 && t < 31) {
        for (let i = 0; i < 160; i++) { const tw = 0.5 + 0.5 * Math.sin(T * 2 + i); g.set(hash(i, 1, 23) * W, hash(i, 2, 23) * R, tw > 0.85 ? "*" : "·", `rgba(220,230,255,${0.3 + tw * 0.5})`, -200); }
        const RMIN = 30, zoomOut = smooth(10.3, 14.5, t), zoomIn = smooth(25.5, 30, t);
        const fly = smooth(14, 25.5, t);
        const pos = route(fly);
        // Radius: erst riesig (ganz nah an Costa Rica), dann ganzer Globus, am Ende wieder riesig über Tokio
        const r = RMIN * Math.exp(4 * (1 - zoomOut)) * Math.exp(4 * zoomIn);
        const lon0 = pos[0], lat0 = lerp(pos[1] * 0.8, pos[1], zoomIn);
        const cx = W / 2, cy = R / 2 + 4;
        globe(r, lon0, lat0, cx, cy);
        // Spur der Taube
        for (let k = 0; k <= 120; k++) {
          const u = k / 120 * fly, p = route(u), [x, y, z] = project(r, lon0, lat0, cx, cy, p[0], p[1]);
          if (z > 0.05 && k % 2 === 0) g.set(x, y, "·", "rgba(255,240,200,.9)", 30);
        }
        if (r < 300) { pin(r, lon0, lat0, cx, cy, CR, "Costa Rica", hsl(45, 95, 65)); pin(r, lon0, lat0, cx, cy, TK, "Tokyo", hsl(320, 95, 70)); }
        const [px, py] = project(r, lon0, lat0, cx, cy, pos[0], pos[1]);
        pigeon(px, py - 4 - 2 * Math.sin(T * 2), r < 200 ? 0.6 : 1, 1, T * 12, true, 200);
        title(fly < 0.5 ? "C O S T A   R I C A   →   T O K Y O" : "→   T O K Y O ,   J A P A N", hsl(200, 80, 80), smooth(14.5, 15.5, t) * (1 - smooth(25, 26, t)));
        clouds((1 - smooth(10.4, 11.6, t)) + smooth(28.4, 30, t), t > 20);
      }

      // =================== E: Tokio bei Nacht (30 – 46 s) ===================
      if (t >= 30) {
        const drop = (1 - ease(clamp((t - 30) / 3.2))) * 50;              // Kamera sinkt in die Straße hinein
        const Y = y => y - drop;
        const VX = W / 2, VY = 48;
        const NEON = [195, 320, 340, 285, 48, 12, 170, 205, 300, 140];
        const SIGN_TXT = ["カラオケ", "ラーメン", "東京", "居酒屋", "BAR", "寿司", "ゲーム", "TOKYO", "新宿", "190", "HOTEL", "らーめん", "まんが", "焼肉", "NEON", "歌舞伎町", "1F", "CAFE", "麻雀", "DINING"];
        // Hintergrund: Häuserwände, ferner Lichterdunst in der Mitte, schmaler Nachthimmel
        for (let y = -60; y < R; y++) {
          const sy = Y(y); if (sy < 0 || sy >= R) continue;
          for (let x = 0; x < W; x++) {
            const dx = x - VX, n = hash(x, y, 9);
            if (y < VY - 18 && Math.abs(dx) < 4 + (VY - 18 - y) * 0.32) { if (n > 0.97) g.set(x, sy, ".", "rgba(200,200,255,.5)", -300); else g.set(x, sy, ":", hsl(240, 55, 7), -300); continue; }
            const haze = Math.exp(-(dx * dx) / 260 - ((y - VY + 6) ** 2) / 220);
            const win = (Math.floor(x / 2) + Math.floor(y / 2)) % 3 === 0 && n > 0.6;
            g.set(x, sy, haze > 0.25 ? (n > 0.5 ? "|" : "!") : win ? "▪" : n > 0.5 ? ":" : ".",
              haze > 0.25 ? hsl(NEON[Math.floor(n * 10)], 90, 30 + haze * 40) : win ? hsl(NEON[(x + y) % 10], 60, 22) : hsl(236, 55, 11 + haze * 30 + Math.min(1, Math.abs(dx) / 80) * 5), -290);
          }
        }
        // Neonschilder an beiden Häuserreihen, von hinten nach vorne
        const reflHue = new Float32Array(W).fill(-1);
        const signs = [];
        for (const side of [-1, 1]) for (let i = 0; i < 30; i++) {
          const d = hash(i, side + 5, 90), off = 5 + Math.pow(1 - d, 1.25) * 76, sc = 0.22 + (1 - d) * 1.05;
          const vertical = hash(i, side + 6, 90) > 0.4, id = Math.floor(hash(i, side + 7, 90) * SIGN_TXT.length);
          const w = vertical ? Math.max(2, Math.round(2 + sc * 4)) : Math.round(5 + sc * 14), h = vertical ? Math.round(5 + sc * 18) : Math.max(2, Math.round(2 + sc * 4));
          const cy = VY - 6 - sc * 8 - hash(i, side + 8, 90) * sc * 40;
          signs.push({ d, x: Math.round(VX + side * off - w / 2), y: Math.round(cy - h / 2), w, h, vertical, txt: SIGN_TXT[id], hue: NEON[(id + i) % NEON.length], id });
        }
        signs.sort((a, b) => b.d - a.d);
        signs.forEach((sg, k) => {
          const blink = hash(sg.id, Math.floor(T * 5 + k), 91) > 0.03 ? 1 : 0.35, pulse = 0.85 + 0.15 * Math.sin(T * 2 + k);
          const l = (58 - sg.d * 14) * blink * pulse, z = -280 + (1 - sg.d) * 60 + k * 0.01;
          for (let yy = 0; yy < sg.h; yy++) for (let xx = 0; xx < sg.w; xx++) {
            const edge = xx === 0 || xx === sg.w - 1 || yy === 0 || yy === sg.h - 1, sy = Y(sg.y + yy);
            if (sg.w <= 2 || sg.h <= 2) { g.set(sg.x + xx, sy, "▓", hsl(sg.hue, 95, l * 0.9), z); continue; }
            g.set(sg.x + xx, sy, edge ? (yy === 0 || yy === sg.h - 1 ? "─" : "│") : "▒", edge ? hsl(sg.hue, 100, l + 8) : hsl(sg.hue, 85, l * 0.42), z);
          }
          for (let xx = 0; xx < sg.w; xx++) { const x = sg.x + xx; if (x >= 0 && x < W && sg.d < 0.75) reflHue[x] = sg.hue; }
          const chars = [...sg.txt], tc = hsl(sg.hue, 100, Math.min(94, l + 32));
          if (sg.vertical && sg.w >= 3) { const cx = sg.x + Math.floor((sg.w - 1) / 2); chars.forEach((c, k2) => { const yy = 1 + k2 * 2; if (yy < sg.h - 1) { g.set(cx, Y(sg.y + yy), c, tc, z + 0.5); if (sg.w > 3) g.set(cx + 1, Y(sg.y + yy), " ", tc, z + 0.5); } }); }
          else if (!sg.vertical && sg.h >= 3) { const cw = c => c.charCodeAt(0) > 255 ? 2 : 1, tw = chars.reduce((s, c) => s + cw(c), 0); let x = sg.x + Math.round((sg.w - tw) / 2); const yy = Y(sg.y + Math.floor(sg.h / 2)); if (tw <= sg.w - 2) chars.forEach(c => { g.set(x, yy, c, tc, z + 0.5); if (cw(c) > 1) g.set(x + 1, yy, " ", tc, z + 0.5); x += cw(c); }); }
        });
        // rote Papierlaternen rechts und grüne Straßenlaternen
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = 140 + c * 4 + (r % 2) * 2, y = 30 + r * 4; g.set(x, Y(y), "●", hsl(18 + c * 6, 100, 50 + 8 * Math.sin(T * 3 + r + c)), -200); g.set(x, Y(y + 1), "ı", hsl(30, 80, 40), -200); }
        for (const [lx, ly] of [[14, 14], [146, 12], [40, 30], [120, 30]]) { g.text(lx - 1, Y(ly), "[◘]", hsl(165, 80, 70), -195); g.set(lx, Y(ly + 1), "│", hsl(165, 30, 30), -195); }
        // nasse Straße mit Spiegelungen
        for (let y = VY; y < R + 60; y++) {
          const sy = Y(y); if (sy < 0 || sy >= R) continue;
          const d = (y - VY) / (R - VY), half = 5 + d * 85;
          for (let x = Math.max(0, Math.floor(VX - half)); x <= Math.min(W - 1, VX + half); x++) {
            const n = hash(x, y, 30), rh = reflHue[x];
            const refl = rh >= 0 && n > 0.35 && Math.sin(y * 0.9 + x + T * 3) > -0.3;
            g.set(x, sy, refl ? (n > 0.7 ? "|" : "¦") : n > 0.6 ? "." : ",", refl ? hsl(rh, 85, 22 + d * 22) : hsl(238, 35, 13 + d * 6), -240);
          }
        }
        // Menschenmenge
        for (let i = 0; i < 70; i++) {
          const dd = hash(i, 1, 40), yb = VY + 3 + Math.pow(1 - dd, 1.6) * 40, sc = 0.18 + (1 - dd) * 0.75;
          const speed = (hash(i, 2, 40) - 0.5) * 4 * sc, half = 5 + (yb - VY) / (R - VY) * 85;
          let x = VX - half + ((hash(i, 3, 40) * 2 * half + T * speed) % (2 * half) + 2 * half) % (2 * half);
          if (Math.abs(x - VX) < 12 && sc > 0.55) x += x < VX ? -12 : 12;
          const U = x * 0.6, hue = NEON[i % 10], m = { h: hue, s: 18, l: (16 + (1 - dd) * 12) * fadeAll }, z = -160 + (1 - dd) * 20;
          const bob = Math.abs(Math.sin(T * 4 + i)) * 0.4 * sc;
          P2.cap(U, Y(yb - 11 * sc - bob), U, Y(yb - 1), 2.4 * sc, 1.6 * sc, m, z);
          P2.ell(U, Y(yb - 14 * sc - bob), 1.6 * sc, 1.8 * sc, { h: 25, s: 25, l: (18 + (1 - dd) * 18) * fadeAll }, z + 0.1);
        }
        // Sie: blond, beiger Mantel, hebt den Arm für die Taube
        const fx = VX * 0.6 + 2, fy = 88 + drop * 0.6, M = (h, s, l) => ({ h, s, l: l * fadeAll });
        const arm = smooth(33.6, 35, t) * (1 - 0.55 * smooth(38.4, 40, t));
        P2.ell(fx - 1.8, fy, 1.8, 0.8, M(0, 0, 92), 30); P2.ell(fx + 1.5, fy, 1.8, 0.8, M(0, 0, 92), 30);
        P2.cap(fx - 1, fy - 13, fx - 1.4, fy - 1, 1.5, 1.8, M(214, 40, 55), 31); P2.cap(fx + 1, fy - 13, fx + 1.4, fy - 1, 1.5, 1.8, M(214, 40, 55), 31);
        P2.cap(fx, fy - 12, fx, fy - 29, 4, 3.2, M(35, 38, 66), 32);                                         // Mantel
        P2.cap(fx + 0.8, fy - 36, fx + 2.4, fy - 19, 3, 1.8, M(46, 80, 64), 31.5);                         // Haare hinten
        P2.cap(fx, fy - 31, fx, fy - 33, 1.1, 1.1, M(22, 50, 72), 33);
        P2.ell(fx - 0.3, fy - 36, 2.4, 3.1, M(22, 50, 74), 34);
        P2.ell(fx + 0.2, fy - 37.6, 2.9, 2.6, M(46, 80, 66), 34.5);
        P2.cap(fx - 2.2, fy - 37, fx - 2.4, fy - 26, 1, 0.9, M(46, 80, 66), 35); P2.cap(fx + 2.3, fy - 37, fx + 2.6, fy - 23, 1.1, 0.9, M(46, 80, 66), 35);
        g.set(Math.round((fx - 1.1) / 0.6), Math.round(fy - 36), "•", "#203050", 36); g.set(Math.round((fx + 0.4) / 0.6), Math.round(fy - 36), "•", "#203050", 36);
        g.set(Math.round((fx - 0.4) / 0.6), Math.round(fy - 34), t > 36.5 ? "‿" : "-", "#b04050", 36);
        P2.cap(fx + 3, fy - 28, fx + 4, fy - 17, 1.3, 1.1, M(35, 38, 60), 33);                              // rechter Arm hängt
        const hx = fx - 3 - arm * 5, hy = fy - 17 - arm * 22;
        const [ex, ey] = P2.elbow(fx - 3, fy - 28, hx, hy, 7, 7, -1);
        P2.cap(fx - 3, fy - 28, ex, ey, 1.3, 1.2, M(35, 38, 60), 37); P2.cap(ex, ey, hx, hy, 1.1, 1, M(22, 50, 72), 37);
        if (t > 37.4) { const q = Math.round(hx / 0.6), r = Math.round(hy) - 1; g.text(q - 2, r - 1, "+---+", "#fff8ec", 38); g.text(q - 2, r, "|\\♥/|", "#fff8ec", 38); g.text(q - 2, r + 1, "+---+", "#fff8ec", 38); g.set(q, r, "♥", "#ff4060", 39); }
        // Taube schwebt von oben links herab und landet auf ihrer Hand
        const k = ease(clamp((t - 33) / 3.2)), gx = hx / 0.6 - 8, gy = hy - 3.5;
        const px = lerp(VX - 70, gx, k), py = lerp(-8, gy, k) - Math.sin(k * Math.PI) * 4;
        const landed = t > 36.2;
        if (t > 32.6 && t < 39) pigeon(px, py + (landed ? Math.sin(T * 3) * 0.3 : 0), 1.25, 1, T * (landed ? 2.5 : 13), t < 37.4, 40);
        if (t >= 39) { const q = ease(clamp((t - 39) / 3)); pigeon(lerp(gx, -24, q), lerp(gy, -6, q), 1.25, -1, T * 14, false, 40); }
        title("T O K Y O   東 京", hsl(320, 95, 72), smooth(31, 32, t) * (1 - smooth(37, 38, t)));
        clouds(1 - smooth(30, 31.6, t), true);
        // Der Brief öffnet sich: "miss you clara<3"
        const open = smooth(37.6, 39, t) * (1 - smooth(LOOP - 1.5, LOOP, t));
        if (open > 0) {
          if (!g.__msg) { g.__msg = [ASCII.banner("miss you", 11, "bold 64px Helvetica, Arial, sans-serif"), ASCII.banner("clara<3", 11, "bold 64px Helvetica, Arial, sans-serif")]; }
          const [l1, l2] = g.__msg, cw = Math.max(l1.cols, l2.cols) + 10, ch = 28;
          const x0 = Math.round(W / 2 - cw / 2), y0 = Math.round(3 + (1 - ease(open)) * 30);
          for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
            const edge = y === 0 || y === ch - 1 || x === 0 || x === cw - 1;
            g.set(x0 + x, y0 + y, edge ? (y === 0 || y === ch - 1 ? "-" : "|") : hash(x, y, 50) > 0.92 ? "." : " ", edge ? hsl(350, 60, 70) : hsl(40, 40, 85), 700);
            if (!edge) g.set(x0 + x, y0 + y, " ", "#fff", 700);
          }
          for (let y = 1; y < ch - 1; y++) for (let x = 1; x < cw - 1; x++) if (hash(x, y, 51) > 0.75) g.set(x0 + x, y0 + y, "·", "rgba(255,240,230,.25)", 700);
          for (const [lbl, oy] of [[l1, 2], [l2, 15]]) {
            const ox = x0 + Math.round((cw - lbl.cols) / 2);
            for (const [q, r, v] of lbl.cells) g.set(ox + q, y0 + oy + r, v > 0.6 ? "█" : v > 0.35 ? "▓" : "▒", `hsla(${345 + Math.sin(T * 2 + q * 0.1) * 10},90%,${62 + v * 18}%,${open})`, 701);
          }
          for (let i = 0; i < 14; i++) {
            const age = ((T * 0.3 + i / 14) % 1), x = x0 + hash(i, 1, 52) * cw, y = y0 - 2 - age * 18;
            g.set(x + Math.sin(age * 6 + i) * 2, y, "♥", `hsla(${340 + i * 3},90%,70%,${open * Math.sin(age * Math.PI)})`, 702);
          }
        }
      }
    },
  });
})();
