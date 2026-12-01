// Mini-ASCII-Engine: ein festes Zeichenraster, das auf einen Canvas gezeichnet wird.
// Ein Tag registriert sich mit registerDay(n, {caption, cols, rows, frame(g, t)}).
window.DAYS = {};
window.registerDay = (n, def) => { window.DAYS[n] = def; };

const ASCII = {
  RAMP: " .:-=+*%#@",
  clamp: (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  ease: t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3),
  ramp(v) { const r = ASCII.RAMP; return r[Math.round(ASCII.clamp(v) * (r.length - 1))]; },
  // deterministischer Pseudozufall pro Zelle
  hash(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; },

  createGrid(cols, rows) {
    const ch = new Array(cols * rows), col = new Array(cols * rows), z = new Float32Array(cols * rows);
    return {
      cols, rows,
      clear() { ch.fill(" "); col.fill(null); z.fill(-1e9); },
      // depth: höhere Werte überdecken niedrigere
      set(x, y, c, color, depth = 0) {
        x = Math.round(x); y = Math.round(y);
        if (x < 0 || y < 0 || x >= cols || y >= rows) return;
        const i = y * cols + x; if (depth < z[i]) return;
        z[i] = depth; ch[i] = c; col[i] = color;
      },
      text(x, y, s, color, depth = 100) { [...s].forEach((c, k) => c !== " " && this.set(x + k, y, c, color, depth)); },
      ch, col,
    };
  },

  createRenderer(canvas) {
    const ctx = canvas.getContext("2d");
    let fs = 12, cw = 7, chH = 12;
    return {
      fit(grid, box) {
        const dpr = window.devicePixelRatio || 1;
        // Monospace-Zelle ca. 0.6 breit, 1.0 hoch
        fs = Math.max(4, Math.min(box.width / (grid.cols * 0.6), box.height / grid.rows));
        cw = fs * 0.6; chH = fs;
        canvas.style.width = grid.cols * cw + "px"; canvas.style.height = grid.rows * chH + "px";
        canvas.width = Math.round(grid.cols * cw * dpr); canvas.height = Math.round(grid.rows * chH * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      },
      draw(grid) {
        ctx.clearRect(0, 0, grid.cols * cw, grid.rows * chH);
        ctx.font = `bold ${fs}px ui-monospace, "SF Mono", Menlo, monospace`;
        ctx.textBaseline = "top";
        // nach Farbe gruppieren: die Farbe wechseln ist teurer als ein Zeichen zu zeichnen
        const groups = new Map();
        for (let i = 0; i < grid.ch.length; i++) {
          if (grid.ch[i] === " " || !grid.col[i]) continue;
          let a = groups.get(grid.col[i]); if (!a) groups.set(grid.col[i], a = []);
          a.push(i);
        }
        for (const [color, idx] of groups) {
          ctx.fillStyle = color;
          for (const i of idx) ctx.fillText(grid.ch[i], (i % grid.cols) * cw, Math.floor(i / grid.cols) * chH);
        }
      },
    };
  },
};

// ===== Zeichen-Helfer für Formen =====
// Gefüllte Ellipse: fn(dx, dy, x, y) bekommt normierte Koordinaten (-1..1)
// und gibt [zeichen, farbe] zurück (oder null = Zelle leer lassen).
ASCII.disc = (g, cx, cy, rx, ry, fn, depth = 0) => {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy > 1) continue;
      const o = fn(dx, dy, x, y); if (o) g.set(x, y, o[0], o[1], depth);
    }
};
// Linie von (x0,y0) nach (x1,y1) mit festem Zeichen und fester Farbe
ASCII.line = (g, x0, y0, x1, y1, ch, color, depth = 0) => {
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 1.5) + 1;
  for (let i = 0; i <= n; i++) g.set(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, ch, color, depth);
};
// Funkelnde Sterne im Hintergrund
ASCII.stars = (g, t, count = 100, seed = 1) => {
  for (let i = 0; i < count; i++) {
    const x = ASCII.hash(i, 1, seed) * g.cols, y = ASCII.hash(i, 2, seed) * g.rows;
    const tw = 0.5 + 0.5 * Math.sin(t * (1 + ASCII.hash(i, 3, seed) * 2) + i);
    const big = ASCII.hash(i, 4, seed) > 0.85;
    g.set(x, y, big && tw > 0.7 ? "*" : tw > 0.5 ? "·" : ".", `rgba(210,220,255,${0.25 + tw * 0.6})`, -20);
  }
};
