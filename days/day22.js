// Türchen 22: Zugfahrt der Erinnerungen. Ein Zug fährt über eine 3D-Reliefkarte von Bologna nach Rimini und
// zurück, nach Molveno und zurück, nach Modena und zurück, dann geht es mit dem Flugzeug nach Trapani und wieder
// heim, und alles beginnt von vorn. An jedem Ziel öffnet sich eine 3D-Szene: Pizza und Schuhe am Strand von Rimini,
// die Gruppe vor den Brenta-Dolomiten, Aperitivo in Modena, das Fernrohr in Erice in Sturm und Nebel.
// Figuren nur stilisiert (Haare, Kleidung, Haltung).
(() => {
  const { hash } = ASCII;
  const { hsl, nrm, camera, light, ellipsoid, tube, box, poly } = ASCII.S3;
  const clamp = ASCII.clamp, ease = ASCII.ease;
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const n2 = (x, y, sd) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi, sd), b = hash(xi + 1, yi, sd), c = hash(xi, yi + 1, sd), d = hash(xi + 1, yi + 1, sd); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, sd) => 0.5 * n2(x, y, sd) + 0.3 * n2(x * 2.1, y * 2.1, sd + 1) + 0.2 * n2(x * 4.3, y * 4.3, sd + 2);
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const ik = (A, B, l1, l2, hint) => {
    let d = sub(B, A); const dl = Math.min(len(d), l1 + l2 - 1e-3); d = mul(d, 1 / (len(d) || 1));
    const a = (l1 * l1 - l2 * l2 + dl * dl) / (2 * dl), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    let p = sub(hint, mul(d, dot(hint, d))); p = mul(p, 1 / (len(p) || 1));
    return add(add(A, mul(d, a)), mul(p, h));
  };
  const segD = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, k = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1e-9)); return Math.hypot(px - ax - dx * k, pz - az - dz * k); };
  const plD = (px, pz, P) => { let m = 1e9; for (let i = 1; i < P.length; i++) m = Math.min(m, segD(px, pz, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1])); return m; };
  const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };

  // =====================================================================================================
  // Karte: Norditalien bis Sizilien als Höhenfeld. Welt: x nach Osten, z nach Süden, 1 Einheit = 1 Breitengrad
  // =====================================================================================================
  const wx = lon => (lon - 11.5) * 0.74, wz = lat => -(lat - 43.5);
  const W2 = ([lon, lat]) => [wx(lon), wz(lat)];
  const ST = { BO: [11.343, 44.506], RN: [12.57, 44.06], MO: [10.926, 44.647], MV: [10.965, 46.139], TP: [12.51, 38.02], TPA: [12.49, 37.92] };
  const LANDP = [
    [[5, 48.5], [5, 43.2], [6.4, 43.1], [7.0, 43.55], [7.5, 43.78], [8.2, 43.9], [8.75, 44.42], [9.5, 44.15], [10.0, 44.02], [10.25, 43.6], [10.5, 42.95], [11.1, 42.4], [11.8, 42.05], [12.3, 41.65], [12.9, 41.3], [13.6, 41.25], [14.0, 40.85], [14.25, 40.8], [14.4, 40.6], [14.9, 40.3], [15.3, 40.0], [15.65, 39.9], [15.8, 39.5], [16.05, 39.0], [15.65, 38.25], [15.95, 37.92], [16.15, 38.0], [16.55, 38.45], [16.6, 38.8], [17.15, 39.0], [17.1, 39.4], [16.5, 39.75], [16.9, 40.4], [17.5, 40.3], [18.0, 40.1], [18.4, 39.8], [18.5, 40.15], [18.0, 40.65], [17.1, 41.1], [16.0, 41.45], [15.9, 41.9], [16.2, 41.95], [15.2, 41.95], [14.6, 42.2], [14.0, 42.6], [13.6, 43.2], [13.6, 43.58], [12.9, 43.9], [12.62, 44.08], [12.3, 44.6], [12.45, 45.0], [12.3, 45.4], [13.1, 45.72], [13.8, 45.62], [13.6, 45.1], [13.9, 44.8], [14.3, 45.3], [15.0, 44.6], [15.9, 43.6], [17.0, 43.1], [18.5, 42.4], [20, 41.8], [20, 48.5]],
    [[12.4, 37.8], [12.47, 38.08], [12.85, 38.08], [13.35, 38.2], [14.0, 38.03], [15.1, 38.15], [15.65, 38.27], [15.2, 37.5], [15.1, 37.0], [15.1, 36.7], [14.4, 36.75], [13.5, 37.2], [12.6, 37.6]],
    [[8.4, 39.0], [8.4, 40.6], [8.2, 40.9], [9.2, 41.25], [9.8, 40.9], [9.65, 40.1], [9.6, 39.2], [9.0, 39.1], [8.6, 38.9]],
    [[8.6, 41.4], [8.6, 42.4], [9.35, 43.0], [9.55, 42.6], [9.4, 41.4]],
    [[5, 35], [5, 37.0], [9.8, 37.35], [11.1, 37.1], [10.6, 36.4], [11.0, 35.8], [11.5, 35]],
  ];
  const SPINE = [[8.3, 44.35], [9.5, 44.42], [10.4, 44.2], [11.3, 44.0], [12.2, 43.62], [13.1, 42.9], [13.7, 42.2], [14.5, 41.6], [15.4, 40.8], [16.0, 39.8], [16.2, 38.9]].map(W2);
  const ROUTES = {
    RN: [ST.BO, [11.55, 44.43], [11.71, 44.355], [12.04, 44.222], [12.243, 44.14], [12.45, 44.09], ST.RN],
    MV: [ST.BO, [11.31, 44.7], [11.23, 45.0], [11.08, 45.25], [10.99, 45.44], [11.0, 45.62], [11.04, 45.89], [11.12, 46.06], [11.06, 46.125], ST.MV],
    MO: [ST.BO, [11.15, 44.57], [11.03, 44.62], ST.MO],
  };
  const ROUTEW = Object.values(ROUTES).map(P => P.map(W2));

  const LON0 = 5, LAT0 = 35, STEP = 0.025, NX = Math.round(15.5 / STEP) + 1, NY = Math.round(13 / STEP) + 1;
  const HM = new Float32Array(NX * NY), LT = new Uint8Array(NX * NY), SH = new Float32Array(NX * NY);
  let HTOP = 0, built = false;
  const buildMap = () => {
    built = true;
    const bb = LANDP.map(P => [Math.min(...P.map(p => p[0])), Math.max(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[1]))]);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const lon = LON0 + i * STEP, lat = LAT0 + j * STEP, x = wx(lon), z = wz(lat), id = j * NX + i;
      let land = false;
      for (let k = 0; k < LANDP.length && !land; k++) if (lon >= bb[k][0] && lon <= bb[k][1] && lat >= bb[k][2] && lat <= bb[k][3] && inPoly(lon, lat, LANDP[k])) land = true;
      const garda = Math.hypot((lon - 10.68) / 0.09, (lat - 45.62) / 0.2) < 1, molv = Math.hypot((lon - 10.962) / 0.03, (lat - 46.105) / 0.035) < 1;
      if (!land) { HM[id] = -0.01; LT[id] = 0; continue; }
      const rid = 1 - Math.abs(2 * fbm(lon * 2.2, lat * 2.2, 11) - 1);
      let h = 0.006 + 0.008 * fbm(lon * 6, lat * 6, 12);
      const aM = smooth(45.45, 46.25, lat + Math.max(0, 8.4 - lon) * 1.1 - Math.max(0, lon - 13.4) * 0.6);
      h += aM * (0.09 + 0.2 * rid * rid + 0.06 * fbm(lon * 8, lat * 8, 13));
      h += Math.pow(clamp(1 - plD(x, z, SPINE) / 0.55), 1.6) * (0.05 + 0.07 * rid);
      if (lat < 38.4 && lon > 12) {
        h += Math.pow(clamp(1 - Math.abs(lat - 37.85) / 0.5), 1.5) * 0.04 * (0.5 + rid);
        h += Math.pow(clamp(1 - Math.hypot(x - wx(15.0), z - wz(37.75)) / 0.35), 1.4) * 0.17;          // Ätna
        h += Math.pow(clamp(1 - Math.hypot(x - wx(12.59), z - wz(38.035)) / 0.06), 1.2) * 0.05;        // Erice
      }
      if (lon < 10 && lat < 43.2) h += 0.03 + 0.06 * rid * fbm(lon * 3, lat * 3, 14);
      const db = Math.hypot(x - wx(10.87), z - wz(46.18));                                            // Brenta-Dolomiten
      h += Math.pow(clamp(1 - db / 0.17), 1.1) * (0.08 + 0.16 * hash(Math.floor(lon * 70), Math.floor(lat * 70), 15));
      let dr = 1e9; for (const P of ROUTEW) dr = Math.min(dr, plD(x, z, P));
      h = lerp(Math.min(h, 0.012 + dr * 0.2), h, smooth(0.03, 0.14, dr));                              // Täler für die Bahn
      if (garda || molv) { h = 0.004; LT[id] = 2; } else LT[id] = 1;
      HM[id] = h; HTOP = Math.max(HTOP, h);
    }
    const L = nrm([-0.55, 0.7, -0.45]), dx = STEP * 0.74 * 2, dz = STEP * 2;
    for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) {
      const id = j * NX + i;
      const gx = (Math.max(0, HM[id + 1]) - Math.max(0, HM[id - 1])) / dx, gz = -(Math.max(0, HM[id + NX]) - Math.max(0, HM[id - NX])) / dz;
      const N = nrm([-gx * 1.6, 1, -gz * 1.6]);
      SH[id] = clamp(0.3 + 0.8 * dot(N, L));
    }
    HTOP += 0.01;
  };
  const cell = (x, z) => { const fi = (x / 0.74 + 11.5 - LON0) / STEP, fj = (43.5 - z - LAT0) / STEP; return [fi, fj]; };
  const bil = (A, x, z) => {
    const [fi, fj] = cell(x, z), i = clamp(Math.floor(fi), 0, NX - 2), j = clamp(Math.floor(fj), 0, NY - 2), u = clamp(fi - i), v = clamp(fj - j), id = j * NX + i;
    return (A[id] * (1 - u) + A[id + 1] * u) * (1 - v) + (A[id + NX] * (1 - u) + A[id + NX + 1] * u) * v;
  };
  const Hs = (x, z) => Math.max(0, bil(HM, x, z));
  const ltAt = (x, z) => { const [fi, fj] = cell(x, z); return LT[clamp(Math.round(fj), 0, NY - 1) * NX + clamp(Math.round(fi), 0, NX - 1)]; };

  // ---------- Strecken: geglättet und nach Bogenlänge abgetastet ----------
  const chaikin = P => { let Q = P; for (let r = 0; r < 3; r++) { const N = [Q[0]]; for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], b = Q[i + 1]; N.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } N.push(Q[Q.length - 1]); Q = N; } return Q; };
  const mkRoute = P => {
    const Q = chaikin(P.map(W2)), S = [0];
    for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
    const L = S[S.length - 1];
    const at = s => {                                                       // Position und Richtung bei Bogenlänge s (außerhalb: geradeaus weiter)
      let i = 1; if (s <= 0) i = 1; else if (s >= L) i = Q.length - 1; else while (S[i] < s) i++;
      const a = Q[i - 1], b = Q[i], sl = S[i] - S[i - 1] || 1e-9, k = (s - S[i - 1]) / sl;
      const d = [(b[0] - a[0]) / sl, (b[1] - a[1]) / sl];
      return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, d };
    };
    const rails = [];
    return { Q, L, at, rails };
  };
  const RT = {}; for (const k in ROUTES) RT[k] = mkRoute(ROUTES[k]);

  // ---------- Zug: Lok + zwei Wagen, in Modell-Einheiten (x vorne, y oben, z Seite) ----------
  const TS = 0.0105, CARL = 5.25;
  const RED = { h: 356, s: 78, l: 46 }, GREY = { h: 215, s: 6, l: 62 }, DARK = { h: 220, s: 15, l: 14 };
  const trainCol = p => p[1] > 1.12 && p[1] < 1.42 && Math.abs(p[0]) < 2.3 ? { h: 205, s: 30, l: 22, glass: 1 } : p[1] < 0.72 ? GREY : p[1] > 1.62 ? { h: 356, s: 60, l: 38 } : RED;
  const CARS = [0, 1, 2].map(c => {
    const a = [];
    box(a, [0, 1.05, 0], [2.4, 0.72, 0.62], (u, v, p) => trainCol(p), { dens: 5 });
    if (c === 0) {
      ellipsoid(a, [2.4, 1.0, 0], [1.6, 0.74, 0.62], RED, { den: 7, keep: (p, d) => d[0] > 0.05 });
      ellipsoid(a, [3.0, 1.25, 0], [0.75, 0.3, 0.5], { h: 205, s: 30, l: 22, glass: 1 }, { den: 10, keep: (p, d) => d[0] > 0 && d[1] > -0.2 });
      for (const sx of [-0.35, 0.35]) ellipsoid(a, [3.75, 0.75, sx], [0.08, 0.06, 0.08], { h: 50, s: 100, l: 85, emit: 1 }, { den: 200 });
      tube(a, [0, 1.8, 0], [0.5, 2.35, 0], 0.04, 0.04, DARK, { dens: 9 }); tube(a, [0.5, 2.35, 0], [1.1, 2.4, 0], 0.04, 0.04, DARK, { dens: 9 });
    }
    for (const bx of [-1.6, 1.6]) box(a, [bx, 0.38, 0], [0.7, 0.22, 0.5], DARK, { dens: 5 });
    return a;
  });

  // ---------- Flugzeug (x vorne) ----------
  const PLANE = [];
  { const WH = { h: 210, s: 10, l: 92 }, BL = { h: 222, s: 75, l: 42 };
    tube(PLANE, [-3, 0, 0], [2.4, 0, 0], 0.45, 0.45, p => (Math.abs(p[1] - 0.15) < 0.08 && p[0] > -2.6 && p[0] < 2 && Math.round(p[0] * 2.5) % 2 === 0 ? DARK : WH), { dens: 5 });
    for (const q of PLANE) if (typeof q.c === "function") q.c = q.c(q.p);
    ellipsoid(PLANE, [2.4, 0, 0], [1.0, 0.45, 0.45], WH, { den: 9, keep: (p, d) => d[0] > 0 });
    tube(PLANE, [-3, 0, 0], [-4.4, 0.3, 0], 0.45, 0.12, WH, { dens: 5 });
    for (const sz of [-1, 1]) {
      poly(PLANE, [[0.9, -0.15, 0.4 * sz], [-0.7, -0.15, 0.4 * sz], [-1.9, -0.05, 3.4 * sz], [-1.3, -0.05, 3.4 * sz]], WH, { dens: 4 });
      poly(PLANE, [[-3.6, 0.2, 0.15 * sz], [-4.3, 0.2, 0.15 * sz], [-4.7, 0.25, 1.3 * sz], [-4.3, 0.25, 1.3 * sz]], WH, { dens: 5 });
      ellipsoid(PLANE, [0.2, -0.45, 1.4 * sz], [0.6, 0.25, 0.25], BL, { den: 10 });
    }
    poly(PLANE, [[-3.3, 0.3, 0], [-4.3, 0.3, 0], [-4.8, 1.9, 0], [-4.2, 1.9, 0]], BL, { dens: 5 });
  }

  // ---------- Ablauf ----------
  const NODE = { BO: { yaw: 0, s: "BOLOGNA C.LE" }, RN: { yaw: -0.6, s: "RIMINI" }, MV: { yaw: 0.45, s: "MOLVENO" }, MO: { yaw: 0.55, s: "MODENA" }, TP: { yaw: 0.25, s: "TRAPANI" } };
  const SEQ = [
    { k: "wait", d: 2.4 },
    { k: "rail", r: "RN", d: 6.5, bump: 0.35 },
    { k: "scene", s: "rimini", d: 10.5, at: "RN" },
    { k: "rail", r: "RN", back: true, d: 4.5, bump: 0.3 },
    { k: "rail", r: "MV", d: 7.5, bump: 1.0 },
    { k: "scene", s: "molveno", d: 10.5, at: "MV" },
    { k: "rail", r: "MV", back: true, d: 5, bump: 0.8 },
    { k: "rail", r: "MO", d: 4, bump: 0.15 },
    { k: "scene", s: "modena", d: 10.5, at: "MO" },
    { k: "rail", r: "MO", back: true, d: 3.5, bump: 0.12 },
    { k: "fly", d: 8 },
    { k: "scene", s: "erice", d: 14, at: "TP" },
    { k: "fly", back: true, d: 7 },
  ];
  let acc = 0; for (const s of SEQ) { s.t0 = acc; acc += s.d; }
  const LOOP = acc;
  const easeIO = u => u * u * (3 - 2 * u);

  // Kamera- und Fahrzeugzustand der Karte für einen Abschnitt bei Anteil u
  const mapState = (seg, u, T) => {
    const st = { train: null, plane: null, sign: null };
    if (seg.k === "wait") {
      const R = RT.RN, p = R.at(0);
      st.train = { R, s: 0, back: false };
      st.cam = { at: [p.x, Hs(p.x, p.z) + 0.02, p.z], yaw: NODE.BO.yaw - 0.25 * (1 - u), pitch: 0.3, dist: 0.48 + 0.12 * (1 - u) };
      st.sign = NODE.BO.s;
    } else if (seg.k === "rail") {
      const R = RT[seg.r], e = easeIO(u), s = seg.back ? R.L * (1 - e) : R.L * e;
      st.train = { R, s, back: !!seg.back };
      const mid = R.at(seg.back ? s + CARL * TS : s - CARL * TS), bump = Math.sin(Math.PI * e);
      const from = seg.back ? NODE[seg.r] : NODE.BO, to = seg.back ? NODE.BO : NODE[seg.r];
      st.cam = { at: [mid.x, Hs(mid.x, mid.z) + 0.02 + bump * 0.05, mid.z], yaw: lerp(from.yaw, to.yaw, smooth(0.1, 0.9, u)), pitch: 0.28 + 0.16 * bump, dist: 0.48 + seg.bump * bump };
      if (u > 0.88) st.sign = to.s;
      if (u < 0.06) st.sign = from.s;
    } else if (seg.k === "fly") {
      const e = easeIO(u), q = seg.back ? 1 - e : e;
      const A = W2([11.29, 44.53]), B = W2(ST.TPA);
      const side = Math.sin(Math.PI * q) * 0.55;
      const px = lerp(A[0], B[0], q) - side, pz = lerp(A[1], B[1], q);
      const alt = 0.02 + 0.42 * Math.pow(Math.sin(Math.PI * clamp(q * 1.06 - 0.03)), 0.8);
      const q2 = clamp(q + (seg.back ? -0.01 : 0.01)), side2 = Math.sin(Math.PI * q2) * 0.55;
      const nx = lerp(A[0], B[0], q2) - side2, nz = lerp(A[1], B[1], q2), alt2 = 0.02 + 0.42 * Math.pow(Math.sin(Math.PI * clamp(q2 * 1.06 - 0.03)), 0.8);
      const gp = Math.max(Hs(px, pz), 0) + 0.008;
      st.plane = { p: [px, Math.max(gp, alt), pz], v: nrm([nx - px, (alt2 - alt) * 0.6, nz - pz]), q, back: !!seg.back };
      const bump = Math.pow(Math.sin(Math.PI * e), 0.9);
      const R = RT.MO; st.train = { R, s: 0, back: true };
      st.cam = { at: [lerp(px, wx(12.2), bump * 0.6), st.plane.p[1] * (1 - bump * 0.8), lerp(pz, wz(41.5), bump * 0.6)], yaw: lerp(seg.back ? NODE.TP.yaw : NODE.BO.yaw, seg.back ? NODE.BO.yaw : NODE.TP.yaw, smooth(0.1, 0.9, u)) + bump * 0.2, pitch: 0.32 + 0.6 * bump, dist: 0.6 + 6.4 * bump, F: lerp(170, 105, bump) };
      st.pscale = 0.03 * (1 + bump * 5);
      if (u > 0.9) st.sign = seg.back ? NODE.BO.s : NODE.TP.s;
      if (u < 0.05) st.sign = seg.back ? NODE.TP.s : NODE.BO.s;
    }
    return st;
  };

  // ---------- Karte zeichnen ----------
  const PINS = [["BO", "Bologna"], ["RN", "Rimini"], ["MO", "Modena"], ["MV", "Molveno"], ["TP", "Trapani"]];
  const drawMap = (G, st, T) => {
    if (!built) buildMap();
    const W = G.cols, R = G.rows, c = st.cam, F = c.F || 170, cyS = R * 0.5;
    const cam = camera({ yaw: c.yaw, pitch: c.pitch, dist: c.dist, F, cx: W / 2, cy: cyS, at: c.at });
    const cyw = Math.cos(c.yaw), syw = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    const toW = (X, Y, Z) => { const y = Y * cp + Z * sp, Z1 = -Y * sp + Z * cp; return [X * cyw + Z1 * syw, y, -X * syw + Z1 * cyw]; };
    const C = add(toW(0, 0, c.dist), c.at);
    const far = 4 + c.dist * 3;
    for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
      const d = toW((x - W / 2) / F, (cyS - y) / (0.6 * F), -1);
      let hitT = -1;
      if (d[1] < -1e-5) {
        const t0 = C[1] > HTOP ? (HTOP - C[1]) / d[1] : 0, t1 = Math.min(-C[1] / d[1], far * 2.5);
        const N = 36, dt = (t1 - t0) / N;
        let tp = t0;
        for (let k = 1; k <= N; k++) {
          const t = t0 + dt * k, py = C[1] + d[1] * t;
          if (py <= Hs(C[0] + d[0] * t, C[2] + d[2] * t)) {
            let a = tp, b = t;
            for (let it = 0; it < 5; it++) { const m = (a + b) / 2; if (C[1] + d[1] * m <= Hs(C[0] + d[0] * m, C[2] + d[2] * m)) b = m; else a = m; }
            hitT = b; break;
          }
          tp = t;
        }
      }
      const dl = len(d), el = d[1] / dl;
      if (hitT < 0) {                                                       // Himmel mit Schleierwolken
        const az = Math.atan2(d[0], -d[2]), k = clamp(el / 0.5);
        const cl = fbm(az * 3 + T * 0.01, Math.max(0, el) * 14, 21);
        let ch = hash(x, y, 22) > 0.5 ? "=" : "+", col = hsl(208, 60 - k * 5, 78 - k * 28);
        if (el < 0.02) { ch = "="; col = hsl(205, 25, 84); }
        if (cl > 0.62 && el > 0.03) { const v = clamp((cl - 0.62) / 0.2); ch = v > 0.6 ? "%" : v > 0.3 ? "*" : "+"; col = hsl(210, 20, 88 + v * 8); }
        G.set(x, y, ch, col, -1e6);
        continue;
      }
      const px = C[0] + d[0] * hitT, pz = C[2] + d[2] * hitT, h = bil(HM, px, pz), b = bil(SH, px, pz), lt = ltAt(px, pz);
      const haze = clamp((hitT - far * 0.35) / (far * 1.6));
      let ch, H_, S_, L_;
      if (h <= 0.001 || lt === 2) {                                         // Meer und Seen
        const w = n2(px * 60 + T * 0.6, pz * 90, 23), sp_ = hash(Math.floor(px * 300), Math.floor(pz * 300 + T * 3), 24);
        ch = w > 0.62 ? "~" : w > 0.4 ? "-" : sp_ > 0.97 ? "*" : "."; H_ = 203; S_ = 60; L_ = 42 + w * 14 + (sp_ > 0.97 ? 25 : 0);
        const coast = h > -0.009 && lt === 0;
        if (coast) { ch = "≈"; L_ += 12; }
      } else {
        const R_ = " .:-=+*#%@", steep = clamp(h * 4);
        ch = R_[clamp(Math.round(2 + b * (3 + steep * 5)), 2, 9)];
        if (h < 0.03) {                                                     // Felder der Ebene
          const fx = Math.floor(px * 45 + fbm(px * 9, pz * 9, 25) * 2), fz = Math.floor(pz * 60), f = hash(fx, fz, 26);
          const pal = [[48, 60, 62], [90, 45, 48], [75, 45, 55], [34, 45, 52], [105, 40, 42]][Math.floor(f * 5)];
          [H_, S_, L_] = pal; L_ *= 0.85 + b * 0.35;
          ch = (Math.floor((px * 0.6 + pz * 0.8) * 900 + f * 3) & 1) ? (f > 0.5 ? "#" : "%") : f > 0.3 ? "+" : "=";
        } else if (h < 0.1) { H_ = 100; S_ = 38; L_ = 26 + b * 32; }
        else if (h < 0.2) { const m = smooth(0.1, 0.2, h); H_ = lerp(110, 40, m); S_ = lerp(35, 8, m); L_ = 20 + b * 34 + m * 10; }
        else { H_ = 35; S_ = 6; L_ = 40 + b * 42; if (h > 0.27 + fbm(px * 40, pz * 40, 27) * 0.08) { H_ = 210; S_ = 20; L_ = 70 + b * 28; ch = b > 0.6 ? "@" : "%"; } }
        for (const key of ["BO", "RN", "MO", "MV", "TP"]) {                 // Städte: rote Dächer
          const [cx_, cz_] = W2(ST[key]), dd = Math.hypot(px - cx_, pz - cz_), rr = key === "BO" ? 0.045 : 0.025;
          if (dd < rr && hash(Math.floor(px * 500), Math.floor(pz * 500), 28) > 0.35 + dd / rr * 0.4) { ch = "▪"; H_ = 14 + hash(Math.floor(px * 500), 1, 29) * 20; S_ = 60; L_ = 40 + b * 20; }
        }
      }
      L_ = lerp(L_, 80, haze); S_ = lerp(S_, 20, haze); if (haze > 0.4) ch = haze > 0.75 ? "+" : "*";
      G.set(x, y, ch, hsl(H_, S_, clamp(L_, 5, 97)), -hitT);
    }
    // Gleise
    const SUN = nrm([-0.45, 0.8, -0.4]), Lc = cam.rotN(SUN);
    for (const key in RT) {
      const Rt = RT[key];
      for (let s = 0; s < Rt.L; s += 0.0022) {
        const p = Rt.at(s), hy = Hs(p.x, p.z) + 0.0015;
        for (const o of [-0.0035, 0.0035]) {
          const q = cam.project([p.x - p.d[1] * o, hy, p.z + p.d[0] * o]); if (!q) continue;
          G.set(q[0], q[1], "=", hsl(30, 15, 28), q[2] + 0.001);
        }
      }
    }
    // Stecknadeln mit Namen
    for (const [key, name] of PINS) {
      const [x_, z_] = W2(ST[key]), y_ = Hs(x_, z_);
      const a = cam.project([x_, y_ + 0.004, z_]), b = cam.project([x_, y_ + 0.05 + c.dist * 0.02, z_]);
      if (!a || !b) continue;
      ASCII.line(G, a[0], a[1], b[0], b[1], "|", "#fff6e0", b[2] + 5);
      G.set(b[0], b[1], "●", "#ff4d6d", b[2] + 6);
      G.text(Math.round(b[0]) - Math.floor(name.length / 2), Math.round(b[1]) - 2, name, "#fffaf0", b[2] + 6);
    }
    // Zug
    const pts = [];
    if (st.train) {
      const { R: Rt, s, back } = st.train;
      for (let c_ = 0; c_ < 3; c_++) {
        const sc = back ? s + c_ * CARL * TS : s - c_ * CARL * TS, p = Rt.at(sc);
        let f = [p.d[0], 0, p.d[1]]; if (back) f = mul(f, -1);
        const sd = [-f[2], 0, f[0]], gy = Hs(p.x, p.z);
        for (const q of CARS[c_]) pts.push({ p: [p.x + f[0] * q.p[0] * TS + sd[0] * q.p[2] * TS, gy + 0.001 + q.p[1] * TS, p.z + f[2] * q.p[0] * TS + sd[2] * q.p[2] * TS], n: [f[0] * q.n[0] + sd[0] * q.n[2], q.n[1], f[2] * q.n[0] + sd[2] * q.n[2]], c: q.c });
      }
    }
    if (st.plane) {
      const { p, v } = st.plane, s = st.pscale, sd = nrm(cross(v, [0, 1, 0])), up = cross(sd, v);
      for (const q of PLANE) pts.push({ p: add(p, add(mul(v, q.p[0] * s), add(mul(up, q.p[1] * s), mul(sd, q.p[2] * s)))), n: add(mul(v, q.n[0]), add(mul(up, q.n[1]), mul(sd, q.n[2]))), c: q.c, two: q.two });
      // Kondensstreifen und Schatten
      for (let i = 1; i < 40; i++) {
        const tp = add(p, mul(v, -s * (4.5 + i * 0.9)));
        const qq = cam.project(tp); if (qq) G.set(qq[0], qq[1], i < 12 ? "•" : "·", `rgba(255,255,255,${0.75 - i / 55})`, qq[2]);
      }
      const gp = cam.project([p[0], Hs(p[0], p[2]) + 0.002, p[2]]); if (gp && p[1] > 0.05) ASCII.disc(G, gp[0], gp[1], 1.6, 0.8, () => ["░", "rgba(0,0,0,.35)"], gp[2] + 0.01);
    }
    drawPts(G, cam, pts, Lc, 0.55);
    if (st.sign) sign(G, st.sign);
    return cam;
  };

  // Bahnhofsschild oben in der Mitte (blau mit weißer Schrift, wie an italienischen Bahnhöfen)
  const sign = (G, text) => {
    const W = G.cols, w = text.length + 8, x0 = Math.round(W / 2 - w / 2), y0 = 4;
    for (let y = 0; y < 5; y++) for (let x = 0; x < w; x++) G.set(x0 + x, y0 + y, (y === 0 || y === 4 || x === 0 || x === w - 1) ? "▒" : "█", y === 0 || y === 4 || x === 0 || x === w - 1 ? "#d8dde8" : "#123a8c", 2e6);
    G.text(x0 + 4, y0 + 2, text, "#ffffff", 2e6 + 1);
    for (const lx of [x0 + 3, x0 + w - 4]) for (let y = 0; y < y0; y++) G.set(lx, y, "|", "#8a92a6", 2e6);
  };

  // ---------- Punktwolken zeichnen ----------
  const RAMP = ":-=+*%#@";
  // splat: Punktabstand in Welt-Einheiten mal Brennweite – nahe Punkte werden zu kleinen Flecken, damit nichts durchscheint
  function drawPts(G, cam, pts, Lc, amb = 0.5, splat = 0) {
    let set = G.set;
    for (const pt of pts) {
      const q = cam.project(pt.p); if (!q) continue;
      const s = pt.sp ? splat * pt.sp / -q[2] : 0;
      if (s > 1.7) { const w = Math.min(4, Math.round(s * 0.55)), h = Math.min(2, Math.round(s * 0.3)); set = (x, y, ch, col, d) => { for (let j = -h; j <= h; j++) for (let i = -w; i <= w; i++) G.set(x + i, y + j, ch, col, d); }; }
      else set = (x, y, ch, col, d) => G.set(x, y, ch, col, d);
      const nc = cam.rotN(pt.n); if (!pt.two && nc[2] < -0.2) continue;
      const c = pt.c;
      if (c.emit) { set(q[0], q[1], c.ch || "@", hsl(c.h, c.s, c.l), q[2] + 0.02); continue; }
      const dif = light(nc, Lc, pt.two), rim = Math.pow(1 - Math.abs(nc[2]), 3) * 0.45;
      let b = clamp(amb + dif * 0.45 + rim), l = c.l * (0.7 + b * 0.42);
      if (c.metal) { l = 45 + b * 30 + Math.pow(clamp(dif), 8) * 25; }
      if (c.glass) l = c.l + Math.pow(clamp(dif), 6) * 40;
      if (pt.sp) l = 24 + l * 0.82;                                   // Figuren: auch schwarze Kleidung bleibt sichtbar
      set(q[0], q[1], c.ch || RAMP[Math.min(7, Math.floor(b * 8))], hsl(c.h, c.s, Math.min(97, l)), q[2] + 0.02);
    }
  }

  // ---------- Kamera für Szenen ----------
  const scam = (W, R, o) => {
    const cy = o.cy ?? R * 0.5, cam = camera({ yaw: o.yaw, pitch: o.pitch, dist: o.dist, F: o.F, cx: W / 2, cy, at: o.at });
    const cyw = Math.cos(o.yaw), syw = Math.sin(o.yaw), cp = Math.cos(o.pitch), sp = Math.sin(o.pitch);
    const toW = (X, Y, Z) => { const y = Y * cp + Z * sp, Z1 = -Y * sp + Z * cp; return [X * cyw + Z1 * syw, y, -X * syw + Z1 * cyw]; };
    return { cam, C: add(toW(0, 0, o.dist), o.at), ray: (x, y) => toW((x - W / 2) / o.F, (cy - y) / (0.6 * o.F), -1) };
  };

  // ---------- Figur aus Punkten (nur Kleidung, Haare, Haltung) ----------
  const SKIN = { h: 25, s: 42, l: 68 };
  const person = (pts, o, T) => {
    const k = o.k || 1, f = [Math.cos(o.hd), 0, Math.sin(o.hd)], r = [-Math.sin(o.hd), 0, Math.cos(o.hd)], up = [0, 1, 0];
    const base = [o.pos[0], o.y0 || 0, o.pos[1]], lean = o.lean || 0, side = o.side || 0;
    const sd = nrm(add(add(mul(up, Math.cos(lean)), mul(f, Math.sin(lean))), mul(r, Math.sin(side))));
    const hipC = add(base, add([0, o.sit || 0.9 * k, 0], mul(f, -Math.sin(lean) * 0.14 * k)));
    const chest = add(hipC, mul(sd, 0.5 * k));
    const hc = add(add(add(chest, mul(sd, 0.25 * k)), mul(f, 0.02 * k)), o.headOff || [0, 0, 0]);
    const push = (arr, fn) => { for (const q of arr) { if (fn) q.c = fn(q.p) || q.c; q.sp = 1 / D; pts.push(q); } };
    const D = o.den || 1;
    if (!o.noLegs) for (const sx of [-1, 1]) {
      const hip = add(hipC, mul(r, sx * 0.1 * k));
      let foot, pole;
      if (o.sit) { foot = add(base, add(mul(r, sx * 0.14 * k), add(mul(f, 0.5 * k), [0, 0.06, 0]))); pole = add(f, [0, 1.5, 0]); }
      else { foot = add(base, add(mul(r, sx * (o.stance || 0.12) * k), [0, 0.07, 0])); pole = f; }
      const knee = ik(hip, foot, 0.45 * k, 0.45 * k, pole);
      const a = []; tube(a, hip, knee, 0.088 * k, 0.07 * k, o.legs, { dens: 26 * D }); tube(a, knee, foot, 0.065 * k, (o.flare ? 0.09 : o.wide ? 0.1 : 0.05) * k, o.legs2 || o.legs, { dens: 26 * D }); push(a);
      if (o.socks) { const s_ = []; tube(s_, add(foot, [0, 0.13 * k, 0]), add(foot, [0, 0.02, 0]), 0.048 * k, 0.048 * k, o.socks, { dens: 30 * D }); push(s_); }
      const sh = []; ellipsoid(sh, add(add(foot, mul(f, 0.05 * k)), [0, -0.02, 0]), [0.065 * k, 0.045 * k, 0.065 * k], o.shoes || { h: 0, s: 0, l: 92 }, { den: 2200 * D }); push(sh);
    }
    const tor = []; tube(tor, hipC, chest, 0.165 * k, 0.18 * k, o.shirt, { dens: 26 * D }); ellipsoid(tor, add(chest, mul(sd, -0.02)), [0.21 * k, 0.11 * k, 0.2 * k], o.shirt, { den: 1900 * D }); push(tor, o.shirtFn);
    if (!o.sit || o.hipShow) { const hp = []; ellipsoid(hp, add(hipC, [0, 0.02, 0]), [0.175 * k, 0.11 * k, 0.15 * k], o.legs, { den: 1900 * D }); push(hp); }
    if (o.waist) { const w = []; tube(w, add(hipC, add(mul(r, -0.18 * k), [0, 0.06, 0])), add(hipC, add(mul(r, 0.18 * k), [0, 0.06, 0])), 0.06 * k, 0.06 * k, o.waist, { dens: 26 * D }); push(w); }
    const hands = {};
    for (const sx of [-1, 1]) {
      const sh = add(add(chest, mul(r, sx * 0.21 * k)), mul(sd, -0.02 * k));
      let hand = o.hand && o.hand(sx, sh, f, r);
      if (!hand) hand = add(sh, add(mul(sd, -0.56 * k), add(mul(f, 0.06 * k), mul(r, sx * 0.05 * k))));
      const el = ik(sh, hand, 0.3 * k, 0.29 * k, add(add(mul(r, sx), [0, -0.7, 0]), mul(f, -0.5)));
      const a = [];
      if (o.sleeve === "short") { const m = add(sh, mul(sub(el, sh), 0.6)); tube(a, sh, m, 0.06 * k, 0.055 * k, o.shirt, { dens: 28 * D }); push(a, o.shirtFn); const b = []; tube(b, m, el, 0.045 * k, 0.045 * k, SKIN, { dens: 28 * D }); tube(b, el, hand, 0.045 * k, 0.04 * k, SKIN, { dens: 28 * D }); push(b); }
      else { tube(a, sh, el, 0.06 * k, 0.055 * k, o.sleeveC || o.shirt, { dens: 28 * D }); tube(a, el, hand, 0.055 * k, 0.048 * k, o.sleeveC || o.shirt, { dens: 28 * D }); push(a, o.shirtFn); }
      const hn = []; ellipsoid(hn, hand, [0.045 * k, 0.05 * k, 0.045 * k], SKIN, { den: 2600 * D }); push(hn);
      if (o.watch && sx === o.watch) { const w = []; ellipsoid(w, add(el, mul(sub(hand, el), 0.82)), [0.05 * k, 0.03 * k, 0.05 * k], { h: 210, s: 5, l: 75, metal: 1 }, { den: 3000 * D }); push(w); }
      hands[sx] = hand;
    }
    const nk = []; tube(nk, add(chest, mul(sd, 0.06 * k)), add(hc, mul(sd, -0.1 * k)), 0.05 * k, 0.05 * k, o.neck || SKIN, { dens: 32 * D }); ellipsoid(nk, hc, [0.095 * k, 0.115 * k, 0.105 * k], SKIN, { den: 2300 * D }); push(nk);
    if (o.chain) for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, n = add(mul(f, Math.cos(a)), mul(r, Math.sin(a))); if (Math.cos(a) < -0.3) continue; pts.push({ p: add(add(chest, mul(sd, 0.09 * k - Math.max(0, Math.cos(a)) * 0.04 * k)), mul(n, 0.075 * k)), n, c: { h: 45, s: 10, l: 85, metal: 1 } }); }
    const hr = o.hair;
    if (hr) {
      const hairUp = sd;
      const cap = []; ellipsoid(cap, add(add(hc, mul(hairUp, 0.025 * k)), mul(f, -0.012 * k)), [0.108 * k, 0.108 * k, 0.116 * k], hr.c, { den: 2400 * D, keep: (p, d) => dot(d, f) < 0.3 || dot(d, hairUp) > 0.6 }); push(cap);
      if (hr.style === "long") {
        const N = hr.n || 15, wind = hr.wind || [0, 0, 0], wl = len(wind);
        for (let i = 0; i < N; i++) {
          const a = (i / (N - 1) - 0.5) * 3.4, hdir = add(mul(f, -Math.cos(a)), mul(r, Math.sin(a)));
          const L = (hr.len || 0.36) * k * (0.85 + 0.3 * hash(i, 1, 40));
          const g = Math.sin(T * 9 + i * 1.7) * 0.5 + Math.sin(T * 5.3 + i) * 0.5;
          const st = add(add(hc, mul(hdir, 0.085 * k)), mul(hairUp, 0.03 * k));
          const def = add(mul(wind, L * (0.9 + 0.25 * g)), mul(up, wl * L * 0.35 * Math.sin(T * 7 + i * 2.3)));
          const down = mul(hairUp, -1);
          const mid = add(add(st, mul(down, L * 0.45 * (1 - 0.55 * Math.min(1, wl)))), add(mul(hdir, 0.03 * k), mul(def, 0.4)));
          const end = add(add(st, mul(down, L * (1 - 0.75 * Math.min(1, wl)))), add(mul(hdir, 0.05 * k), def));
          const s_ = []; tube(s_, st, mid, 0.03 * k, 0.024 * k, hr.c, { dens: 34 * D }); tube(s_, mid, end, 0.024 * k, 0.01 * k, hr.c, { dens: 34 * D }); push(s_);
        }
      }
      if (hr.style === "pony") { const pt = [], a = add(hc, add(mul(f, -0.11 * k), mul(sd, 0.03 * k))), m = add(add(a, mul(sd, -0.18 * k)), mul(f, -0.06 * k)), e = add(add(m, mul(sd, -0.16 * k)), mul(r, Math.sin(T * 2) * 0.03)); tube(pt, a, m, 0.045 * k, 0.04 * k, hr.c, { dens: 36 * D }); tube(pt, m, e, 0.04 * k, 0.015 * k, hr.c, { dens: 36 * D }); push(pt); }
    }
    if (o.cap) {
      const cp_ = []; ellipsoid(cp_, add(hc, mul(sd, 0.05 * k)), [0.114 * k, 0.08 * k, 0.12 * k], o.cap, { den: 2600 * D, keep: (p, d) => dot(d, sd) > -0.1 });
      ellipsoid(cp_, add(add(hc, mul(sd, 0.035 * k)), mul(f, (o.capBack ? -0.15 : 0.15) * k)), [0.08 * k, 0.014 * k, 0.08 * k], o.cap, { den: 3000 * D }); push(cp_);
    }
    if (o.shades) for (const sx of [-1, 1]) { const g = []; ellipsoid(g, add(add(add(hc, mul(sd, 0.1 * k)), mul(f, 0.05 * k)), mul(r, sx * 0.042 * k)), [0.035 * k, 0.014 * k, 0.03 * k], { h: 220, s: 10, l: 12 }, { den: 4000 * D }); push(g); }
    if (o.bag) { const b = [], bp = add(add(hipC, mul(r, 0.2 * k)), mul(sd, 0.06 * k)); ellipsoid(b, bp, [0.05 * k, 0.11 * k, 0.1 * k], o.bag, { den: 2600 * D }); tube(b, add(chest, mul(r, -0.15 * k)), bp, 0.012, 0.012, o.bag, { dens: 50 * D }); push(b); }
    return { hands, hc, f, r, sd, chest, hipC };
  };
  const lookAtFrom = (p, from) => Math.atan2(p[1] - from[1], p[0] - from[0]);

  // =====================================================================================================
  // Szene Rimini: Strand, Pizza im Karton, weiße Laufschuhe, bunte Schirme
  // =====================================================================================================
  let RIM = null;
  const buildRimini = () => {
    RIM = [];
    const WHITE = { h: 210, s: 8, l: 92 };
    const stripeCols = [{ h: 0, s: 0, l: 12 }, { h: 48, s: 95, l: 55 }, { h: 5, s: 85, l: 52 }, { h: 205, s: 80, l: 50 }];
    for (const [sx, sz, rot] of [[-0.62, 0.08, 0.25], [-0.3, -0.06, 0.05]]) {
      const a = [];
      const cs = Math.cos(rot), sn = Math.sin(rot);
      const tr = p => [sx + p[0] * cs - p[2] * sn, p[1], sz + p[0] * sn + p[2] * cs];
      const loc = [];
      ellipsoid(loc, [0, 0.035, 0], [0.075, 0.035, 0.17], { h: 210, s: 6, l: 84 }, { den: 9000 });
      ellipsoid(loc, [0, 0.075, -0.015], [0.068, 0.062, 0.145], WHITE, { den: 9000, keep: (p, d) => !(d[1] > 0.55 && d[2] < -0.1) });
      for (const q of loc) {
        const p = q.p, sideZ = Math.abs(p[0]) > 0.045, band = p[2] + (p[1] - 0.05) * 2.2;
        if (sideZ && p[1] > 0.045 && band > -0.05 && band < 0.03) q.c = stripeCols[clamp(Math.floor((band + 0.05) / 0.02), 0, 3)];
        if (p[1] < 0.022) q.c = { h: 210, s: 5, l: 70 };
        q.p = tr(p); q.n = [q.n[0] * cs - q.n[2] * sn, q.n[1], q.n[0] * sn + q.n[2] * cs];
        a.push(q);
      }
      for (let i = 0; i < 5; i++) { const z = -0.02 + i * 0.03; tube(a, tr([-0.05, 0.13 - i * 0.008, z]), tr([0.05, 0.13 - i * 0.008, z]), 0.006, 0.006, { h: 210, s: 5, l: 80 }, { dens: 300 }); }
      ellipsoid(a, tr([0, 0.125, -0.11]), [0.042, 0.012, 0.035], { h: 220, s: 20, l: 14 }, { den: 20000 });
      RIM.push(...a);
    }
    // Pizzakarton, aufgeklappt
    const BX = 0.28, BZ = 0.12, HW = 0.26;
    const card = (u, v, p) => (hash(Math.floor(p[0] * 40), Math.floor(p[2] * 40 + p[1] * 40), 41) > 0.93 ? { h: 35, s: 40, l: 70 } : { h: 40, s: 10, l: 93 });
    poly(RIM, [[BX - HW, 0.006, BZ + HW], [BX + HW, 0.006, BZ + HW], [BX + HW, 0.006, BZ - HW], [BX - HW, 0.006, BZ - HW]], card, { dens: 90 });
    for (const [a, b] of [[[BX - HW, 0, BZ + HW], [BX + HW, 0, BZ + HW]], [[BX + HW, 0, BZ + HW], [BX + HW, 0, BZ - HW]], [[BX - HW, 0, BZ - HW], [BX - HW, 0, BZ + HW]]])
      poly(RIM, [a, b, [b[0], 0.045, b[2]], [a[0], 0.045, a[2]]], card, { dens: 100 });
    poly(RIM, [[BX - HW, 0.04, BZ - HW], [BX + HW, 0.04, BZ - HW], [BX + HW, 0.3, BZ - HW - 0.3], [BX - HW, 0.3, BZ - HW - 0.3]], card, { dens: 85 });
    for (const q of RIM) if (typeof q.c === "function") q.c = q.c(0, 0, q.p);
    // Pizza
    const PR = 0.2, PC = [BX + 0.01, 0.022, BZ + 0.03];
    for (let rr = 0; rr < PR; rr += 0.0075) for (let a = 0; a < Math.PI * 2; a += 0.0075 / Math.max(rr, 0.004)) {
      const wob = PR * (1 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 7));
      if (rr > wob) continue;
      const x = PC[0] + Math.cos(a) * rr, z = PC[2] + Math.sin(a) * rr * 1.06, e = rr / wob;
      const crust = e > 0.84, burnt = (crust || e > 0.7) && hash(Math.floor(a * 9), 3, 42) > 0.8 && Math.cos(a - 0.4) > 0.3;
      const ch = fbm(x * 60, z * 60, 43);
      let c = crust ? { h: 32, s: 55, l: 58 + ch * 15 } : ch > 0.58 ? { h: 45, s: 70, l: 78 } : { h: 6, s: 75, l: 42 + ch * 12 };
      if (burnt) c = { h: 20, s: 20, l: 12 };
      const y = PC[1] + (crust ? 0.018 * Math.sin((e - 0.84) / 0.16 * Math.PI) + 0.006 : 0.004);
      RIM.push({ p: [x, y, z], n: crust ? nrm([Math.cos(a) * (e - 0.92) * 8, 1, Math.sin(a) * (e - 0.92) * 8]) : [0, 1, 0], c });
    }
    // Sonnenschirme
    const umb = (cx, cz, colFn, tilt) => {
      tube(RIM, [cx, 0, cz], [cx + tilt, 1.75, cz], 0.025, 0.025, { h: 0, s: 0, l: 85 }, { dens: 30 });
      for (let rr = 0.02; rr < 1.05; rr += 0.028) for (let a = 0; a < Math.PI * 2; a += 0.028 / rr) {
        const y = 1.78 - rr * 0.32 + Math.cos(a * 8) * 0.012 * rr;
        RIM.push({ p: [cx + tilt + Math.cos(a) * rr, y, cz + Math.sin(a) * rr], n: nrm([Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3]), c: colFn(a, rr), two: true });
      }
    };
    umb(-3.2, -5.2, a => ({ h: (a / (Math.PI * 2)) * 360 * 2 % 360, s: 85, l: 58 }), 0.12);
    umb(3.4, -7.5, (a, rr) => (Math.floor(rr * 9) % 2 ? { h: 0, s: 0, l: 95 } : { h: 222, s: 60, l: 28 }), -0.06);
    // Badetuch
    poly(RIM, [[-2.3, 0.004, -3.2], [-0.9, 0.004, -3.25], [-0.92, 0.004, -3.95], [-2.3, 0.004, -3.9]], { h: 218, s: 75, l: 40 }, { dens: 40 });
    poly(RIM, [[-0.5, 0.004, -3.3], [0.3, 0.004, -3.25], [0.33, 0.004, -3.6], [-0.48, 0.004, -3.62]], { h: 172, s: 50, l: 48 }, { dens: 40 });
  };
  const rimini = (G, lt, T) => {
    if (!RIM) buildRimini();
    const W = G.cols, R = G.rows, u = smooth(0, 10.5, lt);
    const V = scam(W, R, { yaw: lerp(-0.4, 0.3, u), pitch: lerp(0.26, 0.12, u), dist: lerp(1.35, 2.4, u), F: 165, at: [lerp(-0.05, -0.1, u), lerp(0.12, 0.4, u), lerp(0.1, -0.3, u)] });
    const { cam, C } = V, SUN = nrm([0.45, 0.75, 0.5]), Lc = cam.rotN(SUN);
    const SHX = -SUN[0] / SUN[1], SHZ = -SUN[2] / SUN[1];
    const shadows = [[-0.62, 0.08, 0.1, 0.07], [-0.3, -0.06, 0.1, 0.07], [0.28, 0.12, 0.26, 0.03], [-3.08, -5.2, 0.9, 1.7], [3.34, -7.5, 0.9, 1.7], [-1.5, -3.6, 0.25, 0.6]];
    for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
      const d = V.ray(x, y), dl = len(d), el = d[1] / dl;
      if (d[1] < -1e-4) {
        const t = -C[1] / d[1], px = C[0] + d[0] * t, pz = C[2] + d[2] * t;
        const shore = -19 + 0.5 * Math.sin(px * 0.3) + 0.5 * Math.sin(T * 0.9 + px * 0.1);
        const haze = clamp((t - 6) / 40);
        if (pz < shore) {
          const w = n2(px * 2 + T * 0.4, pz * 5 - T * 0.8, 44), spark = hash(Math.floor(px * 30), Math.floor(pz * 20 + T * 4), 45) > 0.985;
          const foam = pz > shore - 0.35 - 0.2 * n2(px * 3, T, 46);
          G.set(x, y, foam ? "≈" : spark ? "*" : w > 0.6 ? "≈" : w > 0.35 ? "~" : "-", foam ? hsl(190, 30, 92) : spark ? "#ffffff" : hsl(lerp(196, 214, clamp((shore - pz) / 12)), 62, lerp(48, 34, clamp((shore - pz) / 14)) + w * 8 + haze * 25), -t);
          continue;
        }
        const wet = pz < shore + 1.2, rip = fbm(px * 3, pz * 9, 47);
        let L_ = (wet ? 58 : 76) + rip * 10 - 5;
        for (const [sx, sz, r0, h] of shadows) { const qx = px - sx, qz = pz - sz, k = clamp((qx * SHX + qz * SHZ) / ((SHX * SHX + SHZ * SHZ) * h * h)); if (k > 0 && Math.hypot(qx - SHX * h * k, qz - SHZ * h * k) < r0 * (sx < -2 || sx > 2 ? 1 : 1) * (0.6 + 0.4 * (1 - k))) L_ *= 0.68; }
        const fp = hash(Math.floor(px * 4), Math.floor(pz * 4), 48) > 0.7 && Math.hypot((px * 4 % 1 + 1) % 1 - 0.5, (pz * 4 % 1 + 1) % 1 - 0.5) < 0.18;
        if (fp) L_ -= 10;
        G.set(x, y, fp ? "o" : rip > 0.62 ? "%" : rip > 0.5 ? "#" : rip > 0.36 ? "*" : "+", hsl(40, wet ? 30 : 50, lerp(L_, 85, haze)), -t);
        continue;
      }
      const az = Math.atan2(d[0], -d[2]), k = clamp(el / 0.45);
      const wisp = fbm(az * 2.5 - el * 3 + T * 0.01, el * 18, 49);
      let ch = hash(x, y, 50) > 0.5 ? "=" : "+", col = hsl(208, 70, 72 - k * 26);
      if (el < 0.015) { ch = "-"; col = hsl(205, 40, 82); }
      if (wisp > 0.6 && el > 0.05) { const v = clamp((wisp - 0.6) / 0.2); ch = v > 0.5 ? "≈" : "~"; col = hsl(210, 30, 88 + v * 8); }
      G.set(x, y, ch, col, -1e6);
    }
    const pts = [...RIM];
    // Mädchen auf dem Handtuch (von hinten) und Leute am Wasser
    person(pts, { pos: [-1.5, -3.6], hd: -Math.PI / 2, sit: 0.13, legs: { h: 220, s: 10, l: 14 }, legs2: SKIN, shirt: { h: 190, s: 60, l: 78 }, hair: { c: { h: 25, s: 40, l: 26 }, style: "pony" }, hand: (sx, sh, f, r) => add(sh, add(mul(f, 0.3), [sx * 0.05, -0.32, 0])) }, T);
    person(pts, { pos: [-2.0, -3.7], hd: -Math.PI / 2 + 0.3, k: 0.75, sit: 0.1, legs: SKIN, shirt: { h: 340, s: 45, l: 30 }, sleeve: "short", hair: { c: { h: 25, s: 30, l: 18 } } }, T);
    [[-0.5, -18.4, { h: 0, s: 0, l: 95 }], [1.9, -17.6, { h: 200, s: 60, l: 45 }], [4.4, -17.2, { h: 330, s: 60, l: 50 }], [-4.2, -17.8, { h: 20, s: 70, l: 50 }]].forEach(([x, z, sw], i) =>
      person(pts, { pos: [x, z], hd: Math.PI / 2 + Math.sin(T * 0.5 + i) * 0.6, k: 0.95, den: 0.6, legs: SKIN, shirt: SKIN, shirtFn: p => (p[1] > 1.15 && p[1] < 1.28) || p[1] < 1.0 ? sw : null, hair: { c: { h: 25, s: 30, l: 20 } } }, T));
    drawPts(G, cam, pts, Lc, 0.55, 0.03 * 165);
    // Möwen
    for (let i = 0; i < 3; i++) { const gx = ((T * (3 + i) + i * 50) % (W + 40)) - 20, gy = 10 + i * 4 + Math.sin(T * 1.5 + i) * 2; G.set(gx, gy, Math.sin(T * 8 + i) > 0 ? "v" : "^", "#ffffff", 1e5); }
    return { pts };
  };

  // =====================================================================================================
  // Szene Molveno: die Gruppe auf der Holzplattform vor den Brenta-Dolomiten
  // =====================================================================================================
  let MOL = null;
  const SPIRES = Array.from({ length: 34 }, (_, i) => ({ a: -1.1 + (i / 46) * 2.2 + (hash(i, 1, 60) - 0.5) * 0.04, h: 0.02 + 0.1 * Math.pow(hash(i, 2, 60), 1.4), w: 0.9 + hash(i, 3, 60) * 1.6 }));
  const massif = az => 0.2 + 0.035 * Math.sin(az * 2.3 + 1) + 0.05 * fbm(az * 5, 0.5, 61) + 0.09 * Math.exp(-Math.pow((az + 0.78) / 0.16, 2)) + 0.05 * Math.exp(-Math.pow((az - 0.45) / 0.22, 2));
  const brenta = az => { const b = massif(az); let h = b; for (const s of SPIRES) { const dd = Math.abs(az - s.a) / (0.012 + 0.03 / s.w); if (dd < 1) h = Math.max(h, b + s.h * (1 - dd * dd * dd * dd) * (0.85 + 0.15 * n2(az * 200, s.a, 62))); } return h + 0.004 * (n2(az * 60, 0, 61) - 0.5); };
  const buildMolveno = () => {
    MOL = [];
    const WOOD = (u, v, p) => ({ h: 26, s: 35, l: 30 + hash(Math.floor(p[0] * 4), 0, 62) * 10 });
    for (let x = -3.6; x <= 3.6; x += 0.32) { box(MOL, [x, 0.42, -1.55], [0.04, 0.42, 0.04], WOOD, { dens: 26 }); }
    for (const yy of [0.35, 0.75]) box(MOL, [0, yy, -1.55], [3.6, 0.025, 0.02], WOOD, { dens: 26 });
    const board = (cx, rot) => {
      const cs = Math.cos(rot), sn = Math.sin(rot), P = (x, y, z) => [cx + x * cs - z * sn, y, -0.7 + x * sn + z * cs];
      const pic = (u, v, p) => { const yy = (p[1] - 0.72) / 0.36; if (Math.abs(u - 0.0) < 0.03 || u > 1.53) return { h: 18, s: 55, l: 30 }; const ridge = 0.55 + 0.15 * Math.sin(u * 9) + 0.08 * Math.sin(u * 23); return yy > ridge ? { h: 210, s: 60, l: 70 } : yy > ridge - 0.08 ? { h: 0, s: 0, l: 95 } : { h: 120, s: 30, l: 32 + yy * 20 }; };
      poly(MOL, [P(-0.8, 0.7, 0.1), P(0.8, 0.7, 0.1), P(0.8, 1.15, -0.15), P(-0.8, 1.15, -0.15)], pic, { dens: 34 });
      box(MOL, [cx, 0.35, -0.75], [0.06, 0.35, 0.06], { h: 18, s: 55, l: 28 }, { dens: 26 });
    };
    board(-2.4, -0.25); board(2.4, 0.25);
    for (const q of MOL) if (typeof q.c === "function") q.c = q.c(0, 0, q.p);
    for (let i = 0; i < 6; i++) ellipsoid(MOL, [2.6 + hash(i, 1, 63) * 1.4, 0.7 + hash(i, 2, 63) * 0.9, -2.2 - hash(i, 3, 63) * 0.8], [0.6, 0.7, 0.5], { h: 95 + hash(i, 4, 63) * 20, s: 40, l: 30 }, { den: 30 });
    ellipsoid(MOL, [2.85, 0.24, 0.55], [0.2, 0.25, 0.14], { h: 220, s: 10, l: 12 }, { den: 400 });
    ellipsoid(MOL, [2.75, 0.18, 0.66], [0.04, 0.08, 0.04], { h: 200, s: 60, l: 70 }, { den: 1500 });
  };
  const GROUP = [
    { x: -1.55, z: 0.0, k: 1.0, legs: { h: 0, s: 0, l: 10 }, shirt: { h: 0, s: 0, l: 66 }, sleeve: "short", cap: { h: 0, s: 0, l: 40 }, hair: { c: { h: 30, s: 20, l: 20 } }, shoes: { h: 0, s: 0, l: 15 }, shirtFn: p => (p[1] > 1.22 && p[1] < 1.34 && Math.abs(p[2] - 0.12) < 0.1 ? { h: 0, s: 0, l: 40 } : null) },
    { x: -0.95, z: -0.08, k: 0.9, legs: { h: 0, s: 0, l: 12 }, wide: true, shirt: { h: 15, s: 30, l: 22 }, cap: { h: 0, s: 0, l: 88 }, hair: { c: { h: 0, s: 0, l: 8 }, style: "long", len: 0.3 }, shoes: { h: 0, s: 0, l: 12 }, tilt: 0.15 },
    { x: -0.35, z: -0.12, k: 1.03, legs: { h: 0, s: 0, l: 10 }, legs2: SKIN, socks: { h: 0, s: 0, l: 96 }, shirt: { h: 218, s: 75, l: 42 }, cap: { h: 0, s: 0, l: 18 }, capBack: true, hair: { c: { h: 30, s: 30, l: 18 } }, bottle: true },
    { x: 0.2, z: 0.05, k: 0.86, legs: { h: 0, s: 0, l: 10 }, legs2: SKIN, socks: { h: 0, s: 0, l: 96 }, shirt: { h: 0, s: 0, l: 11 }, hair: { c: { h: 0, s: 0, l: 7 }, style: "long", len: 0.32 }, shoes: { h: 0, s: 0, l: 12 } },
    { x: 0.78, z: -0.05, k: 0.97, legs: { h: 220, s: 6, l: 36 }, shirt: { h: 40, s: 10, l: 95 }, cap: { h: 40, s: 8, l: 62 }, hair: { c: { h: 44, s: 65, l: 62 }, style: "pony" }, waist: { h: 40, s: 8, l: 92 } },
    { x: 1.38, z: -0.02, k: 1.06, legs: { h: 0, s: 0, l: 26 }, legs2: SKIN, socks: { h: 0, s: 0, l: 96 }, shirt: { h: 0, s: 0, l: 94 }, shirtFn: p => (Math.floor(p[1] / 0.05) % 2 ? null : { h: 225, s: 35, l: 22 }), hair: { c: { h: 30, s: 35, l: 40 } }, shades: true },
  ];
  const molveno = (G, lt, T) => {
    if (!MOL) buildMolveno();
    const W = G.cols, R = G.rows, u = smooth(0, 10.5, lt);
    const V = scam(W, R, { yaw: lerp(-0.32, 0.3, u), pitch: lerp(-0.06, 0.0, u), dist: lerp(4.7, 4.1, u), F: 150, at: [0.0, 1.35, 0], cy: R * 0.6 });
    const { cam, C } = V, SUN = nrm([0.3, 0.7, 0.65]), Lc = cam.rotN(SUN);
    for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
      const d = V.ray(x, y), dl = len(d), el = d[1] / dl, az = Math.atan2(d[0], -d[2]);
      if (d[1] < -1e-4) {
        const t = -C[1] / d[1], px = C[0] + d[0] * t, pz = C[2] + d[2] * t;
        if (pz > -1.6 && Math.abs(px) < 3.9) {
          const deck = pz > -1.25 && Math.abs(px) < 3.3;
          if (deck) { const pl = (pz * 5.5 % 1 + 1) % 1, gap = pl < 0.08; const g = hash(Math.floor(pz * 5.5), Math.floor(px * 1.2), 64);
            let L_ = gap ? 22 : 44 + g * 10 + fbm(px * 8, pz * 2, 65) * 8;
            for (const P of GROUP) if (Math.hypot(px - P.x - 0.25, pz - P.z + 0.15) < 0.22) L_ *= 0.55;
            G.set(x, y, gap ? "_" : g > 0.5 ? "=" : "-", hsl(26, 35, L_), -t); }
          else G.set(x, y, hash(x, y, 66) > 0.5 ? "\"" : ",", hsl(95, 40, 30 + fbm(px * 4, pz * 4, 67) * 14), -t);
          continue;
        }
      }
      const hB = brenta(az), forest = 0.075 + 0.025 * Math.sin(az * 5) + 0.015 * n2(az * 30, 1, 68);
      if (el < forest) { const n = fbm(az * 80, el * 120, 69); G.set(x, y, n > 0.55 ? "♣" : n > 0.4 ? "%" : "#", hsl(110, 38, 30 + n * 16 + (el > 0 ? el * 100 : 0)), -1e5); continue; }
      if (el < hB) {
        const n = fbm(az * 120, el * 90, 70), slope = (brenta(az + 0.004) - brenta(az - 0.004)) / 0.008;
        const face = fbm(az * 40, el * 25, 71), lit = slope > 0.3 || (Math.abs(slope) <= 0.3 && face > 0.5);
        const scree = el < forest + 0.035 + 0.025 * n2(az * 25, 2, 72) && n > 0.45;
        const strata = Math.abs(((el * 160 + n * 3) % 1 + 1) % 1 - 0.5) < 0.08;
        const l = scree ? 90 : (lit ? 86 : 70) + n * 8 - (hB - el) * 15;
        G.set(x, y, scree ? "%" : strata ? "=" : n > 0.5 ? "#" : "%", scree ? hsl(40, 8, l) : hsl(lit ? 30 : 215, lit ? 16 : 12, clamp(l, 40, 94)), -1e5 - 1);
        continue;
      }
      const k = clamp(el / 0.5);
      let ch = hash(x, y, 73) > 0.5 ? "=" : "+", col = hsl(220, 78, 52 - k * 18);
      const moon = Math.hypot((az + 0.62) * 1, el - 0.34);
      if (moon < 0.018 && Math.hypot(az + 0.627, el - 0.343) > 0.016) { ch = "@"; col = "#f4f6ff"; }
      const cl = fbm(az * 6, el * 9, 74) * smooth(-0.6, -0.95, az) * smooth(0.4, 0.15, el);
      if (cl > 0.3) { ch = cl > 0.45 ? "@" : "%"; col = hsl(0, 0, 96); }
      G.set(x, y, ch, col, -2e5);
    }
    const pts = [...MOL];
    const wave = smooth(4.2, 5.0, lt) * (1 - smooth(7.6, 8.4, lt));
    GROUP.forEach((P, i) => {
      const sway = Math.sin(T * 1.3 + i * 1.1) * 0.02;
      const o = { ...P, pos: [P.x, P.z], hd: Math.PI / 2 + (P.x * -0.04), side: sway + (P.tilt || 0), den: 0.85 };
      if (i === 0 || i === 2 || i === 5) o.hand = (sx, sh, f, r) => (sx === (i === 0 ? -1 : 1) && wave > 0 ? add(sh, [sx * 0.15 + Math.sin(T * 9 + i) * 0.12 * wave, lerp(-0.55, 0.5, wave), 0.1]) : null);
      if (P.bottle) { const prev = o.hand; o.hand = (sx, sh, f, r) => prev(sx, sh, f, r) || (sx === -1 ? add(sh, [0.12, -0.35, 0.2]) : null); }
      if (i === 3) o.hand = (sx, sh) => add(sh, [-sx * 0.12, -0.4, 0.18]);
      const J = person(pts, o, T);
      if (P.bottle) tube(pts, add(J.hands[-1], [0, -0.08, 0.02]), add(J.hands[-1], [0, 0.12, 0.02]), 0.035, 0.035, { h: 200, s: 20, l: 85, glass: 1 }, { dens: 60 });
    });
    drawPts(G, cam, pts, Lc, 0.7, 0.035 * 150);
    // Foto-Blitz in der Mitte
    const fl = clamp(1 - Math.abs(lt - 6.2) / 0.25);
    if (fl > 0) for (let i = 0; i < W * R; i++) if (hash(i, 9, 75) < fl * 0.8) { G.ch[i] = "@"; G.col[i] = "#ffffff"; }
    return { pts };
  };

  // =====================================================================================================
  // Szene Modena: Aperitivo am Holztisch unter der Markise, Espresso Martini und Bier, dann "cin cin"
  // =====================================================================================================
  let MOD = null;
  const buildModena = () => {
    MOD = [];
    box(MOD, [0, 0.75, 0.95], [1.6, 0.03, 0.82], (u, v, p) => ({ h: 28, s: 45, l: 34 + 10 * n2(p[0] * 2, p[2] * 30, 80) + (Math.abs(((p[2] - 0.13) * 3.4) % 1) < 0.03 ? -12 : 0) }), { dens: 60 });
    for (const q of MOD) if (typeof q.c === "function") q.c = q.c(0, 0, q.p);
    const glassBowl = (x, z, fill) => { tube(MOD, [x, 0.78, z], [x, 0.85, z], 0.045, 0.055, { h: 200, s: 10, l: 70, glass: 1 }, { dens: 50 }); for (let i = 0; i < 30; i++) ellipsoid(MOD, [x + (hash(i, 1, 81) - 0.5) * 0.07, 0.8 + hash(i, 2, 81) * 0.04, z + (hash(i, 3, 81) - 0.5) * 0.07], [0.012, 0.009, 0.009], fill, { den: 30000 }); };
    glassBowl(-0.7, 0.78, { h: 35, s: 55, l: 62 }); glassBowl(0.55, 0.86, { h: 35, s: 55, l: 62 });
    tube(MOD, [-0.15, 0.78, 0.86], [-0.15, 0.88, 0.86], 0.06, 0.07, { h: 200, s: 10, l: 70, glass: 1 }, { dens: 50 });
    ellipsoid(MOD, [-0.15, 0.87, 0.86], [0.06, 0.015, 0.06], { h: 45, s: 30, l: 90 }, { den: 9000 });
    box(MOD, [0.3, 0.86, 0.75], [0.07, 0.09, 0.05], { h: 0, s: 0, l: 96 }, { dens: 120 });
    box(MOD, [1.05, 0.79, 0.72], [0.17, 0.012, 0.08], { h: 220, s: 10, l: 12 }, { dens: 120 });
    ellipsoid(MOD, [-1.05, 0.8, 0.66], [0.18, 0.035, 0.07], { h: 205, s: 18, l: 52 }, { den: 4000 });
    tube(MOD, [1.75, 0, 0.2], [1.75, 2.6, 0.2], 0.05, 0.05, { h: 0, s: 0, l: 12 }, { dens: 40 });
    tube(MOD, [-3, 1.08, -0.85], [3, 1.08, -0.85], 0.025, 0.025, { h: 0, s: 0, l: 14 }, { dens: 40 });
  };
  const martini = (pts, base, tilt) => {
    const up = nrm([Math.sin(tilt), Math.cos(tilt), 0]), at = s => add(base, mul(up, s));
    tube(pts, at(-0.12), at(0.0), 0.008, 0.008, { h: 200, s: 10, l: 85, glass: 1 }, { dens: 150 });
    tube(pts, at(0.0), at(0.09), 0.012, 0.08, { h: 20, s: 45, l: 14 }, { dens: 110 });
    ellipsoid(pts, at(0.09), [0.075, 0.012, 0.075], { h: 35, s: 45, l: 72 }, { den: 20000 });
  };
  const beer = (pts, base, tilt) => {
    const up = nrm([Math.sin(tilt), Math.cos(tilt), 0]), at = s => add(base, mul(up, s));
    tube(pts, at(-0.06), at(0.1), 0.045, 0.055, { h: 42, s: 90, l: 55, glass: 1 }, { dens: 110 });
    ellipsoid(pts, at(0.105), [0.055, 0.015, 0.055], { h: 45, s: 30, l: 94 }, { den: 18000 });
  };
  const modena = (G, lt, T) => {
    if (!MOD) buildModena();
    const W = G.cols, R = G.rows, u = smooth(0, 10.5, lt);
    const V = scam(W, R, { yaw: lerp(0.18, -0.14, u), pitch: lerp(0.1, 0.04, u), dist: lerp(2.2, 1.85, u), F: 160, at: [0.05, 1.08, 0.05], cy: R * 0.5 });
    const { cam, C } = V, SUN = nrm([0.35, 0.55, 0.75]), Lc = cam.rotN(SUN);
    for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
      const d = V.ray(x, y);
      let best = 1e9, what = 0, P = null;
      if (d[1] > 1e-4) { const t = (2.45 - C[1]) / d[1]; const pz = C[2] + d[2] * t; if (pz > -1.0 && t < best) { best = t; what = 1; P = [C[0] + d[0] * t, 2.45, pz]; } }
      if (d[2] < -1e-4) { const t = (-4.6 - C[2]) / d[2]; if (t < best) { const py = C[1] + d[1] * t; if (py > 0) { best = t; what = 2; P = [C[0] + d[0] * t, py, -4.6]; } } }
      if (d[1] < -1e-4) { const t = -C[1] / d[1]; if (t < best) { best = t; what = 3; P = [C[0] + d[0] * t, 0, C[2] + d[2] * t]; } }
      if (what === 1) {                                                   // Markise
        const fold = Math.sin(P[0] * 5) * 0.5 + 0.5, edge = P[2] > -1.0 && P[2] < -0.85;
        G.set(x, y, edge ? "▒" : fold > 0.5 ? "=" : "-", hsl(40, 25, edge ? 55 : 42 + fold * 18), -best);
      } else if (what === 2) {                                            // Fassade mit Pfeilern und Schaufenstern
        const px = P[0] + 20, py = P[1], m = ((px % 2.4) + 2.4) % 2.4;
        const pil = m < 0.35, win = !pil && py > 0.25 && py < 2.4 && m > 0.45 && m < 2.3;
        if (win) {
          const wx_ = m - 0.45, mann = [0.35, 0.8, 1.3].some((c_, i) => Math.abs(wx_ - c_ - Math.sin(Math.floor(px / 2.4) + i) * 0.1) < (py > 1.65 ? 0.07 : 0.13) && py > 0.4 && py < 1.85);
          const lit = 74 + 12 * n2(wx_ * 3, py * 3, 82);
          G.set(x, y, mann ? (py > 1.65 ? "o" : "|") : hash(x, y, 83) > 0.5 ? ":" : "-", mann ? hsl(hash(Math.floor(px / 2.4), 0, 84) * 360, 25, 52) : hsl(42, 50, lit), -best);
        } else if (py > 2.55 && py < 2.85 && m > 0.5 && m < 2.2) { G.set(x, y, "▒", hsl(36, 40, 30), -best); }
        else G.set(x, y, pil ? "|" : hash(x, y, 85) > 0.5 ? "=" : "+", pil ? hsl(38, 30, 70) : hsl(28, 60, 50 + n2(px * 2, py * 2, 86) * 8), -best);
      } else if (what === 3) {                                            // Kopfsteinpflaster
        const sx = P[0] * 6, sz = P[2] * 8, cx = Math.floor(sx + (Math.floor(sz) % 2) * 0.5), e = Math.min(Math.abs(sx - cx - 0.5 + (Math.floor(sz) % 2) * 0.5), Math.abs(sz % 1 - 0.5));
        G.set(x, y, e > 0.42 ? "." : "o", hsl(30, 8, 35 + hash(cx, Math.floor(sz), 87) * 14), -best);
      } else G.set(x, y, ":", hsl(40, 20, 50), -1e6);
    }
    const pts = [...MOD];
    // Zeitplan: plaudern, sie nippt, er trinkt, dann anstoßen
    const sipA = smooth(2.2, 3.0, lt) * (1 - smooth(4.4, 5.2, lt)), sipB = smooth(4.4, 5.2, lt) * (1 - smooth(6.4, 7.2, lt));
    const cheers = smooth(7.4, 8.2, lt) * (1 - smooth(9.8, 10.4, lt)), clink = Math.max(0, Math.sin(clamp((lt - 8.1) / 0.5) * Math.PI));
    const HER = [-0.55, 0.05], HIM = [0.6, 0.0];
    const herGlass = add(lerp3([-0.38, 0.95, 0.42], [-0.5, 1.47, 0.15], sipA), mul(sub([-0.06, 1.2, 0.3], [-0.38, 0.95, 0.42]), cheers));
    const himGlass = add(lerp3([0.42, 0.9, 0.4], [0.5, 1.44, 0.13], sipB), mul(sub([0.07 - clink * 0.03, 1.2, 0.3], [0.42, 0.9, 0.4]), cheers));
    person(pts, { pos: HER, hd: Math.PI / 2 + 0.15, sit: 0.48, noLegs: true, k: 0.95, legs: { h: 0, s: 0, l: 30 }, shirt: { h: 0, s: 0, l: 30 },
      shirtFn: p => { const v = hash(Math.floor(p[0] * 40), Math.floor(p[1] * 30), 88); return v > 0.86 ? { h: 40, s: 15, l: 88 } : v > 0.8 ? { h: 30, s: 50, l: 45 } : null; },
      hair: { c: { h: 45, s: 55, l: 66 }, style: "long", len: 0.38, wind: [0.02, 0, 0] }, headOff: [0.02 * sipA, 0, 0],
      hand: (sx, sh, f, r) => (sx === 1 ? add(herGlass, [0, -0.02, 0]) : add(sh, [0.2, -0.38, 0.32])) }, T);
    martini(pts, herGlass, -0.5 * sipA);
    person(pts, { pos: HIM, hd: Math.PI / 2 - 0.1, sit: 0.48, noLegs: true, k: 1.03, legs: { h: 0, s: 0, l: 30 }, shirt: { h: 230, s: 8, l: 30 }, sleeve: "short", chain: true, watch: -1,
      hair: { c: { h: 28, s: 35, l: 32 } }, hand: (sx, sh, f, r) => (sx === -1 ? add(himGlass, [0, -0.02, 0]) : add(sh, [-0.1, -0.4, 0.34])) }, T);
    beer(pts, himGlass, 0.6 * sipB);
    // Hintergrund: Gäste an anderen Tischen
    person(pts, { pos: [-0.2, -2.2], hd: 0.3, sit: 0.48, noLegs: true, den: 0.6, shirt: { h: 40, s: 25, l: 88 }, legs: { h: 0, s: 0, l: 15 }, hair: { c: { h: 0, s: 0, l: 10 }, style: "long", len: 0.25 } }, T);
    person(pts, { pos: [2.4, -2.8], hd: Math.PI, den: 0.6, shirt: { h: 210, s: 25, l: 45 }, legs: { h: 0, s: 0, l: 20 }, hair: { c: { h: 0, s: 0, l: 10 } } }, T);
    person(pts, { pos: [3.0, -3.1], hd: Math.PI * 0.9, den: 0.6, shirt: { h: 0, s: 0, l: 92 }, legs: { h: 220, s: 20, l: 25 }, hair: { c: { h: 30, s: 20, l: 50 } } }, T);
    drawPts(G, cam, pts, Lc, 0.62, 0.035 * 160);
    if (clink > 0.2) {
      const q = cam.project([0.0, 1.34, 0.3]);
      if (q) { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + lt * 2, rr = 3 + clink * 6; G.set(q[0] + Math.cos(a) * rr / 0.6, q[1] + Math.sin(a) * rr * 0.6, i % 2 ? "✦" : "·", "#fff4c2", 1e5); }
        G.text(Math.round(q[0]) - 4, Math.round(q[1]) - 8, "cin cin!", "#fff4c2", 1e5); }
    }
    return { pts };
  };
  const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

  // =====================================================================================================
  // Szene Erice (Trapani): Sturm und Nebel, sie schaut durchs Münzfernrohr – und sieht nur Wolken
  // =====================================================================================================
  let ERI = null;
  const buildErice = () => {
    ERI = [];
    const STK = p => { const v = hash(Math.floor(p[1] * 14), Math.floor(Math.atan2(p[2], p[0]) * 3), 90); return v > 0.55 && p[1] > 0.25 && p[1] < 1.05 ? { h: [0, 210, 50, 320, 120][Math.floor(v * 10) % 5], s: 60, l: v > 0.8 ? 85 : 55 } : { h: 210, s: 5, l: 72, metal: 1 }; };
    const pole = []; tube(pole, [0, 0, 0], [0, 1.15, 0], 0.065, 0.06, { h: 0, s: 0, l: 0 }, { dens: 60 }); for (const q of pole) q.c = STK(q.p); ERI.push(...pole);
    box(ERI, [0, 0.02, 0], [0.22, 0.02, 0.22], { h: 210, s: 5, l: 45, metal: 1 }, { dens: 40 });
    tube(ERI, [-0.9, 0, -1.6], [-0.9, 2.9, -1.6], 0.05, 0.04, { h: 0, s: 0, l: 10 }, { dens: 40 });
    box(ERI, [-0.9, 3.05, -1.6], [0.13, 0.17, 0.13], (u, v, p) => (Math.abs(p[0] + 0.9) < 0.1 || Math.abs(p[2] + 1.6) < 0.1 ? { h: 45, s: 20, l: 80, glass: 1 } : { h: 0, s: 0, l: 10 }), { dens: 60 });
    for (const q of ERI) if (typeof q.c === "function") q.c = q.c(0, 0, q.p);
    for (const yy of [0.55, 0.95]) tube(ERI, [-1.5, yy, -4], [-1.5, yy, 4], 0.022, 0.022, { h: 200, s: 6, l: 40, metal: 1 }, { dens: 40 });
    for (let x = -4; x <= 4; x += 1.1) tube(ERI, [-1.5, 0, x], [-1.5, 1.0, x], 0.025, 0.025, { h: 200, s: 6, l: 40, metal: 1 }, { dens: 40 });
    tube(ERI, [0.9, 0, 0.7], [0.9, 0.55, 0.7], 0.14, 0.14, { h: 40, s: 10, l: 78 }, { dens: 30 });
    ellipsoid(ERI, [0.9, 0.55, 0.7], [0.14, 0.05, 0.14], { h: 40, s: 10, l: 82 }, { den: 900 });
  };
  const scope = (pts, yaw, pitch) => {                                   // Fernrohrkopf (Doppelrohr), dreht sich
    const f = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)], r = nrm(cross(f, [0, 1, 0])), c = [0, 1.3, 0];
    const M = { h: 210, s: 6, l: 74, metal: 1 };
    const tmp = []; ellipsoid(tmp, c, [0.17, 0.13, 0.17], M, { den: 1500 }); pts.push(...tmp);
    for (const sx of [-1, 1]) {
      tube(pts, add(c, mul(r, sx * 0.07)), add(add(c, mul(r, sx * 0.08)), mul(f, 0.32)), 0.055, 0.065, M, { dens: 70 });
      ellipsoid(pts, add(add(c, mul(r, sx * 0.08)), mul(f, 0.33)), [0.06, 0.06, 0.06], { h: 210, s: 30, l: 30, glass: 1 }, { den: 3000, keep: (p, d) => dot(d, f) > 0.3 });
      tube(pts, add(add(c, mul(r, sx * 0.045)), mul(f, -0.15)), add(add(c, mul(r, sx * 0.045)), mul(f, -0.24)), 0.03, 0.035, { h: 0, s: 0, l: 12 }, { dens: 90 });
    }
    return { eye: add(c, mul(f, -0.27)), f, r };
  };
  const erice = (G, lt, T) => {
    if (!ERI) buildErice();
    const W = G.cols, R = G.rows;
    // Phase B: Blick durchs Fernrohr
    const pov = smooth(4.0, 4.9, lt) * (1 - smooth(9.2, 9.9, lt));
    const windDir = [1, 0, 0.15], gust = 0.75 + 0.25 * Math.sin(T * 2.3) + 0.15 * Math.sin(T * 7.1);
    if (pov > 0.999) return binoculars(G, lt, T);
    const phaseC = smooth(9.6, 10.6, lt);
    const zoomIn = smooth(3.4, 4.9, lt), zoomOut = 1 - smooth(9.6, 10.6, lt);
    const zIn = lt < 7 ? zoomIn : 0;
    const V = scam(W, R, { yaw: lerp(lerp(0.45, 0.15, smooth(0, 14, lt)), Math.PI / 2, zIn), pitch: lerp(0.12, 0.05, phaseC) + zIn * 0.05, dist: lerp(lerp(3.3, 3.6, phaseC), 1.7, zIn), F: 160, at: lerp3([0.05, 1.0, 0.1], [0.3, 1.33, 0], zIn), cy: R * 0.52 });
    const { cam, C } = V, SUN = nrm([0.2, 0.9, 0.3]), Lc = cam.rotN(SUN);
    const shake = (hash(Math.floor(T * 20), 1, 91) - 0.5) * 0.6 * gust;
    for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
      const d = V.ray(x + shake, y), dl = len(d), el = d[1] / dl, az = Math.atan2(d[0], -d[2]);
      const fogN = fbm(x * 0.05 - T * 1.6, y * 0.09 + Math.sin(T * 0.7) * 0.4, 92);
      if (d[1] < -1e-4) {
        const t = -C[1] / d[1], px = C[0] + d[0] * t, pz = C[2] + d[2] * t;
        if (px > -1.5) {
          const fog = clamp(1 - Math.exp(-t / 9)) * 0.7 + fogN * 0.15, slab = Math.abs(((px * 1.6) % 1 + 1) % 1 - 0.5) > 0.47 || Math.abs(((pz * 1.6) % 1 + 1) % 1 - 0.5) > 0.47;
          const L_ = slab ? 40 : 58 + hash(Math.floor(px * 1.6), Math.floor(pz * 1.6), 93) * 12;
          G.set(x, y, slab ? "+" : fbm(px * 6, pz * 6, 94) > 0.5 ? "=" : "-", hsl(35, 8, lerp(L_, 80, fog)), -t);
          continue;
        }
      }
      // Bäume im Nebel hinter dem Geländer
      const tr = fbm(az * 4 - T * 0.15, 0, 95) * 0.22 + 0.04 + 0.03 * Math.sin(az * 9 + T * 3 * gust);
      if (el < tr && el > -0.4) { const n = fbm(az * 30 + T * 0.8, el * 30, 96); G.set(x, y, n > 0.55 ? "♣" : n > 0.45 ? "*" : "+", hsl(130, 10, lerp(30 + n * 14, 78, 0.6 + fogN * 0.3)), -1e5); continue; }
      const v = fogN;
      G.set(x, y, v > 0.62 ? "*" : v > 0.5 ? "+" : v > 0.38 ? "-" : ":", hsl(210, 8, 80 + v * 16), -2e5);
    }
    const pts = [...ERI];
    const aim = -Math.PI / 2 + (lt < 7 ? Math.sin(T * 0.8) * 0.25 : 0.3);
    const S = scope(pts, aim, lt < 7 ? -0.05 : 0.05);
    // sie: über das Fernrohr gebeugt (A) bzw. daneben im Wind (C)
    const bend = 1 - phaseC;
    const pos = lerp3([S.eye[0] - S.f[0] * 0.45, 0, S.eye[2] - S.f[2] * 0.45], [0.45, 0, 0.45], phaseC);
    const hd = lerp(Math.atan2(S.f[2], S.f[0]), Math.PI / 2 + 0.6, phaseC);
    const holdHair = smooth(10.8, 11.6, lt) * (1 - smooth(12.8, 13.6, lt));
    person(pts, { pos: [pos[0], pos[2]], hd, k: 0.96, lean: 0.55 * bend - 0.08 * phaseC, side: phaseC * (-0.1 + Math.sin(T * 3) * 0.03 * gust),
      headOff: mul(S.f, 0.05 * bend),
      legs: { h: 208, s: 45, l: 62 }, flare: true, shoes: { h: 0, s: 0, l: 94 },
      shirt: { h: 0, s: 0, l: 60 }, shirtFn: p => ({ h: 0, s: 0, l: 56 + ((Math.floor(p[1] * 40) + Math.floor((p[0] + p[2]) * 25)) % 2) * 8 }),
      hair: { c: { h: 44, s: 55, l: 62 }, style: "long", len: 0.42, n: 18, wind: mul(windDir, 0.9 * gust) }, shades: true, bag: { h: 22, s: 55, l: 32 },
      hand: (sx, sh, f, r) => {
        if (bend > 0.5) return add(add(S.eye, mul(S.r, sx * 0.1)), [0, 0.03, 0]);
        if (sx === -1 && holdHair > 0) return add(sh, add(mul(r, 0.05), [0, lerp(-0.5, 0.42, holdHair), 0.05]));
        if (sx === 1) return [S.eye[0] + 0.05, S.eye[1] - 0.15, S.eye[2] + 0.1];
        return null;
      } }, T);
    drawPts(G, cam, pts, Lc, 0.6, 0.035 * 160);
    // Windstreifen und Blätter
    for (let i = 0; i < 46; i++) {
      const sp = (14 + hash(i, 1, 98) * 22) * gust, L = 3 + Math.floor(hash(i, 2, 98) * 7);
      const x0 = ((hash(i, 3, 98) * (W + 60) + T * sp) % (W + 60)) - 30, y0 = hash(i, 4, 98) * R + Math.sin(T * 2 + i) * 1.5;
      for (let k = 0; k < L; k++) G.set(x0 - k, y0 + k * 0.05, k === 0 ? "~" : "-", `rgba(255,255,255,${0.55 - k / L * 0.45})`, 5e5);
    }
    for (let i = 0; i < 16; i++) { const x0 = ((hash(i, 5, 99) * W + T * (25 + i * 2) * gust) % (W + 10)) - 5, y0 = (hash(i, 6, 99) * R + Math.sin(T * 3 + i) * 6 + T * 2) % R; G.set(x0, y0, i % 3 ? "*" : "°", i % 2 ? "#6f8f3a" : "#a07a3a", 5e5 + 1); }
    if (pov > 0) { const k = pov; for (let i = 0; i < W * R; i++) { const x = i % W, y = (i / W) | 0, rr = Math.hypot((x - W / 2) * 0.6, y - R / 2) / (R * 0.9); if (rr > 1 - k) { G.ch[i] = " "; } } }
    return { pts };
  };
  // Blick durchs Fernrohr: zwei Kreise, nur Wolken, die vorbeirasen, und alles wackelt im Wind
  const binoculars = (G, lt, T) => {
    const W = G.cols, R = G.rows, jx = (n2(T * 6, 1, 100) - 0.5) * 6, jy = (n2(T * 6, 2, 100) - 0.5) * 3;
    const gap = smooth(6.4, 7.0, lt) * (1 - smooth(7.3, 7.9, lt));             // kurz reißt es fast auf – und zu ist es wieder
    for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
      const cx1 = W / 2 - 22 + jx, cx2 = W / 2 + 22 + jx, cy = R / 2 + jy, rr = R * 0.42;
      const d1 = Math.hypot((x - cx1) * 0.6, y - cy), d2 = Math.hypot((x - cx2) * 0.6, y - cy), d = Math.min(d1, d2);
      if (d > rr) { if (d < rr + 0.8) G.set(x, y, "·", "#222833", 0); continue; }
      const v = fbm(x * 0.04 - T * 2.4, y * 0.07 + T * 0.3, 101) + 0.25 * fbm(x * 0.12 - T * 4, y * 0.15, 102);
      const edge = clamp((d - rr * 0.7) / (rr * 0.3));
      const hint = gap * clamp(1 - Math.abs(y - (cy + 6 + Math.sin(x * 0.08) * 2)) / 3) * clamp((v - 0.45) * 3);
      let L_ = 70 + v * 22 - edge * 30;
      const ch = hint > 0.25 ? "~" : v > 0.8 ? "@" : v > 0.65 ? "%" : v > 0.52 ? "#" : v > 0.4 ? "*" : "+";
      G.set(x, y, ch, hint > 0.25 ? hsl(205, 30, 52) : hsl(210, 6, clamp(L_, 20, 96)), 0);
    }
    const tx = "...nur Wolken", x0 = Math.round(W / 2 - tx.length / 2);
    if (lt > 7.8) G.text(x0, R - 5, tx, "#e8ecf4", 10);
    return {};
  };

  const SCENES = { rimini, molveno, modena, erice };

  // =====================================================================================================
  let G2 = null;
  registerDay(22, {
    cols: 160, rows: 90, vary: true,
    caption: "Türchen 22",
    frame(g, T) {
      const W = g.cols, R = g.rows, t = T % LOOP;
      let i = 0; while (i < SEQ.length - 1 && t >= SEQ[i].t0 + SEQ[i].d) i++;
      const seg = SEQ[i], u = (t - seg.t0) / seg.d;
      if (seg.k !== "scene") drawMap(g, mapState(seg, u, T), T);
      else {
        const lt = t - seg.t0, IR = 1.1, open = ease(clamp(lt / IR)), close = ease(clamp((seg.d - lt) / IR));
        const k = Math.min(open, close);
        if (k >= 1) SCENES[seg.s](g, lt, T);
        else {
          const prev = SEQ[i - 1], next = SEQ[(i + 1) % SEQ.length];
          drawMap(g, lt < seg.d / 2 ? mapState(prev, 1, T) : mapState(next, 0, T), T);
          if (!G2) G2 = ASCII.createGrid(W, R);
          G2.clear(); SCENES[seg.s](G2, lt, T);
          const rad = k * Math.hypot(W * 0.3, R * 0.5) * 1.05;
          for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
            const r = Math.hypot((x - W / 2) * 0.6, y - R / 2), id = y * W + x;
            if (r < rad) { g.ch[id] = G2.ch[id]; g.col[id] = G2.col[id]; }
            else if (r < rad + 1.2) { g.ch[id] = "●"; g.col[id] = "#ffe9b0"; }
          }
        }
      }
      // Übergang am Ende der Schleife
      const fade = Math.min(smooth(0, 0.8, t), 1 - smooth(LOOP - 0.8, LOOP, t));
      if (fade < 1) for (let k = 0; k < W * R; k++) if (hash(k, 3, 110) > fade) g.ch[k] = " ";
    },
  });
})();
