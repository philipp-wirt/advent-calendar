// Türchen 4: Ein 3D-Herz aus Buchstaben dreht sich langsam im Sternenhimmel.
(() => {
  // Zeichen von dunkel (wenig Tinte) nach hell (viel Tinte)
  const RAMP = ".,:;i1tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
  // Herzform: (x² + y² - 1)³ - x²·y³ <= 0 ist innen
  const inside = (u, v) => Math.pow(u * u + v * v - 1, 3) - u * u * v * v * v;

  // Oberfläche einmal vorberechnen: Punkte vorne und hinten mit Normalenvektor
  const pts = [];
  const thick = (u, v) => { const f = inside(u, v); return f < 0 ? 0.55 * Math.pow(-f, 0.28) : 0; };
  for (let u = -1.25; u <= 1.25; u += 0.022) for (let v = -1.05; v <= 1.3; v += 0.022) {
    const z = thick(u, v); if (z <= 0) continue;
    const e = 0.01, nx = -(thick(u + e, v) - thick(u - e, v)) / (2 * e), ny = -(thick(u, v + e) - thick(u, v - e)) / (2 * e);
    const len = Math.hypot(nx, ny, 1);
    pts.push([u, v, z, nx / len, ny / len, 1 / len], [u, v, -z, nx / len, ny / len, -1 / len]);
  }
  const COLORS = ["#fbe9ff", "#fbe9ff", "#fbe9ff", "#ffd6e6", "#ffd36e", "#9be27a", "#c9a0ff", "#7fd4ff"];

  registerDay(4, {
    cols: 100, rows: 56,
    caption: "Türchen 4",
    frame(g, t) {
      const { hash, clamp, ease, stars } = ASCII;
      stars(g, t, 160, 4);

      const th = t * 0.9, c = Math.cos(th), s = Math.sin(th);
      const beat = 1 + 0.07 * Math.pow(Math.max(0, Math.sin(t * 3)), 6);
      const S = 25 * ease(t / 1.5) * beat, cx = g.cols / 2, cy = g.rows / 2 - 1;
      const L = [-0.45, 0.55, 0.7];                                   // Lichtrichtung

      for (let i = 0; i < pts.length; i++) {
        const [u, v, z, nx, ny, nz] = pts[i];
        // Drehung um die senkrechte Achse
        const x = u * c + z * s, zz = -u * s + z * c;
        const nxr = nx * c + nz * s, nzr = -nx * s + nz * c;
        const light = clamp(Math.abs(nxr * L[0] + ny * L[1] + nzr * L[2])) * 0.85 + 0.12;
        const sx = cx + x * S, sy = cy - v * S * 0.6 + 2;
        const ch = RAMP[Math.floor(light * (RAMP.length - 1))];
        const col = COLORS[Math.floor(hash(Math.round(u * 40), Math.round(v * 40)) * COLORS.length)];
        g.set(sx, sy, ch, col.length === 7 ? col + Math.round(80 + light * 175).toString(16).padStart(2, "0") : col, zz);
      }

      // Sternschnuppe alle 6 Sekunden
      const p = (t % 6) / 1.2;
      if (p < 1) for (let k = 0; k < 10; k++) {
        const q = p - k * 0.02;
        g.set(10 + q * 70, 4 + q * 14, k ? "·" : "*", `rgba(255,255,255,${1 - k / 10})`, -5);
      }
    },
  });
})();
