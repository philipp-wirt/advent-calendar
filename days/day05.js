// Türchen 5: Ein bunter Blumenstrauß, die Blüten gehen nacheinander auf.
(() => {
  const TIE = [50, 46];   // wo die Stiele zusammengebunden sind
  // type: rose (Spirale), daisy (Strahlen), cosmos (5 Blätter)
  const FLOWERS = [
    { x: 50, y: 14, r: 12, type: "rose", hue: 345, delay: 0.6 },
    { x: 30, y: 20, r: 10, type: "cosmos", hue: 320, delay: 1.0 },
    { x: 70, y: 19, r: 10, type: "daisy", hue: 50, delay: 1.3 },
    { x: 39, y: 30, r: 9, type: "daisy", hue: 0, delay: 1.7 },
    { x: 62, y: 30, r: 9.5, type: "rose", hue: 10, delay: 2.0 },
    { x: 20, y: 32, r: 8, type: "cosmos", hue: 275, delay: 2.3 },
    { x: 80, y: 31, r: 8, type: "cosmos", hue: 45, delay: 2.5 },
    { x: 50, y: 36, r: 7, type: "cosmos", hue: 200, delay: 2.8 },
  ];
  const LEAVES = [[44, 43, -1], [56, 43, 1], [40, 39, -1], [60, 39, 1], [46, 41, -1], [54, 41, 1]];

  function flowerCell(f, dx, dy, t) {
    const { clamp, ramp } = ASCII;
    const r = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
    const light = clamp(0.7 - dx * 0.25 - dy * 0.3);
    if (f.type === "rose") {
      if (r > 1 + 0.08 * Math.sin(th * 5)) return null;
      const p = (((th / (Math.PI * 2)) * 3 + r * 2.4 - t * 0.05) % 1 + 1) % 1;
      if (p < 0.12) return ["@", `hsl(${f.hue},85%,${25 + light * 15}%)`];
      return [ramp(0.3 + p * 0.4 + light * 0.3), `hsl(${f.hue},90%,${40 + light * 28 + p * 10}%)`];
    }
    if (r < 0.25) return [r < 0.12 ? "@" : "o", f.type === "daisy" ? "#ffcc33" : `hsl(${f.hue + 30},70%,30%)`];
    if (f.type === "daisy") {
      const petal = Math.abs(Math.cos(th * 6));
      if (r > 0.45 + 0.55 * petal) return null;
      const col = f.hue === 0 ? `hsl(0,0%,${80 + light * 18}%)` : `hsl(${f.hue},95%,${50 + light * 25}%)`;
      return [petal > 0.85 ? "=" : "-", col];
    }
    const petal = Math.pow(Math.abs(Math.cos(th * 2.5)), 0.6);            // cosmos
    if (r > 0.35 + 0.65 * petal) return null;
    return [r > 0.75 ? "#" : ramp(0.4 + light * 0.5), `hsl(${f.hue},80%,${45 + light * 25 + (1 - r) * 10}%)`];
  }

  registerDay(5, {
    cols: 100, rows: 66,
    caption: "Türchen 5",
    frame(g, t) {
      const { ease, hash, line } = ASCII;
      const sway = i => Math.sin(t * 0.9 + i) * 0.8;

      // Stiele: von jeder Blüte zum Knoten, darunter fächern sie wieder auf
      FLOWERS.forEach((f, i) => {
        const fx = f.x + sway(i), fy = f.y + f.r * 0.5;
        for (let s = 0; s <= 1; s += 0.02) {
          const x = fx + (TIE[0] - fx) * s + Math.sin(s * Math.PI) * (fx - TIE[0]) * 0.25, y = fy + (TIE[1] - fy) * s;
          g.set(x, y, s > 0.8 ? "|" : ":", hash(i, 1) > 0.5 ? "#4fc36d" : "#2f9a52", 1);
        }
        const ex = TIE[0] + (i - 3.5) * 1.6;
        line(g, TIE[0] + (i - 3.5) * 0.3, TIE[1] + 1, ex, 60, hash(i, 2) > 0.5 ? "|" : "!", "#3fae5a", 1);
      });

      // Blätter
      LEAVES.forEach(([lx, ly, dir], i) => {
        const k = ease((t - 0.2 - i * 0.15) / 1.2); if (k <= 0) return;
        for (let s = 0; s <= 1; s += 0.06) for (let o = -1; o <= 1; o += 0.25) {
          const w = Math.sin(Math.PI * s) * 2.4 * k;
          const x = lx + dir * s * 9 * k + sway(i) * 0.5, y = ly - s * 3 * k + o * w * 0.6;
          g.set(x, y, Math.abs(o) < 0.2 ? "=" : "%", `hsl(${125 + o * 10},60%,${35 + (1 - Math.abs(o)) * 20}%)`, 2);
        }
      });

      // Blüten
      FLOWERS.forEach((f, i) => {
        const k = ease((t - f.delay) / 1.3); if (k <= 0) return;
        const R = f.r * (0.2 + 0.8 * k), fx = f.x + sway(i);
        for (let y = Math.floor(f.y - R * 0.6 - 1); y <= f.y + R * 0.6 + 1; y++)
          for (let x = Math.floor(fx - R - 1); x <= fx + R + 1; x++) {
            const o = flowerCell(f, (x - fx) / R, (y - f.y) / (R * 0.6), t);
            if (o) g.set(x, y, o[0], o[1], 10 + (40 - f.y) * 0.1);
          }
      });

      // Schleife am Knoten
      const bow = ASCII.ease((t - 3) / 1);
      if (bow > 0) {
        ASCII.disc(g, TIE[0] - 4 * bow, TIE[1], 4 * bow, 1.8 * bow, (dx, dy) => [Math.hypot(dx, dy) > 0.6 ? "@" : "o", "#ff5d8f"], 20);
        ASCII.disc(g, TIE[0] + 4 * bow, TIE[1], 4 * bow, 1.8 * bow, (dx, dy) => [Math.hypot(dx, dy) > 0.6 ? "@" : "o", "#ff5d8f"], 20);
        g.set(TIE[0], TIE[1], "@", "#ff2f6d", 21);
        line(g, TIE[0] - 1, TIE[1] + 1, TIE[0] - 4, TIE[1] + 5 * bow, "/", "#ff5d8f", 20);
        line(g, TIE[0] + 1, TIE[1] + 1, TIE[0] + 4, TIE[1] + 5 * bow, "\\", "#ff5d8f", 20);
      }

      // Glitzer um den Strauß
      if (t > 3.5) for (let i = 0; i < 14; i++) {
        const ph = (t * 0.5 + hash(i, 5)) % 1, n = Math.floor(t * 0.5 + hash(i, 5));
        g.set(10 + hash(i, n) * 80, 2 + hash(i, n, 2) * 50, ph < 0.5 ? "+" : "*", `rgba(255,230,160,${Math.sin(ph * Math.PI)})`, 30);
      }
    },
  });
})();
