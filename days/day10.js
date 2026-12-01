// Türchen 10: Eine Rose aus leuchtenden Teilchen. Die Teilchen fliegen herbei, bilden die Blüte,
// die Rose dreht sich und glitzert – dann trägt der Wind sie davon und sie entsteht von Neuem.
(() => {
  const { S3, hash } = ASCII;
  const LOOP = 20;
  const P = [];                                           // {p:[x,y,z] Ziel, from, t0, hue, l, kind}

  // ----- Blüte: bekannte Rosen-Formel (Blätter als Spirale um die Mitte) -----
  // u in [0,1] = von der Mitte zum Rand eines Blütenblatts, th = Winkel entlang der Spirale
  const SC = 1.0;
  const rose = (th, u) => {
    const phi = (Math.PI / 2) * Math.exp(-th / (8 * Math.PI));
    const Xf = 1 - Math.pow(1 - ((3.6 * th) % (2 * Math.PI)) / Math.PI, 4) / 2 + Math.sin(15 * th) / 150;
    const y = 2 * Math.pow(u * u - u, 2) * Math.sin(phi);
    const r = Xf * (u * Math.sin(phi) + y * Math.cos(phi)), h = Xf * (u * Math.cos(phi) - y * Math.sin(phi));
    return [r * Math.sin(th) * SC, h * SC - 0.5, r * Math.cos(th) * SC];
  };
  for (let th = 4 * Math.PI; th <= 24 * Math.PI; th += 0.034) {
    for (let u = 0.03; u <= 1; u += 0.05) {
      if (hash(Math.round(th * 100), Math.round(u * 100), 3) > 0.75) continue;   // nicht zu dicht
      const p = rose(th, u), a = rose(th + 0.01, u), b = rose(th, Math.min(1, u + 0.01));
      const n = S3.nrm(S3.cross([a[0] - p[0], a[1] - p[1], a[2] - p[2]], [b[0] - p[0], b[1] - p[1], b[2] - p[2]]));
      const inner = (th - 4 * Math.PI) / (20 * Math.PI);           // 1 = innen, 0 = äußere Blätter
      P.push({ p, n, k: 1 - inner, edge: u > 0.9, hue: 352 - inner * 10, l: 52 - inner * 20 + (u > 0.9 ? 14 : 0), kind: "petal" });
    }
  }
  // ----- Stiel und zwei Blätter -----
  const stem = s => [Math.sin(s * 2.2) * 0.06, -0.5 - s * 1.35, Math.cos(s * 1.7) * 0.03 - 0.03];
  for (let i = 0; i < 700; i++) {
    const s = i / 700, c = stem(s), a = hash(i, 1, 9) * 6.28, rr = 0.025;
    P.push({ p: [c[0] + Math.cos(a) * rr, c[1], c[2] + Math.sin(a) * rr], k: 1 + s * 0.3, hue: 120, l: 30 + hash(i, 2, 9) * 15, kind: "stem" });
  }
  for (const [s0, dir] of [[0.35, 1], [0.6, -1]]) {
    const b = stem(s0);
    for (let i = 0; i < 650; i++) {
      const u = hash(i, 3, s0 * 10), v = (hash(i, 4, s0 * 10) - 0.5) * 2;
      const w = Math.sin(u * Math.PI) * 0.13;                       // Blattform
      const x = b[0] + dir * u * 0.42, y = b[1] + u * 0.22 - u * u * 0.18 + Math.abs(v) * w * 0.15, z = b[2] + v * w;
      P.push({ p: [x, y, z], k: 1.1 + s0 * 0.3, hue: 110 + hash(i, 5, 9) * 25, l: Math.abs(v) < 0.1 ? 55 : 32 + hash(i, 6, 9) * 14, kind: "leaf" });
    }
  }
  // Startpunkte: weit draußen auf einer Spirale, Startzeit nach "innen zuerst"
  P.forEach((q, i) => {
    const a = hash(i, 7, 1) * 6.28, rr = 2.5 + hash(i, 8, 1) * 2;
    q.from = [Math.cos(a) * rr, (hash(i, 9, 1) - 0.5) * 3, Math.sin(a) * rr];
    q.t0 = 0.2 + Math.min(q.k, 1.4) * 3.2 + hash(i, 10, 1) * 0.8;
    q.tw = hash(i, 11, 1) * 6.28;
    q.tOut = 13 + (1 - Math.min(q.k, 1)) * 2 + q.p[0] * 0.8 + hash(i, 12, 1) * 1.2;   // Wind von links bläst die Teilchen weg
  });

  registerDay(10, {
    cols: 140, rows: 84,
    caption: "Türchen 10",
    frame(g, T) {
      const { clamp, ease, stars } = ASCII;
      const W = g.cols, R = g.rows, t = T % LOOP;
      stars(g, T, 120, 10);
      const cam = S3.camera({ yaw: T * 0.35, pitch: 0.5, dist: 6, F: 300, cx: W / 2, cy: R * 0.48, at: [0, -0.65, 0] });
      const COL = S3.hsl, L = S3.nrm([-0.4, 0.6, 0.7]);
      for (const q of P) {
        const kIn = clamp((t - q.t0) / 1.6);
        if (kIn <= 0) continue;
        const e = ease(kIn), sw = (1 - e) * 2.2;                     // Teilchen fliegen auf einer Spirale herein
        const ca = Math.cos(sw), sa = Math.sin(sw);
        let x = q.from[0] + (q.p[0] - q.from[0]) * e, y = q.from[1] + (q.p[1] - q.from[1]) * e, z = q.from[2] + (q.p[2] - q.from[2]) * e;
        [x, z] = [x * ca - z * sa, x * sa + z * ca];
        let alpha = 1;
        const kOut = clamp((t - q.tOut) / 3);
        if (kOut > 0) {                                              // vom Wind davongetragen
          const w = kOut * kOut;
          x += w * 3.5 + Math.sin(q.tw + t * 3) * w * 0.4; y += w * (0.8 + Math.sin(q.tw) * 0.6); z += Math.cos(q.tw + t * 2) * w * 0.5;
          alpha = 1 - kOut;
        }
        const s = cam.project([x, y, z]); if (!s) continue;
        const flying = kIn < 1 || kOut > 0;
        const tw = 0.5 + 0.5 * Math.sin(T * 4 + q.tw * 3);
        const depth = clamp((s[2] + 7) / 2.2);                        // vorne heller
        const lit = q.n ? Math.max(0.15, S3.light(cam.rotN(q.n), L, true)) : 0.6;
        const l = Math.min(94, q.l * (0.35 + 0.95 * lit) * (0.8 + 0.3 * depth) + (flying ? 18 : 0) + (tw > 0.98 ? 30 : 0));
        const ch = tw > 0.98 ? "*" : flying ? "·" : q.edge || lit > 0.75 ? "●" : lit > 0.45 ? "•" : lit > 0.25 ? ":" : "·";
        g.set(s[0], s[1], ch, alpha < 1 ? `hsla(${q.hue},80%,${l}%,${alpha.toFixed(2)})` : COL(q.hue, q.kind === "petal" ? 80 : 55, l), s[2]);
      }
      // Glitzerstaub, der um die Rose schwebt
      for (let i = 0; i < 70; i++) {
        const a = hash(i, 1, 5) * 6.28 + T * (0.2 + hash(i, 2, 5) * 0.3), rr = 0.6 + hash(i, 3, 5) * 0.9;
        const y = ((hash(i, 4, 5) * 3 + T * 0.15) % 3) - 1.9;
        const s = cam.project([Math.cos(a) * rr, y, Math.sin(a) * rr]); if (!s) continue;
        const tw = 0.5 + 0.5 * Math.sin(T * 3 + i);
        g.set(s[0], s[1], tw > 0.85 ? "*" : "·", `rgba(255,${180 + Math.round(tw * 60)},${200 + Math.round(tw * 40)},${0.2 + tw * 0.5})`, s[2] - 0.5);
      }
    },
  });
})();
