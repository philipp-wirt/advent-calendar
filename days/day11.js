// Türchen 11: Sternegucken. Die beiden liegen auf einer Decke in der Wiese, die Kamera steigt auf und schwenkt
// in den Himmel. Zwischen hunderten Sternen ziehen sich nach und nach Linien: erst das Datum 11.11., dann das
// Sternbild Zwillinge. Zum Schluss leuchtet TWINS auf.
(() => {
  const { hash } = ASCII;
  const LOOP = 46;
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const n2 = (x, y, sd) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi, sd), b = hash(xi + 1, yi, sd), c = hash(xi, yi + 1, sd), d = hash(xi + 1, yi + 1, sd); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, sd) => 0.5 * n2(x, y, sd) + 0.3 * n2(x * 2.1, y * 2.1, sd + 1) + 0.2 * n2(x * 4.3, y * 4.3, sd + 2);
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
  const nrm = v => mul(v, 1 / (len(v) || 1));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  const W = 160, R = 90, F = 80, CX = W / 2, CY = R / 2;
  // Kamera: Position + Blickrichtung (yc = Himmelsrichtung, p = Neigung nach oben)
  const basis = (yc, p) => {
    const fwd = [-Math.sin(yc) * Math.cos(p), Math.sin(p), -Math.cos(yc) * Math.cos(p)], right = [Math.cos(yc), 0, -Math.sin(yc)];
    return { fwd, right, up: cross(right, fwd) };
  };
  const camPath = t => {
    const s = smooth(5, 15.5, t), p = lerp(-1.08, 1.3, smooth(6.5, 16.5, t));
    const yc = lerp(0.4, 0, s), r = lerp(1.25, 1.0, s), h = lerp(2.5, 3.0, s);
    return { E: [Math.sin(yc) * r, h, -0.15 + Math.cos(yc) * r], F: lerp(118, F, smooth(5, 15, t)), ...basis(yc, p) };
  };
  const FIN = basis(0, 1.3);
  const dirAt = (x, y) => nrm(add(FIN.fwd, add(mul(FIN.right, (x - CX) / F), mul(FIN.up, (CY - y) / (0.6 * F)))));

  // ---------- Sterne ----------
  const STARS = [];
  let seed = 1;
  const rnd = () => hash(seed++, 7, 111);
  const starProps = (b) => ({ b, hue: rnd() < 0.3 ? 40 : rnd() < 0.5 ? 210 : 0, sat: 30 + rnd() * 40, ph: rnd() * 7, rate: 1.5 + rnd() * 3 });
  const bright = () => { const r = rnd(); return r < 0.55 ? 0.15 + rnd() * 0.25 : r < 0.85 ? 0.4 + rnd() * 0.25 : r < 0.95 ? 0.65 + rnd() * 0.2 : 0.85 + rnd() * 0.15; };
  for (let i = 0; i < 700; i++) {                                     // über den ganzen Himmel
    const z = rnd(), a = rnd() * Math.PI * 2, rr = Math.sqrt(1 - z * z);
    STARS.push({ d: [Math.cos(a) * rr, z, Math.sin(a) * rr], ...starProps(bright()) });
  }
  for (let i = 0; i < 700; i++) STARS.push({ d: dirAt(-6 + rnd() * (W + 12), -6 + rnd() * (R + 12)), ...starProps(bright()) });   // dicht im Zielausschnitt

  // Datum 11.11. als Sternfigur (Bildschirmkoordinaten im Endbild)
  const NODES = [], EDGES = [];
  const node = (x, y, b = 0.8) => { NODES.push({ x, y, d: dirAt(x, y), ...starProps(b), lit: 1e9 }); return NODES.length - 1; };
  const DATE = [];                                                       // [a, b] oder ["ring", i]
  const one = x => { const f = node(x - 5, 11), a = node(x, 5, 0.9), b = node(x, 24, 0.85); DATE.push([f, a], [a, b]); };
  const dot_ = x => { const i = node(x, 24, 0.95); DATE.push(["ring", i]); };
  one(54); one(68); dot_(76); one(88); one(102); dot_(110);
  // Zwillinge nach der Sternkarte (Bildpixel -> Bildschirm)
  const GP = { A: [823, 108], B: [549, 161], C: [700, 218], D: [598, 291], E: [529, 308], Fh: [468, 271], G: [469, 381], H: [628, 462], I: [637, 630],
    J: [930, 633], K: [873, 743], L: [880, 374], M: [1027, 447], N: [1117, 430], O: [1159, 418], P: [987, 521] };
  const gs = 42 / 635, GI = {};
  for (const k in GP) GI[k] = node(80 + (GP[k][0] - 813) * gs / 0.6, 30 + (GP[k][1] - 108) * gs, 0.62 + hash(k.charCodeAt(0), 3, 5) * 0.3);
  const GEM = ["B-C", "A-C", "C-D", "D-E", "E-Fh", "E-G", "E-H", "H-I", "I-K", "H-J", "C-L", "L-P", "L-M", "M-N", "N-O"].map(s => s.split("-").map(k => GI[k]));
  // Zeitplan der Linien
  const T_DATE = 19, T_GEM = 27.3, T_TWINS = 37.6;
  const STROKES = [];
  DATE.forEach((e, i) => STROKES.push({ e, t0: T_DATE + i * 0.62, dur: 0.55 }));
  GEM.forEach((e, i) => STROKES.push({ e, t0: T_GEM + i * 0.6, dur: 0.55 }));
  for (const s of STROKES) for (const n of (s.e[0] === "ring" ? [s.e[1]] : s.e)) NODES[n].lit = Math.min(NODES[n].lit, s.t0);

  // ---------- Szene am Boden ----------
  const LANT = [0.95, 0, -1.25];
  const skyline = az => 0.03 + 0.025 * fbm(az * 2.5 + 10, 1, 31) + 0.05 * Math.pow(Math.max(0, 1 - Math.abs(((az * 38) % 1 + 1) % 1 - 0.5) * 2 * (1.2 + hash(Math.floor(az * 38), 2, 32))), 1.5) * (fbm(az * 4, 2, 33) > 0.45 ? 1 : 0.2);
  const MW = nrm([0.55, 0.35, 0.75]);                                    // Milchstraße als Band

  let banner = null;

  registerDay(11, {
    cols: W, rows: R,
    caption: "Türchen 11 · TWINS",
    frame(g, T) {
      const { clamp } = ASCII, { hsl, tube, ellipsoid } = ASCII.S3;
      const t = T % LOOP;
      const { E, fwd, right, up, F: FC } = camPath(t);
      const rayOf = (x, y) => add(fwd, add(mul(right, (x - CX) / FC), mul(up, (CY - y) / (0.6 * FC))));
      const project = p => { const d = sub(p, E), Z = dot(d, fwd); if (Z < 0.15) return null; return [CX + FC * dot(d, right) / Z, CY - FC * dot(d, up) / Z * 0.6, -Z]; };
      const projDir = d => { const Z = dot(d, fwd); if (Z < 0.05) return null; return [CX + FC * dot(d, right) / Z, CY - FC * dot(d, up) / Z * 0.6]; };
      const MOON = nrm([-0.5, 0.7, -0.4]);

      // Himmel, Baumreihe und Wiese pro Zelle
      for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
        const d = rayOf(x, y), dn = len(d), u = mul(d, 1 / dn), el = Math.asin(u[1]), az = Math.atan2(u[0], -u[2]);
        if (u[1] < -0.003) {
          const tt = -E[1] / d[1], wx = E[0] + d[0] * tt, wz = E[2] + d[2] * tt, dist = Math.hypot(wx, wz);
          if (dist < 40) {
            const lg = 1.4 / (1 + Math.pow(Math.hypot(wx - LANT[0], wz - LANT[2]) * 1.6, 2));
            const fog = clamp(dist / 40);
            if (Math.abs(wx) < 0.8 && wz > -1.35 && wz < 1.0) {           // karierte Decke
              const fx = ((wx + 0.8) * 3.5) % 1, fz = ((wz + 1.35) * 3.5) % 1, lx = fx < 0.12, lz = fz < 0.12, dk = (fx > 0.45 && fx < 0.6) || (fz > 0.45 && fz < 0.6);
              const edge = Math.abs(wx) > 0.75 || wz < -1.3 || wz > 0.95;
              const m = 0.6 + lg * 0.55;
              G(x, y, edge ? "≈" : lx || lz ? "+" : dk ? "▒" : "░", lx || lz ? hsl(42, 40, 44 * m) : hsl(356, 60, (dk ? 18 : 28) * m), -tt);
            } else {
              const n = fbm(wx * 3, wz * 3, 21), blade = hash(x, y, 22);
              const l = (9 + n * 12) * (1 - fog * 0.6) + lg * 22;
              G(x, y, blade > 0.66 ? "'" : blade > 0.33 ? "," : n > 0.5 ? "\"" : ".", hsl(lerp(140, 40, clamp(lg)), 30, l), -tt);
            }
            continue;
          }
        }
        if (el < skyline(az)) { G(x, y, hash(x, y, 23) > 0.5 ? "▓" : "█", hsl(200, 25, 5 + fbm(az * 40, el * 60, 24) * 3), -1e5); continue; }
        // Himmel: Verlauf zum Horizont, Milchstraße
        const glow = Math.exp(-Math.max(0, el) * 5);
        const mb = Math.exp(-Math.pow(dot(u, MW) / 0.16, 2)), mn = fbm(az * 6 + 3, el * 9, 25) * mb;
        if (mn > 0.32) { G(x, y, mn > 0.5 ? ":" : hash(x, y, 26) > 0.5 ? "." : "·", hsl(225, 30, 14 + mn * 26), -2e5); continue; }
        if (glow > 0.35 && hash(x, y, 27) < glow * 0.5) { G(x, y, ".", hsl(220, 40, 8 + glow * 12), -2e5); continue; }
        G(x, y, " ", null, -3e5);
      }
      function G(x, y, ch, col, z) { g.set(x, y, ch, col, z); }

      // Sterne
      const starGlyph = b => b > 0.84 ? "*" : b > 0.62 ? "+" : b > 0.38 ? "·" : ".";
      const drawStar = (s, extra) => {
        const q = projDir(s.d); if (!q) return null;
        const tw = 0.8 + 0.2 * Math.sin(T * s.rate + s.ph), b = s.b * tw;
        if (!extra) g.set(q[0], q[1], starGlyph(b), hsl(s.hue, s.sat * 0.5, 55 + b * 45), -1.5e5);
        return q;
      };
      for (const s of STARS) drawStar(s);
      // Sternschnuppe
      const sh = (t - 17) / 0.9;
      if (sh > 0 && sh < 1) for (let k = 0; k < 9; k++) { const kk = sh - k * 0.025; if (kk < 0) break; g.set(20 + kk * 50 / 0.6 * 0.6, 12 + kk * 14, k ? "·" : "*", `rgba(230,240,255,${1 - k / 9})`, -1.4e5); }

      // Linien (nur in der Endeinstellung, dort steht die Kamera still)
      const gold = (a, l = 70) => `hsla(48,95%,${l}%,${a})`;
      const fade = 1 - smooth(LOOP - 2.5, LOOP - 0.6, t);
      const pulse = 0.85 + 0.15 * Math.sin(T * 2.2);
      const nodePos = NODES.map(n => projDir(n.d));
      for (const s of STROKES) {
        const k = clamp((t - s.t0) / s.dur); if (k <= 0) continue;
        if (s.e[0] === "ring") {
          const [cx, cy] = nodePos[s.e[1]];
          for (let a = 0; a < k * Math.PI * 2; a += 0.12) g.set(cx + Math.cos(a) * 3.2, cy + Math.sin(a) * 1.9, "·", gold(fade * pulse), -1.2e5);
          continue;
        }
        const [p0, p1] = [nodePos[s.e[0]], nodePos[s.e[1]]];
        const dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy), ang = Math.atan2(dy, dx * 0.6) * 180 / Math.PI, aa = Math.abs(ang);
        const ch = aa < 22 || aa > 158 ? "-" : aa > 68 && aa < 112 ? "|" : (ang > 0) === (aa < 90) ? "\\" : "/";
        const n = Math.ceil(L * 1.3);
        for (let i = 0; i <= n * k; i++) {
          const f = i / n, px = p0[0] + dx * f, py = p0[1] + dy * f;
          if (Math.hypot((px - p0[0]) * 0.6, py - p0[1]) < 1.1 || Math.hypot((px - p1[0]) * 0.6, py - p1[1]) < 1.1) continue;
          g.set(px, py, ch, gold(fade * pulse), -1.2e5);
        }
        if (k < 1) { const px = p0[0] + dx * k, py = p0[1] + dy * k; g.set(px, py, "*", `rgba(255,255,230,${fade})`, -1.1e5); }
      }
      // Knotensterne: erst unauffällig, beim Verbinden golden
      NODES.forEach((n, i) => {
        const q = nodePos[i]; if (!q) return;
        const on = smooth(n.lit, n.lit + 0.5, t) * fade;
        const tw = 0.8 + 0.2 * Math.sin(T * n.rate + n.ph), b = n.b * tw;
        if (on < 0.05) { g.set(q[0], q[1], starGlyph(b), hsl(n.hue, n.sat * 0.5, 45 + b * 50), -1.15e5); return; }
        g.set(q[0], q[1], "●", hsl(42, 95, 52 + 18 * on * pulse), -1e5);
        for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.set(q[0] + ox, q[1] + oy, "·", gold(on * 0.7, 70), -1.05e5);
      });
      // TWINS aus Sternenstaub
      if (t > T_TWINS) {
        banner = banner || ASCII.banner("TWINS", 12, "bold 64px Georgia, serif");
        const k = smooth(T_TWINS, T_TWINS + 2.5, t) * fade, ox = Math.round(CX - banner.cols / 2), oy = 77;
        for (const [q, r, v] of banner.cells) {
          if (v < 0.3 || hash(q, r, 41) > k * 1.2) continue;
          const tw = 0.7 + 0.3 * Math.sin(T * 3 + q * 0.7 + r);
          g.set(ox + q, oy + r, v > 0.5 ? "*" : "+", `hsla(${45 + (hash(q, r, 42) - 0.5) * 20},95%,${70 + tw * 22}%,${k})`, -1.1e5);
        }
      }

      // ---------- die beiden auf der Decke + Laterne ----------
      if (fwd[1] < 0.95) {
        const pts = [];
        const BL = { h: 45, s: 70, l: 70 }, SKIN = { h: 25, s: 40, l: 70 };
        const lying = (cx, o) => {
          const hip = [cx, 0.13, 0.05], chest = [cx, 0.15, -0.46], head = [cx, 0.15, -0.8];
          tube(pts, hip, chest, 0.15, 0.17, o.top, { dens: 30 });
          ellipsoid(pts, add(chest, [0, -0.01, 0.02]), [0.2, 0.1, 0.12], o.top, { den: 1800 });
          for (const sx of [-1, 1]) {
            const hp = [cx + sx * 0.09, 0.12, 0.08];
            const up_ = o.knee === sx;
            const knee = up_ ? [cx + sx * 0.12, 0.42, 0.36] : [cx + sx * 0.11, 0.11, 0.5], foot = up_ ? [cx + sx * 0.14, 0.07, 0.66] : [cx + sx * 0.12, 0.09, 0.92];
            tube(pts, hp, knee, 0.08, 0.065, o.legs, { dens: 30 }); tube(pts, knee, foot, 0.06, 0.05, o.legs, { dens: 30 });
            ellipsoid(pts, add(foot, up_ ? [0, -0.02, 0.06] : [0, 0.06, 0.02]), up_ ? [0.05, 0.04, 0.11] : [0.05, 0.1, 0.05], { h: 0, s: 0, l: 90 }, { den: 2400 });
          }
          for (const sx of [-1, 1]) {
            const shd = [cx + sx * 0.2, 0.15, -0.46];
            let hand = sx === o.inner ? [cx + sx * 0.3 + (0 - (cx + sx * 0.3)), 0.1, -0.12] : [cx + sx * 0.3, 0.08, 0.02];
            if (o.point && sx !== o.inner) hand = add(mul(hand, 1 - o.point), mul([cx + sx * 0.12, 0.66, -0.66], o.point));
            const elb = sx === o.inner ? [cx + sx * 0.27, 0.08, -0.25] : o.point ? add(mul([cx + sx * 0.3, 0.09, -0.22], 1 - o.point), mul([cx + sx * 0.22, 0.38, -0.56], o.point)) : [cx + sx * 0.3, 0.09, -0.22];
            tube(pts, shd, elb, 0.055, 0.05, o.top, { dens: 30 }); tube(pts, elb, hand, 0.05, 0.045, o.top, { dens: 30 });
            ellipsoid(pts, hand, [0.045, 0.045, 0.045], SKIN, { den: 2600 });
          }
          tube(pts, add(chest, [0, 0.02, -0.1]), add(head, [0, -0.01, 0.12]), 0.05, 0.05, SKIN, { dens: 34 });
          ellipsoid(pts, head, [0.1, 0.11, 0.12], SKIN, { den: 2400 });
          ellipsoid(pts, add(head, [0, -0.005, -0.015]), [0.112, 0.118, 0.13], o.hair, { den: 2600, keep: (p, dd) => dd[1] < 0.25 && dd[2] < 0.35 });
          if (o.long) { ellipsoid(pts, add(head, [0, -0.1, -0.16]), [0.26, 0.02, 0.2], o.hair, { den: 2000 }); for (const sx of [-1, 1]) tube(pts, add(head, [sx * 0.1, -0.02, 0.02]), [cx + sx * 0.17, 0.06, -0.52], 0.05, 0.03, o.hair, { dens: 34 }); }
        };
        const pt = smooth(2.5, 4, t) * (1 - smooth(9, 10.5, t));
        lying(0.3, { top: { h: 218, s: 40, l: 50 }, legs: { h: 215, s: 30, l: 50 }, hair: { h: 28, s: 45, l: 42 }, inner: -1 });
        lying(-0.3, { top: { h: 38, s: 30, l: 82 }, legs: { h: 225, s: 10, l: 48 }, hair: BL, inner: 1, knee: 1, long: true, point: pt });
        // Laterne
        tube(pts, LANT, add(LANT, [0, 0.16, 0]), 0.05, 0.05, { h: 40, s: 70, l: 70, glow: true }, { dens: 40 });
        ellipsoid(pts, add(LANT, [0, 0.18, 0]), [0.06, 0.025, 0.06], { h: 0, s: 0, l: 18 }, { den: 3000 });
        const LP = add(LANT, [0, 0.09, 0]);
        const RAMP = ":-=+*%#@";
        for (const q of pts) {
          const s = project(q.p); if (!s) continue;
          const nc = [dot(q.n, right), dot(q.n, up), -dot(q.n, fwd)]; if (nc[2] < -0.2) continue;
          const c = q.c;
          if (c.glow) { g.set(s[0], s[1], hash(Math.round(s[0]), Math.round(s[1]), 3) > 0.5 ? "▒" : "▓", hsl(42, 90, 55 + 8 * Math.sin(T * 9 + q.p[1] * 30)), s[2]); continue; }
          const tl = sub(LP, q.p), dl = len(tl);
          const mo = Math.max(0, dot(q.n, MOON)), la = Math.max(0, dot(q.n, mul(tl, 1 / dl))) * 1.3 / (1 + dl * dl * 2.5);
          const b = clamp(0.3 + mo * 0.45 + la * 0.9);
          g.set(s[0], s[1], RAMP[Math.min(7, Math.floor(b * 8))], hsl(lerp(c.h, 38, clamp(la * 0.5)), c.s, Math.min(92, c.l * (0.6 + b * 0.7))), s[2]);
        }
        // Lichtschein der Laterne
        const lq = project(LP);
        if (lq) for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2, rr = 3 + hash(k, 1, 9) * 4; g.set(lq[0] + Math.cos(a) * rr / 0.6 * 0.6, lq[1] + Math.sin(a) * rr * 0.5, "·", `hsla(42,90%,70%,${0.25 + 0.1 * Math.sin(T * 5 + k)})`, lq[2] - 0.5); }
      }

      // Ein- und Ausblenden
      const fi = 1 - smooth(0, 1.5, t), fo = smooth(LOOP - 1.2, LOOP - 0.1, t), f = Math.max(fi, fo);
      if (f > 0) for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) if (hash(x, y, 90) < f) g.set(x, y, " ", null, 1e7);
    },
  });
})();
