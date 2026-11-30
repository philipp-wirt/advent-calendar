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
        for (let y = 0; y < grid.rows; y++) for (let x = 0; x < grid.cols; x++) {
          const i = y * grid.cols + x, c = grid.ch[i];
          if (c === " " || !grid.col[i]) continue;
          ctx.fillStyle = grid.col[i];
          ctx.fillText(c, x * cw, y * chH);
        }
      },
    };
  },
};
