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

// ===== 3D-Helfer (Türchen 6–8) =====
// Körper werden einmal in Oberflächenpunkte mit Normale zerlegt: {p:[x,y,z], n:[x,y,z], c:[h,s,l], ...extra}.
// Pro Bild: Punkte verschieben/drehen, mit einer Kamera projizieren, der z-Buffer im Raster sortiert.
ASCII.S3 = (() => {
  const nrm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const CC = new Map();
  // Farbtexte zwischenspeichern (einen String pro Punkt und Bild zu bauen ist teuer)
  const hsl = (h, s, l) => { h = Math.round(h); s = Math.round(s); l = Math.round(l); const k = h * 1e6 + s * 1e3 + l; let v = CC.get(k); if (!v) CC.set(k, v = `hsl(${h},${s}%,${l}%)`); return v; };

  function ellipsoid(out, c, r, col, o = {}) {
    const den = o.den || 1600, keep = o.keep || (() => true);
    const area = 4 * Math.PI * Math.pow((Math.pow(r[0] * r[1], 1.6) + Math.pow(r[0] * r[2], 1.6) + Math.pow(r[1] * r[2], 1.6)) / 3, 1 / 1.6);
    const n = Math.max(24, Math.round(area * den)), ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n, rr = Math.sqrt(1 - y * y), a = i * ga;
      const d = [Math.cos(a) * rr, y, Math.sin(a) * rr];
      const p = [c[0] + d[0] * r[0], c[1] + d[1] * r[1], c[2] + d[2] * r[2]];
      if (keep(p, d)) out.push({ p, n: nrm([d[0] / r[0], d[1] / r[1], d[2] / r[2]]), c: col, ...o.extra });
    }
  }
  function tube(out, a, b, r0, r1, col, o = {}) {
    const dens = o.dens || 36;
    const ax = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...ax), d = nrm(ax);
    const u = nrm(Math.abs(d[1]) < 0.9 ? [d[2], 0, -d[0]] : [1, 0, 0]), v = cross(d, u);
    const rings = Math.max(2, Math.ceil(len * dens)), per = Math.max(4, Math.ceil(Math.max(r0, r1) * 2 * Math.PI * dens));
    for (let i = 0; i <= rings; i++) {
      const s = i / rings, r = r0 + (r1 - r0) * s;
      for (let k = 0; k < per; k++) {
        const ang = (k / per) * Math.PI * 2 + i * 0.4, cs = Math.cos(ang), sn = Math.sin(ang);
        const n = [u[0] * cs + v[0] * sn, u[1] * cs + v[1] * sn, u[2] * cs + v[2] * sn];
        out.push({ p: [a[0] + ax[0] * s + n[0] * r, a[1] + ax[1] * s + n[1] * r, a[2] + ax[2] * s + n[2] * r], n, c: col, ...o.extra });
      }
    }
  }
  // Fläche aus einem ebenen Vieleck (Punkte in 3D, gegen den Uhrzeigersinn), dazu optional eine Farbfunktion
  function poly(out, pts, col, o = {}) {
    const den = o.dens || 40;
    const e1 = nrm([pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], pts[1][2] - pts[0][2]]);
    const n = nrm(cross(e1, [pts[2][0] - pts[0][0], pts[2][1] - pts[0][1], pts[2][2] - pts[0][2]])), e2 = cross(n, e1);
    const uv = pts.map(p => { const d = [p[0] - pts[0][0], p[1] - pts[0][1], p[2] - pts[0][2]]; return [d[0] * e1[0] + d[1] * e1[1] + d[2] * e1[2], d[0] * e2[0] + d[1] * e2[1] + d[2] * e2[2]]; });
    const us = uv.map(q => q[0]), vs = uv.map(q => q[1]);
    const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
    const inside = (u, v) => { let c = false; for (let i = 0, j = uv.length - 1; i < uv.length; j = i++) { const [xi, yi] = uv[i], [xj, yj] = uv[j]; if ((yi > v) !== (yj > v) && u < (xj - xi) * (v - yi) / (yj - yi) + xi) c = !c; } return c; };
    for (let u = u0; u <= u1; u += 1 / den) for (let v = v0; v <= v1; v += 1 / den) {
      if (!inside(u, v)) continue;
      const p = [pts[0][0] + e1[0] * u + e2[0] * v, pts[0][1] + e1[1] * u + e2[1] * v, pts[0][2] + e1[2] * u + e2[2] * v];
      out.push({ p, n, c: typeof col === "function" ? col(u - u0, v - v0, p) : col, two: true, ...o.extra });
    }
  }
  function box(out, c, h, col, o = {}) {
    const x0 = c[0] - h[0], x1 = c[0] + h[0], y0 = c[1] - h[1], y1 = c[1] + h[1], z0 = c[2] - h[2], z1 = c[2] + h[2];
    [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
     [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
     [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]]
      .forEach(f => poly(out, f, col, o));
  }
  // Kamera: kreist mit "yaw" um den Punkt "at", schaut mit "pitch" leicht von oben, Perspektive mit Brennweite F
  function camera({ yaw = 0, pitch = 0.3, dist = 8, F = 60, cx, cy, at = [0, 0, 0] }) {
    const cy_ = Math.cos(yaw), sy_ = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const view = p => {
      const x = p[0] - at[0], y = p[1] - at[1], z = p[2] - at[2];
      const X = x * cy_ - z * sy_, Z1 = x * sy_ + z * cy_;
      const Y = y * cp - Z1 * sp, Z = y * sp + Z1 * cp;               // Z = Richtung Kamera
      return [X, Y, Z];
    };
    return {
      view,
      project(p) { const [X, Y, Z] = view(p), f = dist - Z; if (f < 0.3) return null; return [cx + F * X / f, cy - F * Y / f * 0.6, -f]; },
      rotN(n) { const X = n[0] * cy_ - n[2] * sy_, Z1 = n[0] * sy_ + n[2] * cy_; return [X, n[1] * cp - Z1 * sp, n[1] * sp + Z1 * cp]; },
    };
  }
  // Helligkeit aus Normale (in Kamera-Lage) und Lichtrichtung; zweiseitige Flächen leuchten von beiden Seiten
  const light = (n, L, two) => { let d = n[0] * L[0] + n[1] * L[1] + n[2] * L[2]; if (two && n[2] < 0) d = -d; return Math.max(0, d); };
  return { nrm, cross, hsl, ellipsoid, tube, poly, box, camera, light };
})();

// Text als große ASCII-Buchstaben: einmal auf einen unsichtbaren Canvas schreiben und abtasten
ASCII.banner = (text, rows, font = "bold 64px Georgia, serif") => {
  const c = document.createElement("canvas"), ctx = c.getContext("2d");
  const gap = 8;                                              // etwas Abstand zwischen den Buchstaben
  ctx.font = font; const w = Math.ceil([...text].reduce((s, ch) => s + ctx.measureText(ch).width + gap, 0)) + 8;
  c.width = w; c.height = 84; ctx.font = font; ctx.fillStyle = "#fff"; ctx.textBaseline = "middle";
  let px = 4; for (const ch of text) { ctx.fillText(ch, px, 44); px += ctx.measureText(ch).width + gap; }
  const data = ctx.getImageData(0, 0, c.width, c.height).data;
  const cellH = 84 / rows, cellW = cellH * 0.6, cols = Math.ceil(w / cellW), cells = [];
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    let sum = 0, n = 0;
    for (let y = Math.floor(r * cellH); y < (r + 1) * cellH; y++) for (let x = Math.floor(q * cellW); x < (q + 1) * cellW; x++) { sum += data[(y * c.width + x) * 4 + 3]; n++; }
    const v = sum / n / 255; if (v > 0.12) cells.push([q, r, v]);
  }
  return { cols, rows, cells };
};

// ===== 2D-Figuren aus Kapseln (Türchen 9, 12) =====
// x in "Einheiten" (1 Einheit = Zeilenhöhe, also 1/0.6 Spalten), y in Zeilen. Material m = {h, s, l, tex?}.
// Jede Form wird wie ein runder Körper schattiert (Licht kommt aus Richtung light = [x, y, z]).
ASCII.P2 = (g, { ramp = ".:-=+*#%@", light = [0.55, -0.45, 0.7] } = {}) => {
  const { clamp } = ASCII, { hsl } = ASCII.S3, X = u => u / 0.6;
  const [LX, LY, LZ] = light, RAMP = ramp;
  const shadeAt = (nx, ny) => { const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)); return clamp(0.15 + 0.85 * (nx * LX + ny * LY + nz * LZ)); };
  const paint = (q, r, s, m, z) => {
    const ch = m.tex ? m.tex(q, r, s) : RAMP[Math.round(s * (RAMP.length - 1))];
    g.set(q, r, ch, hsl(m.h, m.s, m.l * (0.45 + 0.75 * s)), z);
  };
  // Kapsel von (ax,ay) nach (bx,by) mit Radius r0 -> r1 (x in Einheiten, y in Zeilen)
  const cap = (ax, ay, bx, by, r0, r1, m, z) => {
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-6, rm = Math.max(r0, r1);
    for (let r = Math.floor(Math.min(ay, by) - rm); r <= Math.ceil(Math.max(ay, by) + rm); r++)
      for (let q = Math.floor(X(Math.min(ax, bx) - rm)); q <= Math.ceil(X(Math.max(ax, bx) + rm)); q++) {
        const px = q * 0.6, k = clamp(((px - ax) * dx + (r - ay) * dy) / L2);
        const cx = ax + dx * k, cy = ay + dy * k, rad = r0 + (r1 - r0) * k;
        const ox = px - cx, oy = r - cy, d = Math.hypot(ox, oy);
        if (d > rad) continue;
        paint(q, r, shadeAt(ox / rad, oy / rad), m, z);
      }
  };
  const ell = (cx, cy, rx, ry, m, z) => {
    for (let r = Math.floor(cy - ry); r <= Math.ceil(cy + ry); r++)
      for (let q = Math.floor(X(cx - rx)); q <= Math.ceil(X(cx + rx)); q++) {
        const nx = (q * 0.6 - cx) / rx, ny = (r - cy) / ry;
        if (nx * nx + ny * ny > 1) continue;
        paint(q, r, shadeAt(nx, ny), m, z);
      }
  };
  // Zwei-Knochen-Arm: Schulter S, Hand T -> Ellbogen (bend = +1/-1 wählt die Seite)
  const elbow = (sx, sy, tx, ty, l1, l2, bend) => {
    const d = Math.min(Math.hypot(tx - sx, ty - sy), l1 + l2 - 0.01), base = Math.atan2(ty - sy, tx - sx);
    const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    return [sx + l1 * Math.cos(base + bend * a), sy + l1 * Math.sin(base + bend * a)];
  };
  return { cap, ell, elbow, X };
};

// ===== Abwechslung bei den Zeichen =====
// Zeichen mit ungefähr gleicher Helligkeit: ein Tag mit "vary: true" bekommt pro Zelle zufällig
// (aber fest) eines davon, damit Flächen nicht so gleichförmig aussehen.
ASCII.VARY = {
  ".": ".,`.", ":": ":;:", "-": "-~-", "=": "=≈=", "+": "+×+", "*": "*x*",
  "#": "#H8#", "%": "%&%", "@": "@B@W",
};
ASCII.applyVary = grid => {
  if (!grid.vseed) { grid.vseed = new Uint8Array(grid.ch.length); for (let i = 0; i < grid.vseed.length; i++) grid.vseed[i] = Math.floor(ASCII.hash(i, 7, 77) * 255); }
  const V = ASCII.VARY, ch = grid.ch, s = grid.vseed;
  for (let i = 0; i < ch.length; i++) { const a = V[ch[i]]; if (a) ch[i] = a[s[i] % a.length]; }
};
