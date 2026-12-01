// Türchen 3: Ein 3D-Kirschblütenbaum aus ASCII-Zeichen wächst, blüht und dreht sich langsam.
// Der Baum besteht aus vielen Punkten im Raum (Äste + Blütenwolken), die jedes Bild
// gedreht, auf das Raster projiziert und nach Tiefe sortiert werden (z-Buffer).
(() => {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const norm = v => { const l = Math.hypot(...v); return v.map(a => a / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  const wood = [], bloom = [], tips = [];
  // Ein Ast: Punkte auf Ringen entlang der Achse, dann 2–3 Kind-Äste
  function grow(p, dir, len, rad, level, start) {
    const end = p.map((a, i) => a + dir[i] * len);
    const side = norm(cross(dir, Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), side2 = cross(dir, side);
    const dur = 0.45 + len * 0.6;
    const steps = Math.ceil(len / 0.012), ring = Math.max(1, Math.round(rad / 0.012));
    for (let i = 0; i <= steps; i++) {
      const s = i / steps, r = rad * (1 - s * 0.35);
      for (let k = 0; k < ring; k++) {
        const a = (k / ring) * Math.PI * 2 + i * 0.7;
        const n = side.map((v, j) => v * Math.cos(a) + side2[j] * Math.sin(a));
        wood.push({ p: p.map((v, j) => v + dir[j] * len * s + n[j] * (ring > 1 ? r : 0)), n, d: dir, t0: start + s * dur, rad });
      }
    }
    if (level >= 5) { tips.push({ c: end, r: 0.16 + rnd() * 0.1, t0: start + dur }); return; }
    const kids = level === 0 ? 3 : 2 + (rnd() < 0.5 ? 1 : 0);
    const turn = rnd() * Math.PI * 2;
    for (let k = 0; k < kids; k++) {
      const az = turn + (k / kids) * Math.PI * 2, tilt = 0.45 + rnd() * 0.35;
      // neue Richtung: etwas vom alten Ast weggekippt, leicht nach oben gezogen
      const off = side.map((v, j) => v * Math.cos(az) + side2[j] * Math.sin(az));
      const nd = norm(dir.map((v, j) => v * Math.cos(tilt) + off[j] * Math.sin(tilt) + (j === 1 ? 0.15 : 0)));
      grow(end, nd, len * (0.68 + rnd() * 0.12), rad * 0.6, level + 1, start + dur);
    }
  }
  grow([0, 0, 0], [0, 1, 0], 0.75, 0.11, 0, 0);

  // Blütenwolken: Punkte in Kugeln, außen dichter
  for (const tp of tips) for (let i = 0; i < 150; i++) {
    const n = norm([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]);
    const r = tp.r * Math.pow(rnd(), 0.35);
    bloom.push({ p: tp.c.map((v, j) => v + n[j] * r * (j === 1 ? 0.75 : 1)), n, t0: tp.t0 + rnd() * 0.8, h: rnd() });
  }
  const bloomEnd = Math.max(...bloom.map(b => b.t0)) + 1;

  const BARK = " .:;!|lI#";            // Rinde von dunkel nach hell
  const PETAL = " .,:*oO%@&";           // Blüten von dunkel nach hell
  const LIGHT = norm([-0.5, 0.7, 0.6]);

  registerDay(3, {
    cols: 150, rows: 84,
    vary: true,
    caption: "Türchen 3",
    frame(g, t) {
      const { clamp, ease, hash, stars } = ASCII;
      stars(g, t, 120, 3);
      const W = g.cols, H = g.rows;
      const th = t * 0.35, c = Math.cos(th), s = Math.sin(th);
      const pitch = 0.22, cp = Math.cos(pitch), sp = Math.sin(pitch);   // leicht von oben
      const S = 38, cx = W / 2, cy = H - 11;
      // Weltpunkt -> [Bildschirm x, Bildschirm y, Tiefe]
      const proj = p => {
        const x = p[0] * c + p[2] * s, z = -p[0] * s + p[2] * c;
        const y = p[1] * cp - z * sp, d = p[1] * sp + z * cp;
        return [cx + x * S, cy - y * S * 0.6, d];
      };
      const rot = n => {
        const x = n[0] * c + n[2] * s, z = -n[0] * s + n[2] * c;
        return [x, n[1] * cp - z * sp, n[1] * sp + z * cp];
      };

      // Boden: eine Scheibe mit Gras und gefallenen Blüten
      for (let i = 0; i < 900; i++) {
        const a = hash(i, 1) * Math.PI * 2, r = Math.sqrt(hash(i, 2)) * 1.5;
        const [x, y, d] = proj([Math.cos(a) * r, 0, Math.sin(a) * r]);
        const petal = hash(i, 3) < 0.35 && r < 1.1 && t > bloomEnd * 0.6;
        g.set(x, y, petal ? "." : hash(i, 4) < 0.5 ? "," : "'", petal ? "#f08cb0" : `hsl(${110 + hash(i, 5) * 30},40%,${22 + (1 - r / 1.5) * 18}%)`, d - 5);
      }

      // Äste: Zeichen nach Richtung des Astes auf dem Bildschirm, Helligkeit nach Licht
      for (const w of wood) {
        if (t < w.t0) continue;
        const [x, y, d] = proj(w.p);
        const n = rot(w.n);
        const l = clamp(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) * 0.8 + 0.2;
        let ch;
        if (w.rad > 0.04) ch = BARK[Math.round(l * (BARK.length - 1))];
        else {
          const dd = rot(w.d), ang = Math.atan2(dd[1], dd[0] * 0.6) * 180 / Math.PI;
          const a = ((ang % 180) + 180) % 180;
          ch = a < 22 || a > 158 ? "_" : a < 67 ? "/" : a < 113 ? "|" : "\\";
        }
        g.set(x, y, ch, `hsl(${20 + l * 12},${35 + l * 15}%,${24 + l * 40}%)`, d);
      }

      // Blüten
      for (const b of bloom) {
        const k = ease((t - b.t0) / 0.9); if (k <= 0) continue;
        const [x, y, d] = proj(b.p);
        const n = rot(b.n);
        const l = clamp(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) * 0.75 + 0.25;
        const ch = PETAL[Math.max(1, Math.round(l * k * (PETAL.length - 1)))];
        const hue = b.h < 0.12 ? 0 : 330 + b.h * 22;               // ein paar fast weiße Blüten
        g.set(x, y, ch, b.h < 0.12 ? `hsl(340,60%,${70 + l * 25}%)` : `hsl(${hue},${70 + l * 20}%,${42 + l * 38}%)`, d + 0.02);
      }

      // fallende Blütenblätter, drehen sich mit der Szene
      if (t > bloomEnd * 0.7) for (let i = 0; i < 90; i++) {
        const src = tips[i % tips.length].c;
        const life = 6 + hash(i, 8) * 4, age = (t + hash(i, 9) * life) % life;
        const p = [src[0] + Math.sin(age * 1.2 + i) * 0.15 + age * 0.06, src[1] - age * (src[1] / life), src[2] + Math.cos(age + i) * 0.15];
        const [x, y, d] = proj(p);
        g.set(x, y, age % 1 < 0.5 ? "," : "`", `rgba(255,${150 + hash(i, 12) * 70},${190 + hash(i, 13) * 40},${0.9 - age / life * 0.6})`, d + 1);
      }
    },
  });
})();
