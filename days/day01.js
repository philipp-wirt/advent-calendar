// Türchen 1: eine Rose, die aus dem Schnee wächst und aufblüht.
registerDay(1, {
  cols: 90, rows: 56,
  caption: "Türchen 1 · Eine Rose für dich",
  frame(g, t) {
    const { ease, clamp, hash, ramp } = ASCII;
    const W = g.cols, H = g.rows, ground = H - 4;
    const ASP = 1 / 0.6;                 // Zellen sind höher als breit
    const sway = Math.sin(t * 0.8) * 1.6 * ease((t - 4) / 2);

    // --- Schnee im Hintergrund ---
    for (let i = 0; i < 90; i++) {
      const sp = 1.5 + hash(i, 7) * 3;
      const y = (hash(i, 2) * H + t * sp) % H;
      const x = (hash(i, 1) * W + Math.sin(t * 0.7 + i) * 2 + W) % W;
      const far = hash(i, 9) < 0.6;
      g.set(x, y, far ? "." : "*", far ? "#3b4470" : "#9fb0ff", -10);
    }
    // --- Boden ---
    for (let x = 0; x < W; x++) for (let y = ground; y < H; y++) {
      const v = 1 - (y - ground) / 4 - hash(x, y) * 0.3;
      g.set(x, y, y === ground ? (hash(x, 3) < .5 ? "~" : "-") : (v > .4 ? ":" : "."), y === ground ? "#dfe8ff" : "#6f7bb0", -5);
    }

    // --- Stiel wächst von unten nach oben ---
    const cx = W / 2, top = 27, stemT = ease(t / 2.2);
    const stemTop = ground - (ground - top) * stemT;
    const stemX = y => cx + sway * Math.pow((ground - y) / (ground - top), 1.6) + Math.sin(y * 0.25) * 0.6;
    for (let y = ground - 1; y >= stemTop; y--) {
      const x = stemX(y);
      g.set(x, y, "|", "#3fae5a", 5); g.set(x + 1, y, "|", "#2b7d40", 5);
      if (hash(0, y) < 0.18) g.set(x + (hash(1, y) < .5 ? -1 : 2), y, hash(2, y) < .5 ? "<" : ">", "#2f8f4a", 4);
    }

    // --- Blätter entfalten sich ---
    const leaves = [
      { y: 41, dir: -1, len: 17, w: 3.2, ang: -0.38, t0: 1.4 },
      { y: 35, dir: 1, len: 15, w: 2.8, ang: -0.45, t0: 1.9 },
      { y: 46, dir: 1, len: 11, w: 2.2, ang: -0.3, t0: 1.1 },
    ];
    for (const L of leaves) {
      const k = ease((t - L.t0) / 1.4); if (k <= 0) continue;
      const bx = stemX(L.y) + (L.dir > 0 ? 2 : -1), len = L.len * k;
      for (let s = 0; s <= 1; s += 0.5 / len) {
        const half = L.w * Math.sin(Math.PI * Math.pow(s, 0.8)) * k;
        for (let o = -half; o <= half; o += 0.35) {
          const ax = s * len, ay = o;
          const x = bx + L.dir * (ax * Math.cos(L.ang) - ay * Math.sin(L.ang)) + sway * 0.3 * s;
          const y = L.y + (ax * Math.sin(L.ang) + ay * Math.cos(L.ang)) / ASP * 1.0 + Math.sin(t * 1.3 + s * 3) * 0.3 * s;
          const vein = Math.abs(o) < 0.4;
          const shade = 0.35 + 0.6 * (1 - Math.abs(o) / (L.w + .01)) * (0.6 + 0.4 * Math.sin(s * 9 + o));
          g.set(x, y, vein ? (L.dir > 0 ? "=" : "=") : ramp(shade * 0.8 + 0.2), vein ? "#8ef0a4" : `hsl(${135 + o * 4},55%,${28 + shade * 30}%)`, 3);
        }
      }
    }

    // --- Rosenblüte: Spiralblätter, öffnet sich ---
    const open = ease((t - 2.0) / 2.6);
    if (open > 0) {
      const bx = stemX(top) , by = top - 9;
      const R = 19 * (0.25 + 0.75 * open);
      const spin = (1 - open) * 2.5 + t * 0.05;
      for (let y = Math.floor(by - R / ASP - 2); y <= by + R / ASP + 2; y++) {
        for (let x = Math.floor(bx - R - 3); x <= bx + R + 3; x++) {
          const dx = (x - bx) / R, dy = (y - by) * ASP / R * 1.08;
          const r = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
          const edge = 1 + 0.09 * Math.sin(th * 5 + 1.3) + 0.05 * Math.sin(th * 9 + t * 0.6) - (dy > 0.45 ? (dy - 0.45) * 0.55 : 0);
          if (r > edge) continue;
          // Spiralförmige Blütenblätter
          const p = ((th / (Math.PI * 2)) * 3 + r * 2.3 - spin) % 1;
          const pf = p < 0 ? p + 1 : p;
          const rim = pf < 0.12;                       // Kante eines Blütenblatts
          const light = clamp(0.55 - dx * 0.25 - dy * 0.3 + pf * 0.45 - r * 0.15 + (hash(x, y, 3) - .5) * .15);
          const outer = r > edge - 0.08;
          let c, col;
          if (rim || outer) { c = hash(x, y) < .5 ? "@" : "o"; col = `hsl(${345 + light * 10},85%,${22 + light * 18}%)`; }
          else { c = ramp(0.25 + light * 0.75); col = `hsl(${350 + light * 12},90%,${38 + light * 30}%)`; }
          if (r < 0.12) { c = "@"; col = "hsl(345,80%,25%)"; }
          g.set(x, y, c, col, 10 + (1 - r));
        }
      }
      // Kelchblätter unter der Blüte
      for (let i = -4; i <= 4; i++) {
        const x = bx + i * 1.6, y = by + R / ASP * 0.88 + Math.abs(i) * 0.25;
        g.set(x, y, i < 0 ? "\\" : i > 0 ? "/" : "V", "#3fae5a", 9);
      }
      // Funkeln, wenn sie aufgeht
      const burst = clamp((t - 3.5) / 2.5);
      if (burst > 0 && burst < 1) for (let i = 0; i < 26; i++) {
        const a = hash(i, 11) * Math.PI * 2, d = (R + 2) * (0.6 + burst * 1.4) * (0.7 + hash(i, 12) * 0.5);
        g.set(bx + Math.cos(a) * d, by + Math.sin(a) * d / ASP, burst < .6 ? "*" : "+", `rgba(255,209,102,${1 - burst})`, 20);
      }
      // dauerhaftes leichtes Glitzern
      if (t > 5) for (let i = 0; i < 6; i++) {
        const ph = (t * 0.7 + hash(i, 21)) % 1, a = hash(i, Math.floor(t * 0.7 + hash(i, 21)), 5) * Math.PI * 2;
        const d = R * (1.05 + hash(i, 22) * 0.4);
        g.set(bx + Math.cos(a) * d, by + Math.sin(a) * d / ASP, ph < .5 ? "+" : "*", `rgba(255,230,160,${Math.sin(ph * Math.PI)})`, 20);
      }
    }

    // --- Text unten ---
    const msg = "~ fuer dich ~";
    const a = clamp((t - 5.5) / 1.5);
    if (a > 0) g.text(Math.round(W / 2 - msg.length / 2), H - 2, msg.slice(0, Math.ceil(msg.length * a)), "#ffd166");
  },
});
