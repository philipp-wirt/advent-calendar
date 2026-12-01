// Türchen 6: Patryck, der Schneehase, hoppelt durch die Winternacht,
// reibt sich die Ohren, wühlt im Schnee und hoppelt weiter.
(() => {
  const { S3 } = ASCII;
  const WHITE = [210, 20, 94], PINK = [345, 70, 78], DARK = [230, 30, 12], GREY = [215, 15, 80];

  // ----- Hase aus Ellipsoiden (x = vorne, y = oben, z = seitlich), Teile bekommen ein "part"-Etikett -----
  const H = [];
  const E = (c, r, col, part = "body", keep) => S3.ellipsoid(H, c, r, col, { den: 2600, keep, extra: { part } });
  E([0, 0.42, 0], [0.48, 0.36, 0.32], WHITE);                       // Körper
  E([-0.2, 0.33, 0.17], [0.3, 0.27, 0.13], WHITE); E([-0.2, 0.33, -0.17], [0.3, 0.27, 0.13], WHITE); // Keulen
  E([-0.5, 0.52, 0], [0.12, 0.12, 0.12], [210, 10, 99]);            // Puschelschwanz
  E([-0.12, 0.05, 0.2], [0.26, 0.06, 0.09], GREY); E([-0.12, 0.05, -0.2], [0.26, 0.06, 0.09], GREY); // Hinterpfoten
  E([0.42, 0.82, 0], [0.24, 0.21, 0.2], WHITE, "head");             // Kopf
  E([0.55, 0.76, 0.1], [0.1, 0.08, 0.08], WHITE, "head"); E([0.55, 0.76, -0.1], [0.1, 0.08, 0.08], WHITE, "head"); // Backen
  E([0.6, 0.88, 0.13], [0.035, 0.045, 0.03], DARK, "head"); E([0.6, 0.88, -0.13], [0.035, 0.045, 0.03], DARK, "head"); // Augen
  E([0.66, 0.8, 0], [0.035, 0.03, 0.04], PINK, "head");             // Näschen
  for (const side of [1, -1]) {
    const part = side > 0 ? "earR" : "earL";
    E([0.34, 1.26, side * 0.09], [0.07, 0.3, 0.05], WHITE, part);   // Ohr
    E([0.37, 1.24, side * 0.09], [0.04, 0.24, 0.03], PINK, part, p => p[0] > 0.36); // Ohr innen rosa
    E([0.36, 0.12, side * 0.11], [0.09, 0.11, 0.07], WHITE, side > 0 ? "pawR" : "pawL"); // Vorderpfoten
  }
  const EAR_PIVOT = [0.34, 0.98], HEAD_PIVOT = [0.3, 0.7];

  // ----- Ablauf (eine Runde = 18 s) -----
  const LOOP = 18;
  // [Ende der Phase, Name]
  const PHASES = [[5, "hopIn"], [6, "sit"], [9.2, "rub"], [12.8, "dig"], [13.6, "look"], [LOOP, "hopOut"]];
  const phaseAt = t => { let s = 0; for (const [e, n] of PHASES) { if (t < e) return [n, (t - s) / (e - s), t - s]; s = e; } };

  registerDay(6, {
    cols: 140, rows: 80,
    caption: "Türchen 6",
    frame(g, T) {
      const { clamp, ease, hash, stars, disc } = ASCII;
      const W = g.cols, R = g.rows, GROUND = R - 22;
      const t = T % LOOP, round = Math.floor(T / LOOP);
      stars(g, T, 200, 6);

      // Sichelmond: helle Scheibe minus versetzte Scheibe
      disc(g, 108, 13, 10, 6, (dx, dy) => {
        if (Math.hypot(dx - 0.42, dy + 0.18) < 0.92) return null;
        const l = clamp(0.9 - dy * 0.2);
        return [l > 0.7 ? "●" : "•", S3.hsl(48, 70, 70 + l * 25)];
      }, -50);
      for (let i = 0; i < 70; i++) {
        const a = hash(i, 4) * 6.28, r = 11 + hash(i, 5) * 7;
        g.set(108 + Math.cos(a) * r, 13 + Math.sin(a) * r * 0.6, "·", `rgba(255,240,190,${0.25 * (1 - (r - 11) / 7)})`, -60);
      }

      // Schneehügel: Oberfläche plus schattierte Fläche
      const surf = x => GROUND + 1.5 * Math.sin(x * 0.045 + 0.6) + 0.8 * Math.sin(x * 0.11);
      for (let x = 0; x < W; x++) {
        const top = surf(x);
        for (let y = Math.ceil(top); y < R; y++) {
          const d = y - top, n = hash(x, y, 3);
          const l = clamp(0.85 - d * 0.05 + (n - 0.5) * 0.2);
          g.set(x, y, d < 1 ? "~" : n > 0.97 ? "*" : l > 0.6 ? ":" : ".", d < 1 ? "#f4f8ff" : S3.hsl(215, 30, 35 + l * 45), -20);
        }
      }
      // ferne Hügel
      for (let x = 0; x < W; x++) {
        const h = GROUND - 7 + 3 * Math.sin(x * 0.03) + 2 * Math.sin(x * 0.09 + 2);
        for (let y = Math.ceil(h); y < GROUND + 2; y++) g.set(x, y, y === Math.ceil(h) ? "_" : "·", y === Math.ceil(h) ? "#8d9bd0" : "#3b4677", -40);
      }

      // Tannen (2D): Stockwerke aus Dreiecken, Schnee auf den Kanten
      const tree = (tx, base, h, depth) => {
        const tiers = 4;
        for (let k = 0; k < tiers; k++) {
          const y0 = base - h * (0.18 + k * 0.2), y1 = y0 - h * 0.34, w = h * (0.75 - k * 0.15);
          for (let y = Math.floor(y1); y <= y0; y++) {
            const f = (y - y1) / (y0 - y1), half = w * f;
            for (let x = Math.round(tx - half); x <= tx + half; x++) {
              const edge = y - y1 < 1.2 || Math.abs(x - tx) > half - 1.1, side = (x - tx) / (half + 0.01);
              const snow = edge && (hash(x, y, 8) > 0.35 || y - y1 < 1.2);
              const l = clamp(0.55 - side * 0.3 + (hash(x, y) - 0.5) * 0.2);
              g.set(x, y, snow ? (y - y1 < 1.2 ? "^" : side < 0 ? "/" : "\\") : l > 0.5 ? "#" : "%", snow ? "#eef4ff" : S3.hsl(140, 45, 14 + l * 26), depth);
            }
          }
        }
        for (let y = Math.round(base - h * 0.18); y <= base; y++) g.set(tx, y, "|", "#6b4426", depth); g.set(tx + 1, Math.round(base), "|", "#6b4426", depth);
      };
      tree(14, surf(14) + 1, 26, -10); tree(30, surf(30) + 1, 18, -11); tree(122, surf(122) + 1, 24, -10); tree(132, surf(132) + 1, 15, -11); tree(62, GROUND - 4, 11, -30); tree(90, GROUND - 5, 9, -30);

      // ----- Hase bewegen -----
      const [ph, k, el] = phaseAt(t);
      const SIT_X = 64;
      let X = SIT_X, hop = 0, pitch = 0, yaw = 0.45, stretch = 1, earR = 0, earL = 0, head = 0;
      const paw = { pawR: [0, 0], pawL: [0, 0] };
      if (ph === "hopIn" || ph === "hopOut") {
        const hops = ph === "hopIn" ? 6 : 5, kk = ph === "hopIn" ? k : k;
        const hp = (kk * hops) % 1;
        X = ph === "hopIn" ? -18 + (SIT_X + 18) * kk : SIT_X + (W + 30 - SIT_X) * kk;
        hop = Math.sin(hp * Math.PI) * 0.55;
        pitch = Math.sin(hp * Math.PI * 2) * -0.25;                  // vorne hoch beim Absprung, vorne runter beim Landen
        stretch = 1 + Math.sin(hp * Math.PI) * 0.12;
        earR = earL = -Math.sin(hp * Math.PI) * 0.35;                 // Ohren wehen nach hinten
        yaw = 0;
      } else if (ph === "sit" || ph === "look") {
        yaw = 0.45 * ease(ph === "sit" ? k : 1 - k);
        head = Math.sin(el * 4) * 0.08;
      } else if (ph === "rub") {
        // Pfoten fahren an den Ohren hoch und runter, Ohren werden nach vorne gezogen
        const r = (Math.sin(el * 7) + 1) / 2;
        paw.pawR = [0.05, 0.55 + r * 0.5]; paw.pawL = [0.05, 0.55 + (1 - r) * 0.5];
        earR = 0.5 + r * 0.25; earL = 0.5 + (1 - r) * 0.25;
        head = 0.12; pitch = 0.05;
      } else if (ph === "dig") {
        // Kopf runter, Pfoten scharren abwechselnd
        pitch = 0.35; head = 0.25; yaw = 0.25;
        const s = el * 12;
        paw.pawR = [Math.sin(s) * 0.14 - 0.05, Math.max(0, Math.cos(s)) * 0.12]; paw.pawL = [Math.sin(s + Math.PI) * 0.14 - 0.05, Math.max(0, Math.cos(s + Math.PI)) * 0.12];
        earR = earL = 0.25 + Math.sin(el * 6) * 0.1;
      }

      const S = 24, baseY = surf(X) + 0.5;
      const cp = Math.cos(pitch), sp = Math.sin(pitch), cyw = Math.cos(yaw), syw = Math.sin(yaw);
      const L = S3.nrm([-0.5, 0.7, 0.5]);
      const rot2 = (x, y, px, py, a) => { const c = Math.cos(a), s = Math.sin(a), dx = x - px, dy = y - py; return [px + dx * c - dy * s, py + dx * s + dy * c]; };
      let headTop = null;
      for (const q of H) {
        let [x, y, z] = q.p, n = q.n;
        if (q.part === "earR" || q.part === "earL") [x, y] = rot2(x, y, EAR_PIVOT[0], EAR_PIVOT[1], q.part === "earR" ? earR : earL);
        if (q.part === "earR" || q.part === "earL" || q.part === "head") [x, y] = rot2(x, y, HEAD_PIVOT[0], HEAD_PIVOT[1], -head);
        if (q.part === "pawR" || q.part === "pawL") { x += paw[q.part][0]; y += paw[q.part][1]; }
        x *= stretch; y /= Math.sqrt(stretch);
        // Kippen nach vorne um die Hinterpfoten, dann zur Kamera drehen
        const x1 = x * cp + y * sp, y1 = -x * sp + y * cp;
        const xw = x1 * cyw - z * syw, zw = x1 * syw + z * cyw;
        const nx = n[0] * cyw - n[2] * syw, nz = n[0] * syw + n[2] * cyw;
        const l = clamp(0.2 + 0.85 * Math.max(0, nx * L[0] + n[1] * L[1] + nz * L[2]));
        const sx = X + xw * S, sy = baseY - (y1 + hop) * S * 0.6;
        const ch = q.c === DARK ? "●" : l > 0.5 ? "●" : l > 0.3 ? "•" : ":";
        g.set(sx, sy, ch, S3.hsl(q.c[0], q.c[1], Math.min(98, q.c[2] * (0.38 + l * 0.7))), 50 + zw);
      }
      // Schatten unter dem Hasen
      for (let dx = -13; dx <= 13; dx++) g.set(X + dx, surf(X + dx) + 0.6, "~", `rgba(120,140,200,${0.5 * (1 - hop) * (1 - Math.abs(dx) / 14)})`, -15);

      // Schneefontäne beim Wühlen
      if (ph === "dig") for (let i = 0; i < 60; i++) {
        const t0 = (i / 60) * 3.6, age = el - t0;
        if (age < 0 || age > 0.9) continue;
        const vx = -(6 + hash(i, 1) * 10), vy = 9 + hash(i, 2) * 8;
        g.set(X + 10 + vx * age, baseY - 1 - (vy * age - 14 * age * age), hash(i, 3) > 0.5 ? "*" : ".", `rgba(240,246,255,${1 - age})`, 60);
      }
      // Pfotenabdrücke, die beim Hoppeln zurückbleiben
      for (let i = 0; i < 6; i++) {
        const px = -18 + (SIT_X + 18) * ((i + 1) / 6);
        if (ph === "hopIn" && k < (i + 1) / 6) continue;
        g.set(px - 3, surf(px - 3) + 1, "o", "#9fb0e0", -12); g.set(px - 1, surf(px - 1) + 1, "o", "#9fb0e0", -12);
      }

      // Schneefall
      for (let i = 0; i < 120; i++) {
        const y = (hash(i, 5) * R + T * (2 + hash(i, 6) * 3)) % R;
        const x = (hash(i, 7) * W + Math.sin(T * 0.8 + i) * 2 + W) % W;
        g.set(x, y, hash(i, 8) > 0.7 ? "*" : "·", "rgba(255,255,255,.75)", 70);
      }

      // Name unten, Buchstaben glitzern
      if (!this.name) this.name = ASCII.banner("Patryck", 13, "bold 64px Helvetica, Arial, sans-serif");
      const N = this.name, nx0 = Math.round(W / 2 - N.cols / 2), ny0 = R - 15;
      for (const [q, r, v] of N.cells) {
        const tw = 0.5 + 0.5 * Math.sin(T * 2 + q * 0.4 - r * 0.3);
        g.set(nx0 + q, ny0 + r, v > 0.6 ? "●" : "•", S3.hsl(45 - r * 2, 85, 62 + tw * 30), 80);
      }
    },
  });
})();
