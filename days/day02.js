// Türchen 2: Der Weihnachtsmann fliegt mit seinem Rentier am Mond vorbei.
registerDay(2, {
  cols: 150, rows: 76,
  caption: "Türchen 2",
  frame(g, t) {
    const { disc, line, stars, hash, clamp } = ASCII;
    const W = g.cols, H = g.rows;
    const DOTS = "·•●";
    const dot = v => DOTS[Math.round(clamp(v) * (DOTS.length - 1))];
    // Licht von oben links: hellere Punkte oben links in jeder Form
    const shade = (dx, dy) => clamp(0.75 - dx * 0.25 - dy * 0.35);

    stars(g, t, 220, 2);

    // --- Mond ---
    disc(g, 130, 9, 12, 7.2, (dx, dy, x, y) => {
      const crater = hash(Math.floor(x / 3), Math.floor(y / 2), 9) > 0.78 ? 0.25 : 0;
      const l = shade(dx, dy) - crater;
      return [dot(l + 0.2), `hsl(50,25%,${55 + l * 35}%)`];
    }, -15);

    // --- Hügel in drei Schichten ---
    const layers = [
      { base: 60, amp: 4, f: 0.045, col: "#262d58", top: "#5a669e", d: -12 },
      { base: 65, amp: 3, f: 0.07, col: "#34417a", top: "#8593cf", d: -11 },
      { base: 70, amp: 2.5, f: 0.1, col: "#4b5ca0", top: "#c9d4ff", d: -10 },
    ];
    layers.forEach((L, k) => {
      for (let x = 0; x < W; x++) {
        const top = L.base + Math.sin(x * L.f + k * 2) * L.amp + Math.sin(x * L.f * 2.7 + k) * L.amp * 0.4;
        for (let y = Math.ceil(top); y < H; y++)
          g.set(x, y, y === Math.ceil(top) ? "•" : (x + y) % 2 ? "·" : " ", y === Math.ceil(top) ? L.top : L.col, L.d);
      }
    });

    // --- Flugbahn: alle 12 s einmal quer über den Himmel ---
    const P = 12;
    const path = tt => {
      const p = ((tt % P) + P) % P / P;
      return { x: -110 + p * (W + 170), y: 45 + Math.sin(p * Math.PI * 3) * 2 };
    };
    const { x: X, y: Y } = path(t);

    // Glitzerspur hinter dem Schlitten
    for (let i = 1; i < 45; i++) {
      const q = path(t - i * 0.035);
      if (Math.abs(q.x - X) > 60) continue;
      const fade = 1 - i / 45;
      const jx = (hash(i, Math.floor(t * 8)) - 0.5) * 3, jy = (hash(i, Math.floor(t * 8), 3) - 0.5) * 2;
      g.set(q.x - 20 + jx, q.y + 3 + jy, fade > 0.6 ? "*" : "·", `rgba(255,214,110,${fade})`, 5);
    }

    const K = 1.5;                               // Größe des Schlittens
    const S = (dx, dy) => [X + dx * K, Y + dy * K];   // Sprite-Koordinaten -> Raster
    const P1 = (dx, dy, c, col, d) => g.set(X + dx * K, Y + dy * K, c, col, d);
    const D = (dx, dy, rx, ry, fn, d) => disc(g, X + dx * K, Y + dy * K, rx * K, ry * K, fn, d);

    // --- Schlitten ---
    D(0, -2, 13, 4.2, (dx, dy) => {
      if (dy < -0.25) return null;                      // nur die untere Hälfte
      if (dy < 0.05) return ["●", "#ffcf5a"];           // goldener Rand
      const l = shade(dx, dy);
      return [dot(l), `hsl(4,85%,${35 + l * 25}%)`];
    }, 10);
    D(-11, -4.5, 3.2, 3.6, (dx, dy) => {   // Rückenlehne
      const l = shade(dx, dy);
      return dx < -0.6 || dy < -0.7 ? ["●", "#ffcf5a"] : [dot(l), `hsl(4,85%,${32 + l * 25}%)`];
    }, 11);
    line(g, ...S(-13, 3), ...S(11, 3), "=", "#ffcf5a", 9);                 // Kufe
    for (let a = -Math.PI / 2; a <= Math.PI / 2; a += 0.3)                  // Kufen-Locke vorne
      P1(11 + Math.cos(a) * 2.6, 1.5 + Math.sin(a) * 1.5, "•", "#ffcf5a", 9);
    [-9, -3, 3, 8].forEach(dx => line(g, ...S(dx, 1.5), ...S(dx, 2.6), "|", "#e0b040", 8));

    // --- Geschenkesack ---
    D(-7, -6.5, 3.4, 2.6, (dx, dy) => [dot(shade(dx, dy)), `hsl(140,45%,${28 + shade(dx, dy) * 25}%)`], 11);
    P1(-7, -9.2, "Y", "#ffcf5a", 12);

    // --- Weihnachtsmann ---
    D(-1, -6, 3.8, 2.8, (dx, dy) => {
      if (Math.abs(dy - 0.3) < 0.18) return ["=", "#222"];          // Gürtel
      const l = shade(dx, dy);
      return [dot(l), `hsl(2,85%,${38 + l * 22}%)`];
    }, 12);
    D(-1, -10.4, 2.4, 1.6, (dx, dy) => [dot(shade(dx, dy)), "#f2c6a0"], 13); // Gesicht
    D(-0.4, -9.2, 2.6, 1.4, (dx, dy) => dy > -0.2 ? ["●", "#f4f4f4"] : null, 14); // Bart
    P1(-0.2, -10.8, "•", "#333", 15);                                            // Auge
    for (let r = 0; r <= 4; r++) {                                                         // Mütze
      const w = 2.6 * (1 - r / 5);
      for (let dx = -w; dx <= w; dx += 0.4) P1(-1.5 + dx - r * 0.5, -12 - r, "●", `hsl(2,85%,${45 - r * 3}%)`, 13);
    }
    line(g, ...S(-3.6, -12), ...S(1.4, -12), "●", "#f4f4f4", 14);                         // Fellrand
    P1(-4.5, -16.4, "●", "#ffffff", 14);                                          // Bommel
    line(g, ...S(1.5, -6.8), ...S(5, -7), "●", "hsl(2,80%,45%)", 13);                     // Arm
    P1(5.6, -7, "●", "#f4f4f4", 14);                                              // Handschuh

    // --- Rentier (läuft mit leichtem Eigen-Wippen) ---
    const bob = Math.sin(t * 6) * 0.6;
    const R = (dx, dy) => [X + dx * K, Y + (dy + bob) * K];
    const DR = (dx, dy, rx, ry, fn, d) => disc(g, X + dx * K, Y + (dy + bob) * K, rx * K, ry * K, fn, d);
    const gallop = t * 9;
    // Zügel: durchhängende Linie zur Hand
    for (let i = 0; i <= 45; i++) {
      const s = i / 45;
      P1(6 + s * 30, -7 + bob * s + Math.sin(s * Math.PI) * 1.6, "-", "#e04848", 7);
    }
    // Beine
    [[29, 0], [31.5, 1.6], [38, 3.1], [40.5, 4.7]].forEach(([lx, ph]) => {
      const a = Math.sin(gallop + ph) * 0.7;
      line(g, ...R(lx, -4.4), ...R(lx + Math.sin(a) * 2.5, -4.4 + Math.cos(a) * 3.6), "•", "#9a5a28", 8);
      line(g, ...R(lx + 0.6, -4.4), ...R(lx + 0.6 + Math.sin(a) * 2.5, -4.4 + Math.cos(a) * 3.6), "•", "#7a4520", 8);
    });
    DR(34.5, -6.5, 7.5, 2.6, (dx, dy) => {             // Körper
      const l = shade(dx, dy) + (dy > 0.4 ? 0.2 : 0);
      if (Math.abs(dx - 0.1) < 0.06) return ["|", "#ffcf5a"];      // Geschirr
      return [dot(l), `hsl(26,${55 + l * 10}%,${30 + l * 25}%)`];
    }, 9);
    for (let o = 0; o <= 1.6; o += 0.4)                                      // Hals
      line(g, ...R(39.8 + o, -7.5), ...R(42.6 + o, -11.5), "●", `hsl(26,55%,${44 - o * 6}%)`, 9);
    DR(44.5, -12, 2.6, 1.4, (dx, dy) => [dot(shade(dx, dy)), `hsl(26,55%,${36 + shade(dx, dy) * 20}%)`], 10);
    const blink = 0.6 + 0.4 * Math.sin(t * 5);
    P1(47.3, -11.8 + bob, "●", `rgba(255,${60 + blink * 40},${60 + blink * 20},1)`, 12); // rote Nase
    P1(45, -12.6 + bob, "•", "#111", 12);
    const ant = "#efe2c8";                                             // Geweih
    line(g, ...R(43.5, -13.2), ...R(41.5, -17), "\\", ant, 10);
    line(g, ...R(42.4, -15.2), ...R(40.2, -15.8), "-", ant, 10);
    line(g, ...R(45.3, -13.2), ...R(47, -17), "/", ant, 10);
    line(g, ...R(46.2, -15.2), ...R(48.4, -15.8), "-", ant, 10);
    P1(27, -7.5 + bob, "●", "#f4f0e0", 9);                   // Schwänzchen

    // --- leiser Schneefall vorne ---
    for (let i = 0; i < 80; i++) {
      const y = (hash(i, 5) * H + t * (2 + hash(i, 6) * 3)) % H;
      const x = (hash(i, 7) * W + Math.sin(t + i) * 2 + W) % W;
      g.set(x, y, "·", "rgba(255,255,255,.7)", 30);
    }
  },
});
