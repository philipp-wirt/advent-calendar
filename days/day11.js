// Türchen 11: Schneeflocken-Kaleidoskop. Ein großer Eiskristall wächst Ast für Ast, sechsfach gespiegelt,
// schimmert in allen Eisfarben, zerspringt in kleine Flocken – und ein neuer, anders geformter wächst nach.
(() => {
  const { hash } = ASCII;
  const LOOP = 26, GROW = 13, BREAK = 20.5;

  // Ein Kristall aus Strecken in einem Arm (Winkel 0), der dann 6-mal gedreht wird.
  // Jede Strecke: a, b (Einheiten, Armlänge = 1), t0/t1 (Wachstumszeit), w (Dicke), kind
  function crystal(seed) {
    const R = (i, k = 0) => hash(seed * 31 + i, k, 9);
    const S = [];
    const speed = GROW / 1.15;
    const seg = (a, b, d0, w, kind = "line") => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      S.push({ a, b, t0: 0.4 + d0 * speed / 1.1, t1: 0.4 + (d0 + len) * speed / 1.1, w, kind });
      return d0 + len;
    };
    const rot = (v, ang) => [v[0] * Math.cos(ang) - v[1] * Math.sin(ang), v[0] * Math.sin(ang) + v[1] * Math.cos(ang)];
    // Hauptarm
    seg([0, 0], [1, 0], 0, 2);
    // Mitte: Sechseck-Plättchen
    const hexR = 0.12 + R(1) * 0.1;
    S.push({ hex: true, r: hexR, t0: 0.2, t1: 1.6, kind: "plate" });
    if (R(2) > 0.4) S.push({ hex: true, r: hexR * 1.9, t0: 1.2, t1: 3, kind: "plate" });
    // Seitenäste: symmetrisch zu beiden Seiten in 60°
    const n = 2 + Math.floor(R(3) * 3);
    for (let k = 0; k < n; k++) {
      const p = 0.22 + (k + R(10 + k) * 0.5) / n * 0.68;
      const L = (1 - p) * (0.35 + R(20 + k) * 0.55);
      for (const s of [1, -1]) {
        const dir = rot([1, 0], s * Math.PI / 3), b = [p + dir[0] * L, dir[1] * L];
        const d1 = seg([p, 0], b, p, 1);
        // Zweige an den Seitenästen, parallel zum Hauptarm
        if (L > 0.18) {
          const m = 1 + Math.floor(R(30 + k) * 1.5);
          for (let j = 1; j <= m; j++) {
            const q = j / (m + 1), base = [p + dir[0] * L * q, dir[1] * L * q], L2 = L * (0.25 + R(40 + k * 3 + j) * 0.3);
            seg(base, [base[0] + L2, base[1]], p + L * q, 0);
            const d2 = rot(dir, s * Math.PI / 3);
            if (R(50 + k + j) > 0.75) seg(base, [base[0] + d2[0] * L2 * 0.8, base[1] + d2[1] * L2 * 0.8], p + L * q, 0);
          }
        }
        if (R(60 + k) > 0.75) S.push({ star: b, r: 0.04 + R(70 + k) * 0.04, t0: S[S.length - 1].t1, t1: S[S.length - 1].t1 + 1, kind: "tip" });
        void d1;
      }
    }
    // Spitze des Hauptarms: kleiner Stern oder Plättchen
    S.push({ star: [1, 0], r: 0.07 + R(80) * 0.06, t0: GROW - 1, t1: GROW, kind: "tip" });
    return { S, hue: 190 + R(90) * 70, spin: R(91) > 0.5 ? 1 : -1 };
  }
  const cache = new Map();
  const getC = s => { if (!cache.has(s)) { if (cache.size > 4) cache.clear(); cache.set(s, crystal(s)); } return cache.get(s); };

  // Zeichen nach Richtung (auf dem Bildschirm), damit Linien wie gezeichnet aussehen
  const dirChar = (dx, dy) => {
    let a = Math.atan2(-dy, dx * 0.6) * 180 / Math.PI; if (a < 0) a += 180;
    return a < 22 || a >= 158 ? "-" : a < 68 ? "/" : a < 112 ? "|" : "\\";
  };

  registerDay(11, {
    cols: 150, rows: 86, vary: true,
    caption: "Türchen 11",
    frame(g, T) {
      const { clamp, ease, stars } = ASCII, { hsl } = ASCII.S3;
      const W = g.cols, Rr = g.rows, t = T % LOOP, round = Math.floor(T / LOOP);
      const cx = W / 2, cy = Rr / 2, SZ = 36;                          // Armlänge in Zeilen

      // Hintergrund: tiefes Blau mit leisem Farbschleier, Sterne, kleine bunte Flocken
      for (let i = 0; i < 520; i++) {
        const x = hash(i, 1, 3) * W, y = hash(i, 2, 3) * Rr, d = Math.hypot((x - cx) * 0.6, y - cy) / 50;
        const tw = 0.5 + 0.5 * Math.sin(T * (0.5 + hash(i, 4, 3)) + i);
        g.set(x, y, tw > 0.8 ? ":" : ".", hsl(220 + 60 * Math.sin(T * 0.1 + d * 3), 50, 10 + tw * 10 * (1 - Math.min(1, d))), -100);
      }
      stars(g, T, 80, 11);
      for (let i = 0; i < 60; i++) {
        const sp = 1.5 + hash(i, 5, 4) * 2.5, y = (hash(i, 6, 4) * (Rr + 8) + T * sp) % (Rr + 8) - 4;
        const x = (hash(i, 7, 4) * W + Math.sin(T * 0.6 + i) * 3) % W;
        g.set(x, y, hash(i, 8, 4) > 0.7 ? "*" : "+", hsl(180 + hash(i, 9, 4) * 140, 70, 70), -50);
      }

      const C = getC(round), ang0 = 0;                                   // nicht drehen: so bleiben die Linien sauber
      const brk = clamp((t - BREAK) / 4);                                // 0..1: Zerspringen
      const shimmer = t > GROW ? 1 : 0;
      const ripple = (r) => 0.5 + 0.5 * Math.sin(r * 9 - T * 3);
      const put = (X, Y, ch, r, w, z, extra = 0) => {
        // Farbe: Eisfarben, die mit dem Abstand zur Mitte und mit der Zeit durch den Farbkreis wandern
        const hue = (C.hue + 55 * Math.sin(r * 3.5 - T * 0.7) + extra + 360) % 360, rp = ripple(r);
        const l = (58 + w * 9 + rp * 16 * (0.4 + shimmer * 0.6)) * (1 - brk * 0.7);
        if (brk > 0.4 && hash(Math.round(X), Math.round(Y), Math.floor(T * 8)) < brk - 0.3) return;
        g.set(X, Y, ch, hsl(hue, 75 - w * 15, Math.min(96, l)), 10 + w);
      };
      // Alle Strecken 6-mal gedreht und gespiegelt zeichnen
      for (let k = 0; k < 6; k++) {
        const A = ang0 + k * Math.PI / 3, ca = Math.cos(A), sa = Math.sin(A);
        const rotp = p => [p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca];
        // Splitter: jedes Stück fliegt als Ganzes von der Mitte weg und dreht sich dabei etwas
        let off = [0, 0];
        const kick = (mid, seed) => {
          if (brk <= 0) { off = [0, 0]; return; }
          const m = rotp(mid), r = Math.hypot(m[0], m[1]) + 0.05, f = brk * brk * (0.25 + hash(seed, k, 5) * 0.8);
          off = [m[0] / r * f, m[1] / r * f - brk * brk * 0.4];
        };
        const tr = p => { const q = rotp(p); return [cx + (q[0] + off[0]) * SZ / 0.6, cy - (q[1] + off[1]) * SZ]; };
        for (const s of C.S) {
          const prog = clamp((t - s.t0) / Math.max(0.01, s.t1 - s.t0));
          if (prog <= 0) continue;
          if (brk >= 1) continue;
          const si = C.S.indexOf(s);
          if (s.hex) {                                                   // Sechseck-Plättchen in der Mitte
            if (k > 0) continue;
            off = [0, 0];
            for (let j = 0; j < 6; j++) {
              const a1 = ang0 + j * Math.PI / 3 + Math.PI / 6, a2 = a1 + Math.PI / 3, rr = s.r * ease(prog);
              const p1 = tr([Math.cos(a1 - ang0) * rr, Math.sin(a1 - ang0) * rr]), p2 = tr([Math.cos(a2 - ang0) * rr, Math.sin(a2 - ang0) * rr]);
              const n = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 1.4) + 1;
              for (let i = 0; i <= n; i++) put(p1[0] + (p2[0] - p1[0]) * i / n, p1[1] + (p2[1] - p1[1]) * i / n, dirChar(p2[0] - p1[0], p2[1] - p1[1]), rr, 1, 12, 40);
            }
            continue;
          }
          if (s.star) {                                                  // kleiner Stern an einer Spitze
            const [x, y] = tr(s.star), rr = s.r * ease(prog) * SZ;
            for (const m of [1, -1]) {
              kick([s.star[0], s.star[1] * m], si * 2 + (m > 0 ? 0 : 1));
              const [xm, ym] = tr([s.star[0], s.star[1] * m]);
              put(xm, ym, "*", 0.9, 2, 14, 60);
              for (let j = 0; j < 6; j++) {
                const a = j * Math.PI / 3 + A, ex = Math.cos(a) * rr, ey = Math.sin(a) * rr;
                for (let q = 1; q <= rr; q++) put(xm + Math.cos(a) * q / 0.6, ym - Math.sin(a) * q, dirChar(Math.cos(a), -Math.sin(a)), 0.9, 1, 13, 60);
                void ex; void ey;
              }
            }
            void x; void y;
            continue;
          }
          for (const m of [1, -1]) {                                     // Strecke und ihr Spiegelbild
            if (m < 0 && Math.abs(s.a[1]) < 1e-6 && Math.abs(s.b[1]) < 1e-6) continue;
            const a = [s.a[0], s.a[1] * m], b = [s.a[0] + (s.b[0] - s.a[0]) * prog, (s.a[1] + (s.b[1] - s.a[1]) * prog) * m];
            kick([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], si * 2 + (m > 0 ? 0 : 1));
            const p1 = tr(a), p2 = tr(b), dx = p2[0] - p1[0], dy = p2[1] - p1[1];
            const n = Math.ceil(Math.hypot(dx, dy) * 1.5) + 1, ch = dirChar(dx, dy);
            const nx = -dy / (Math.hypot(dx, dy) || 1), ny = dx / (Math.hypot(dx, dy) || 1);
            for (let i = 0; i <= n; i++) {
              const x = p1[0] + dx * i / n, y = p1[1] + dy * i / n, r = Math.hypot(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n);
              put(x, y, ch, r, s.w, 11);
              if (s.w >= 2) { put(x + nx * 1.2, y + ny * 0.7, ch, r, 0, 10, 25); put(x - nx * 1.2, y - ny * 0.7, ch, r, 0, 10, -25); }
            }
            // Wachstumsspitze funkelt
            if (prog < 1) g.set(p2[0], p2[1], "*", "#ffffff", 20);
          }
        }
        // Lichtfunken, die die Arme entlanglaufen
        off = [0, 0];
        if (t > 2 && brk <= 0) for (let j = 0; j < 3; j++) {
          const u = ((T * 0.25 + j / 3 + k * 0.13) % 1) * Math.min(1, t / GROW);
          const [x, y] = tr([u, 0]);
          g.set(x, y, "*", `rgba(255,255,255,${0.6 + 0.4 * Math.sin(T * 8 + j)})`, 25);
        }
      }
      // Glanz in der Mitte
      const core = 0.5 + 0.5 * Math.sin(T * 2);
      if (brk < 1) g.set(cx, cy, "@", hsl((C.hue + T * 12) % 360, 60, 80 + core * 15), 30);
    },
  });
})();
