// Türchen 3: Ein Kirschblütenbaum aus Buchstaben wächst und blüht, Blüten fallen.
(() => {
  const WORD = "sakura·bloom·";
  const COLS = 100, ROWS = 60, GROUND = ROWS - 6;

  // Äste einmal (mit festem Zufall) erzeugen: jeder Ast teilt sich in 2–3 kleinere.
  const branches = [], tips = [];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function grow(x, y, ang, len, width, level, start) {
    const x2 = x + Math.cos(ang) * len, y2 = y - Math.sin(ang) * len * 0.6;
    const dur = 0.5 + len * 0.02;
    branches.push({ x, y, x2, y2, width, start, dur });
    if (level >= 6) { tips.push({ x: x2, y: y2, r: 3.5 + rnd() * 3, start: start + dur }); return; }
    const n = level < 1 ? 2 : 2 + (rnd() < 0.4 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const spread = (i - (n - 1) / 2) * (0.7 + rnd() * 0.3);
      grow(x2, y2, ang + spread + (rnd() - 0.5) * 0.3, len * (0.68 + rnd() * 0.12), Math.max(0.6, width * 0.62), level + 1, start + dur);
    }
  }
  grow(COLS / 2, GROUND, Math.PI / 2, 15, 5, 0, 0);

  registerDay(3, {
    cols: COLS, rows: ROWS,
    caption: "Türchen 3",
    frame(g, t) {
      const { hash, clamp, ease } = ASCII;
      const letter = (x, y) => WORD[((x + y * 5) % WORD.length + WORD.length) % WORD.length];
      const sway = Math.sin(t * 0.7) * 0.6;

      // sanftes rotes Leuchten hinter dem Baum
      for (let i = 0; i < 260; i++) {
        const a = hash(i, 1) * Math.PI * 2, r = Math.sqrt(hash(i, 2));
        const x = COLS / 2 + Math.cos(a) * r * 50, y = 26 + Math.sin(a) * r * 20;
        g.set(x, y, "·", `rgba(255,70,90,${0.12 + 0.1 * Math.sin(t + i)})`, -20);
      }

      // Äste und Stamm: Buchstaben entlang der Linie, dicker unten
      for (const b of branches) {
        const k = ease((t - b.start) / b.dur); if (k <= 0) continue;
        const ex = b.x + (b.x2 - b.x) * k, ey = b.y + (b.y2 - b.y) * k;
        const steps = Math.ceil(Math.hypot(ex - b.x, (ey - b.y) / 0.6) * 1.5) + 1;
        for (let i = 0; i <= steps; i++) {
          const s = i / steps, cx = b.x + (ex - b.x) * s, cy = b.y + (ey - b.y) * s;
          const bend = sway * (GROUND - cy) / GROUND;
          for (let w = -b.width / 2; w <= b.width / 2; w += 0.7) {
            const x = Math.round(cx + w + bend), y = Math.round(cy);
            const l = 0.5 + 0.5 * (w / (b.width + 0.01));
            g.set(x, y, letter(x, y), `hsl(${345 + l * 15},50%,${32 + l * 25}%)`, 1);
          }
        }
      }

      // Blütenwolken an den Astspitzen
      for (const [k, tp] of tips.entries()) {
        const open = ease((t - tp.start) / 1.6); if (open <= 0) continue;
        const R = tp.r * open, bend = sway * (GROUND - tp.y) / GROUND;
        for (let y = Math.floor(tp.y - R * 0.6 - 1); y <= tp.y + R * 0.6 + 1; y++)
          for (let x = Math.floor(tp.x - R - 1); x <= tp.x + R + 1; x++) {
            const dx = (x - tp.x) / R, dy = (y - tp.y) / (R * 0.6);
            const d = dx * dx + dy * dy;
            if (d > 1) continue;
            if (hash(x, y, k) > 0.95 - d * 0.55) continue;      // am Rand lockerer
            const shimmer = 0.5 + 0.5 * Math.sin(t * 2 + x * 0.3 + y * 0.5);
            const light = clamp(0.6 - dy * 0.3 + shimmer * 0.25);
            g.set(x + bend, y, letter(x, y), `hsl(${325 + hash(x, y, 4) * 25},${70 + light * 25}%,${58 + light * 30}%)`, 5 + (1 - d));
          }
      }

      // fallende Blütenblätter (erst wenn der Baum blüht)
      const bloomT = tips.reduce((m, tp) => Math.max(m, tp.start), 0);
      if (t > bloomT * 0.7) for (let i = 0; i < 70; i++) {
        const src = tips[i % tips.length];
        const life = 7 + hash(i, 8) * 5, age = ((t - bloomT * 0.7 + hash(i, 9) * life) % life);
        const x = src.x + Math.sin(age * 1.3 + i) * 3 + age * (1.5 + hash(i, 10) * 2);
        const y = src.y + age * (2.2 + hash(i, 11) * 1.5);
        if (y >= GROUND) continue;
        g.set(x, y, WORD[i % WORD.length], `rgba(255,${130 + hash(i, 12) * 80},${180 + hash(i, 13) * 50},${1 - age / life})`, 8);
      }

      // Boden mit liegengebliebenen Blüten
      for (let x = 0; x < COLS; x++) {
        const near = Math.abs(x - COLS / 2) < 38;
        g.set(x, GROUND, near && hash(x, 3) > 0.5 ? letter(x, GROUND) : "_", near ? "#d9668a" : "#4a2a36", 0);
        if (near && hash(x, 4) > 0.75) g.set(x, GROUND - 1, letter(x, 1), "#f08cb0", 0);
      }
    },
  });
})();
