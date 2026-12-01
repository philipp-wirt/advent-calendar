// Türchen 4: Ein massives 3D-Herz aus Zeichen dreht sich und schlägt im Sternenhimmel.
// Für jede Zelle wird ein "Sehstrahl" in die Szene geschickt, bis er das Herz trifft (Raymarching).
(() => {
  const RAMP = ".,:;i1tfLCG08@";
  // klassische 3D-Herzformel (z = oben, y = Tiefe): <= 0 heißt "innen"
  const f = (x, y, z) => {
    const a = x * x + 2.25 * y * y + z * z - 1;
    return a * a * a - x * x * z * z * z - 0.1125 * y * y * z * z * z;
  };

  registerDay(4, {
    cols: 120, rows: 66,
    caption: "Türchen 4",
    frame(g, t) {
      const { clamp, ease, hash, stars } = ASCII;
      stars(g, t, 180, 4);

      const th = t * 0.8, c = Math.cos(th), s = Math.sin(th);
      const beat = 1 + 0.06 * Math.pow(Math.max(0, Math.sin(t * 3)), 8);
      const S = 30 * ease(t / 1.5) * beat;
      if (S < 1) return;
      const cx = g.cols / 2, cy = g.rows / 2 + 1;
      const L = [-0.5, 0.45, 0.75], ll = Math.hypot(...L);   // Licht: links oben vorne

      for (let sy = 0; sy < g.rows; sy++) for (let sx = 0; sx < g.cols; sx++) {
        const X = (sx - cx) / S, Z = -(sy - cy) / (S * 0.6);
        if (Math.abs(X) > 1.25 || Z > 1.35 || Z < -1.1) continue;
        // von vorne (D = 1.2) nach hinten marschieren
        let hit = null, prev = 1.2;
        for (let D = 1.2; D >= -1.2; D -= 0.05) {
          const x = X * c + D * s, y = -X * s + D * c;
          if (f(x, y, Z) <= 0) {
            let lo = D, hi = prev;                              // Rand genauer suchen
            for (let k = 0; k < 5; k++) { const m = (lo + hi) / 2; f(X * c + m * s, -X * s + m * c, Z) <= 0 ? lo = m : hi = m; }
            hit = lo; break;
          }
          prev = D;
        }
        if (hit === null) continue;
        const x = X * c + hit * s, y = -X * s + hit * c, e = 0.01;
        // Normale = Gradient der Formel, zurück in die Weltlage gedreht
        const gx = f(x + e, y, Z) - f(x - e, y, Z), gy = f(x, y + e, Z) - f(x, y - e, Z), gz = f(x, y, Z + e) - f(x, y, Z - e);
        const n = Math.hypot(gx, gy, gz) || 1;
        const wx = (gx * c - gy * s) / n, wd = (gx * s + gy * c) / n, wz = gz / n;
        const diff = clamp((wx * L[0] + wz * L[1] + wd * L[2]) / ll);
        const spec = Math.pow(clamp(wd * 0.6 + wz * 0.5 - wx * 0.6), 12);   // Glanzpunkt
        const light = clamp(0.12 + diff * 0.8 + spec * 0.5);
        const ch = RAMP[Math.round(light * (RAMP.length - 1))];
        // Farbe hängt an der Stelle auf dem Herz, nicht am Bildschirm -> dreht sich mit
        const h = hash(Math.round(x * 14), Math.round(y * 14), Math.round(Z * 14));
        // Grundfarbe läuft langsam einmal durch den Farbkreis (alle 24 s), mit leichtem Verlauf von oben nach unten
        const hue = ((t * 15 + Z * 25 + h * 12) % 360 + 360) % 360;
        const col = h > 0.93 ? `hsl(${(hue + 180) % 360},90%,${55 + light * 35}%)` : `hsl(${Math.round(hue)},${70 + Math.round(light * 20)}%,${Math.round(30 + light * 55)}%)`;
        g.set(sx, sy, ch, col, 10 + hit);
      }

      // Sternschnuppe alle 6 Sekunden
      const p = (t % 6) / 1.2;
      if (p < 1) for (let k = 0; k < 12; k++) {
        const q = p - k * 0.02;
        g.set(10 + q * 80, 4 + q * 16, k ? "·" : "*", `rgba(255,255,255,${1 - k / 12})`, -5);
      }
    },
  });
})();
