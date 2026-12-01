// Türchen 7: Ein Schneemann wird gebaut, freut sich, wackelt – und fällt auseinander.
// Dann räumt ein kleines Schneemobil auf und alles beginnt von vorn.
(() => {
  const { S3 } = ASCII;
  const LOOP = 24;
  const G = 9.81 * 5;                       // Schwerkraft in Zellen pro s² (Zeilen zählen 0.6)

  // Teile des Schneemanns: Lage relativ zum Fußpunkt (x in Spalten, y in Zeilen nach oben), Auftauchzeit
  const PARTS = [
    { id: "ball1", kind: "ball", x: 0, y: 7, r: 11, t0: 1.0 },
    { id: "ball2", kind: "ball", x: 0, y: 17.6, r: 8, t0: 2.4 },
    { id: "ball3", kind: "ball", x: 0, y: 25.4, r: 6, t0: 3.6 },
    { id: "eyeL", kind: "coal", x: -2.2, y: 26.8, t0: 4.9 }, { id: "eyeR", kind: "coal", x: 2.2, y: 26.8, t0: 5.1 },
    { id: "nose", kind: "carrot", x: 0.5, y: 25.5, t0: 5.6 },
    ...[-2.6, -1.3, 0, 1.3, 2.6].map((dx, i) => ({ id: "m" + i, kind: "dot", x: dx, y: 23.6 + Math.abs(dx) * 0.35, t0: 6.2 + i * 0.12 })),
    { id: "armL", kind: "arm", x: -7.5, y: 18.5, dir: -1, t0: 7.2 }, { id: "armR", kind: "arm", x: 7.5, y: 18.5, dir: 1, t0: 7.5 },
    ...[-1, 0, 1].map(dx => ({ id: "btn" + dx, kind: "coal", x: 0, y: 17 + dx * 2.6, t0: 7.9 })),
    { id: "scarf", kind: "scarf", x: 0, y: 21.8, t0: 8.4 },
    { id: "hat", kind: "hat", x: 0, y: 29.6, t0: 9.4 },
  ];
  const ASSEMBLED = 10.4, WOBBLE = 13.2, FALL = 14.4, CLEAN = 18.6, CLEAN_END = 23;

  // Zufall, aber jedes Mal gleich (damit jede Runde gleich aussieht)
  const rnd = (i, k) => ASCII.hash(i, k, 77);

  // Wurfbahn mit Aufprall am Boden: einfache Simulation ab dem Zerfallen
  function fly(p, i, tt) {
    let x = 0, y = p.y, vx = (rnd(i, 1) - 0.5) * 50 + p.x * 2, vy = 18 + rnd(i, 2) * 30, a = 0, va = (rnd(i, 3) - 0.5) * 14;
    const floorY = p.kind === "ball" ? p.r * 0.6 : 0.6;
    const dt = 1 / 60;
    for (let s = 0; s < tt; s += dt) {
      vy -= G * dt; x += vx * dt; y += vy * dt * 0.6; a += va * dt;
      if (y < floorY) { y = floorY; vy = -vy * 0.35; vx *= 0.7; va *= 0.6; if (Math.abs(vy) < 3) vy = 0; }
    }
    return { x: p.x + x, y, a };
  }

  registerDay(7, {
    cols: 150, rows: 80,
    caption: "Türchen 7",
    frame(g, T) {
      const { clamp, ease, hash, stars } = ASCII;
      const W = g.cols, R = g.rows, BASE = R - 16, CX = W / 2;
      const t = T % LOOP;
      const L = S3.nrm([-0.55, 0.6, 0.6]);
      stars(g, T, 160, 7);

      // ---------- Hintergrund: Abendhimmel, Berge, Tannen, Boden ----------
      for (let x = 0; x < W; x++) {
        const m = R * 0.38 + 6 * Math.sin(x * 0.04 + 1) + 3 * Math.sin(x * 0.13);      // Berge
        for (let y = Math.ceil(m); y < BASE; y++) {
          const snowcap = y - m < 2.5 + Math.sin(x * 0.7) * 1.2;
          if (!snowcap && (x + y) % 2) continue;
          g.set(x, y, snowcap ? "^" : "·", snowcap ? "#dfe7ff" : S3.hsl(225, 25, 18 + (y - m) * 0.3), -50);
        }
      }
      for (const [tx, h] of [[12, 16], [24, 11], [128, 15], [140, 12], [36, 8], [114, 9]]) {
        for (let k = 0; k < 3; k++) {
          const yb = BASE - 2 - k * h * 0.28, ht = h * 0.45, w = h * (0.55 - k * 0.12);
          for (let y = Math.floor(yb - ht); y <= yb; y++) {
            const half = w * (y - (yb - ht)) / ht;
            for (let x = Math.round(tx - half); x <= tx + half; x++)
              g.set(x, y, y < yb - ht + 1.3 ? "^" : hash(x, y) > 0.8 ? "*" : "#", y < yb - ht + 1.3 || hash(x, y) > 0.8 ? "#eef4ff" : S3.hsl(140, 40, 18 + (tx - x) / w * 6 + 6), -30);
          }
        }
        g.set(tx, BASE - 1, "|", "#6b4426", -30);
      }
      for (let x = 0; x < W; x++) for (let y = BASE; y < R; y++) {
        const n = hash(x, y, 2);
        g.set(x, y, y === BASE ? "~" : n > 0.96 ? "*" : n > 0.5 ? ":" : ".", y === BASE ? "#f4f8ff" : S3.hsl(215, 25, 70 - (y - BASE) * 2.5), -20);
      }
      for (let i = 0; i < 130; i++) {                                                // Schneefall
        const y = (hash(i, 5) * R + T * (2 + hash(i, 6) * 3)) % R, x = (hash(i, 7) * W + Math.sin(T * 0.8 + i) * 2 + W) % W;
        g.set(x, y, hash(i, 8) > 0.7 ? "*" : "·", "rgba(255,255,255,.75)", 90);
      }

      // ---------- Schneemann zusammensetzen ----------
      // Wackeln: der ganze Schneemann neigt sich um den Fußpunkt
      let tilt = 0, hopY = 0;
      if (t > ASSEMBLED && t < WOBBLE) { tilt = Math.sin((t - ASSEMBLED) * 5) * 0.06; hopY = Math.max(0, Math.sin((t - ASSEMBLED) * 5)) * 1.5; }
      if (t >= WOBBLE && t < FALL) { const k = (t - WOBBLE) / (FALL - WOBBLE); tilt = Math.sin(k * 22) * 0.22 * k; }
      const blink = t > ASSEMBLED && (t % 2.6) < 0.12;
      const wave = t > ASSEMBLED && t < FALL ? Math.sin(t * 6) * 0.35 : 0;
      const sweepX = t > CLEAN ? -30 + (W + 60) * ((t - CLEAN) / (CLEAN_END - CLEAN)) : -999;   // Front des Schneemobils

      PARTS.forEach((p, i) => {
        if (t < p.t0) return;
        let x, y, a = 0, k = ease((t - p.t0) / 0.7);
        if (t < FALL) {
          // hereinkommen: unterste Kugel rollt von links, Rest fällt von oben, Kleinteile ploppen auf
          if (p.id === "ball1") { x = p.x - (1 - k) * 80; y = p.y; a = -(1 - k) * 8; }
          else if (p.kind === "ball" || p.kind === "hat") { const b = 1 - k; y = p.y + b * b * 40 + Math.sin(k * Math.PI) * (p.kind === "hat" ? 3 : 0); x = p.x; }
          else { x = p.x; y = p.y; }
          // Neigung um den Fußpunkt
          const c = Math.cos(tilt), s = Math.sin(tilt);
          [x, y] = [x * c + y / 0.6 * s, -x * s * 0.6 + y * c];
          y += hopY; a += tilt;
          if (p.kind !== "ball" && p.kind !== "hat" && p.kind !== "arm" && p.kind !== "scarf") k = Math.min(1, (t - p.t0) / 0.25);
        } else {
          ({ x, y, a } = fly(p, i, t - FALL));
          k = 1;
        }
        // Schneemobil schiebt alles vor sich her nach rechts raus
        let gx = CX + x;
        if (gx < sweepX + 4) gx = Math.max(gx, sweepX + 4 + (p.kind === "ball" ? p.r : 1) + (i % 3));
        if (gx > W + 20) return;
        const gy = BASE - y;
        drawPart(g, p, gx, gy, a, k, { blink, wave, L, T });
      });

      // ---------- Schneemobil ----------
      if (t > CLEAN) {
        const x0 = sweepX - 30, y0 = BASE - 1, bob = Math.sin(T * 18) * 0.3;
        const SLED = [
          "         __o        ",
          "      __/ <|\\_      ",
          "  ___/   _/ \\_\\____ ",
          " /  SNOW-MOBIL   _/>",
          " \\___________/~~    ",
          "  =O=====O=====>     ",
        ];
        const COL = { o: "#ffd2a0", "<": "#4aa3ff", "|": "#4aa3ff", "\\": "#e04848", "/": "#e04848", "_": "#e04848", "=": "#c9d4ff", O: "#222", ">": "#c9d4ff", "~": "#9aa8d8" };
        SLED.forEach((row, r) => [...row].forEach((ch, q) => {
          if (ch === " ") return;
          const letter = /[A-Z-]/.test(ch) && r === 3;
          g.set(x0 + q, y0 - SLED.length + 1 + r + bob, ch, letter ? "#ffd166" : COL[ch] || "#e04848", 100);
        }));
        for (let i = 0; i < 40; i++) {                                               // Schneegestöber hinter dem Mobil
          const age = (T * 2 + hash(i, 1)) % 1;
          g.set(x0 - age * 18, y0 - age * 6 * hash(i, 2) - Math.sin(age * 3) * 3, hash(i, 3) > 0.5 ? "*" : ".", `rgba(240,246,255,${1 - age})`, 99);
        }
      }
    },
  });

  // Ein Teil zeichnen, (x, y) = Mittelpunkt in Rasterzellen, a = Drehwinkel, k = 0..1 Erscheinen
  function drawPart(g, p, x, y, a, k, { blink, wave, L }) {
    const { clamp } = ASCII;
    const ca = Math.cos(a), sa = Math.sin(a);
    const put = (dx, dy, ch, col, d = 20) => g.set(x + dx * ca - dy * sa, y + dx * sa * 0.6 + dy * ca, ch, col, d);
    if (p.kind === "ball") {
      // Kugel mit 3D-Schattierung: Normale aus (dx, dy, wurzel)
      const r = p.r * Math.min(1, 0.3 + k * 0.7);
      for (let dy = -r * 0.6 - 1; dy <= r * 0.6 + 1; dy++) for (let dx = -r - 1; dx <= r + 1; dx++) {
        const u = dx / r, v = -dy / (r * 0.6), q = u * u + v * v;
        if (q > 1) continue;
        const n = [u, v, Math.sqrt(1 - q)];
        const l = clamp(0.25 + 0.8 * Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]));
        // Schneestruktur: Punkte, die mit der Kugel rollen
        const tex = ASCII.hash(Math.round(u * 6 + a * 3), Math.round(v * 6), p.r);
        g.set(x + dx, y + dy, l > 0.55 ? (tex > 0.15 ? "●" : "*") : l > 0.35 ? "•" : ":", S3.hsl(210, 35, 52 + l * 46), 10 + p.r * 0.1 + n[2]);
      }
    } else if (p.kind === "coal") {
      const eye = p.id.startsWith("eye");
      put(0, 0, blink && eye ? "-" : "●", "#101014", 40); if (eye) put(0.9, 0, blink ? "-" : "●", "#101014", 40);
    } else if (p.kind === "dot") {
      put(0, 0, "•", "#15151a", 40);
    } else if (p.kind === "carrot") {
      const len = 7 * k;
      for (let i = 0; i < len; i++) put(i, 0, i === 0 ? "▶" : i > len - 1.5 ? ">" : "=", S3.hsl(25, 95, 55 - i * 2), 41);
    } else if (p.kind === "arm") {
      const dir = p.dir, up = p.dir > 0 ? wave : 0.2, len = 9 * k;
      for (let i = 0; i < len; i++) put(dir * i, -i * (0.3 + up) * 0.6, dir > 0 ? "/" : "\\", "#a0683a", 15);
      put(dir * len, -len * (0.3 + up) * 0.6, "Y", "#a0683a", 15);                    // kleine Finger
    } else if (p.kind === "scarf") {
      const w = 8.5 * k;
      for (let dx = -w; dx <= w; dx++) put(dx, 0, Math.round(dx) % 3 === 0 ? "#" : "=", Math.round(dx) % 4 < 2 ? "#e03a3a" : "#ffd166", 45);
      if (k > 0.8) for (let i = 1; i < 6; i++) put(4 + i * 0.3, -i, "|", i % 2 ? "#e03a3a" : "#ffd166", 46);  // Schalende
    } else if (p.kind === "hat") {
      for (let dx = -6; dx <= 6; dx++) put(dx, 0, "=", "#5a5a70", 47);                 // Krempe
      for (let dy = 1; dy <= 5; dy++) for (let dx = -4; dx <= 4; dx++) put(dx, -dy, dy === 1 ? "~" : "#", dy === 1 ? "#e03a3a" : S3.hsl(240, 12, 40 - (dx + 4) * 3), 47);
    }
  }
})();
