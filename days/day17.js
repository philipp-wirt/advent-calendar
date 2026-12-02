// Türchen 17: Eine Polaroid-Wand. An einer Lichterkette hängen Fotos, die Kamera fliegt von einem zum nächsten und
// jedes Bild wird lebendig. Das letzte Polaroid führt in eine 3D-Szene: Gipfelkreuz, Dolomiten, die Umarmung oben.
(() => {
  const { hash } = ASCII;
  const LOOP = 62;
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const n2 = (x, y, sd) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi, sd), b = hash(xi + 1, yi, sd), c = hash(xi, yi + 1, sd), d = hash(xi + 1, yi + 1, sd); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, sd) => 0.5 * n2(x, y, sd) + 0.3 * n2(x * 2.1, y * 2.1, sd + 1) + 0.2 * n2(x * 4.3, y * 4.3, sd + 2);
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]);
  const ik = (A, B, l1, l2, hint) => {
    let d = sub(B, A); const dl = Math.min(len(d), l1 + l2 - 1e-3); d = mul(d, 1 / (len(d) || 1));
    const a = (l1 * l1 - l2 * l2 + dl * dl) / (2 * dl), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    let p = sub(hint, mul(d, dot(hint, d))); p = mul(p, 1 / (len(p) || 1));
    return add(add(A, mul(d, a)), mul(p, h));
  };

  // ---------- Wand-Layout (Wandkoordinaten in Zellen bei Zoom 1) ----------
  const IW = 26, IH = IW * 0.6 * 90 / 96, CW = IW + 3, CH = 1 + IH + 4.4;   // Bildgröße passt zum Seitenverhältnis des Bildschirms
  const stringY = x => 15 + 2.4 * Math.sin(x * 0.045) + 1.1 * Math.sin(x * 0.13 + 1);
  const CARDS = [
    { x: 18, cap: "cheers!", tilt: -0.05 }, { x: 52, cap: "cheers back!", tilt: 0.05 },
    { x: 94, cap: "scooter break", tilt: 0.04 }, { x: 132, cap: "the look", tilt: -0.04 },
    { x: 170, cap: "safari night", tilt: 0.03 }, { x: 208, cap: "windy summit", tilt: -0.05 },
    { x: 248, cap: "the top", tilt: 0.03 },
  ];
  CARDS.forEach(c => { c.py = stringY(c.x); c.cy = c.py + 1 + CH / 2; });
  // Kamerafahrt: [Zeit, x, y, Zoom]
  const imgC = c => c.py + 1.6 + 1 + IH / 2;
  const ZF = 4.2, ZFILL = 160 / IW;
  const KEYS = [[0, 70, 26, 1], [2.6, 70, 26, 1], [4.2, 35, CARDS[0].cy, 2.35], [10.6, 35, CARDS[0].cy, 2.35]];
  let tk = 10.6;
  for (let i = 2; i <= 5; i++) { const c = CARDS[i]; KEYS.push([tk + 0.9, (KEYS[KEYS.length - 1][1] + c.x) / 2, 26, 1.6], [tk + 2, c.x, c.cy, ZF], [tk + 7.6, c.x, c.cy, ZF]); tk += 7.6; }
  const S6 = CARDS[6];
  KEYS.push([tk + 0.9, (KEYS[KEYS.length - 1][1] + S6.x) / 2, 26, 1.6], [tk + 2.2, S6.x, S6.cy, ZF], [tk + 3.6, S6.x, imgC(S6), ZFILL]);
  const T3D = tk + 3.6;                                                    // ab hier volle 3D-Szene (~44 s)
  const camAt = t => {
    if (t <= KEYS[0][0]) return KEYS[0].slice(1);
    for (let i = 1; i < KEYS.length; i++) if (t < KEYS[i][0]) {
      const [a, b] = [KEYS[i - 1], KEYS[i]], k = smooth(0, 1, (t - a[0]) / (b[0] - a[0]));
      const zl = Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), k));
      return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), zl];
    }
    return KEYS[KEYS.length - 1].slice(1);
  };

  // ======================= 2D-Szenen in den Polaroids (120 × 68 Zellen) =======================
  const SW = 120, SH = 68;
  const SKIN = { h: 24, s: 45, l: 66 }, BLOND = { h: 44, s: 70, l: 64 }, BLACK = { h: 230, s: 10, l: 16 };
  const face = (s, cx, cy, look = 0, z = 50) => { s.set(Math.round((cx - 0.9 + look) / 0.6), Math.round(cy), "•", "#2a2030", z); s.set(Math.round((cx + 0.9 + look) / 0.6), Math.round(cy), "•", "#2a2030", z); s.set(Math.round((cx + look) / 0.6), Math.round(cy + 2), "‿", "#a04050", z); };
  const tray = (s, P, cx, cy, w, T, z) => {                               // weiße Kiste mit Gläsern, Zitronen, Bläschen
    const x0 = Math.round((cx - w) / 0.6), x1 = Math.round((cx + w) / 0.6);
    for (let y = cy - 3; y <= cy + 3; y++) for (let x = x0 - (cy + 3 - y) * 0; x <= x1; x++) {
      const front = y >= cy; s.set(x, y, front ? (y === cy + 3 ? "_" : "▓") : "░", front ? ASCII.S3.hsl(40, 15, 90 - (y - cy) * 3) : ASCII.S3.hsl(40, 10, 80), z);
    }
    for (let i = 0; i < 9; i++) {
      const gx = x0 + 2 + (i % 3) * Math.floor((x1 - x0 - 4) / 2.6) + Math.floor(i / 3), gy = cy - 1 - Math.floor(i / 3);
      for (let k = 0; k < 3; k++) s.set(gx, gy - k, k === 2 ? "‾" : "|", "rgba(220,240,255,.85)", z + 1 + (2 - Math.floor(i / 3)));
      s.set(gx + 1, gy - 1, i % 2 ? "◐" : "◑", ASCII.S3.hsl(52, 95, 60), z + 1.5 + (2 - Math.floor(i / 3)));
      if (hash(i, Math.floor(T * 3), 3) > 0.5) s.set(gx, gy - 1 - (T * 3 + i) % 2, "°", "rgba(255,255,255,.8)", z + 2 + (2 - Math.floor(i / 3)));
    }
  };
  // A1: sie mit dem Tablett in der Bar
  const sceneA1 = (s, T) => {
    const { hsl } = ASCII.S3, P = ASCII.P2(s, { light: [0.4, -0.5, 0.75] });
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      let ch = ".", col = hsl(25, 20, 14);
      if (x < 42 && y > 10 && y < 50) {                                    // Regal mit bunten Chipstüten
        const shelf = (y - 10) % 10 === 0; if (shelf) { ch = "="; col = hsl(30, 30, 40); }
        else { const id = Math.floor(x / 5) + Math.floor((y - 10) / 10) * 9, hh = [48, 5, 200, 120, 30, 280][id % 6]; ch = (x % 5) ? "▓" : " "; col = hsl(hh, 80, 40 + hash(id, 1, 4) * 20); }
      } else if (x >= 42 && x < 62 && y > 6 && y < 52) {                    // Kühlschrank mit Glühen
        const top = y < 12; ch = top ? "▒" : (x === 42 || x === 61) ? "|" : hash(x, y, 5) > 0.7 ? ":" : "."; col = top ? hsl(195, 80, 55 + 10 * Math.sin(T * 2)) : hsl(190, 40, 28);
      } else if (x >= 88 && y > 26) {                                       // bemalter Tresen (Graffiti)
        const n = hash(Math.floor(x / 2), Math.floor(y / 2), 6); ch = n > 0.6 ? "~" : n > 0.35 ? "%" : "#"; col = hsl([350, 40, 200, 120, 280][Math.floor(n * 5)], 60, 30 + n * 25);
      } else if (y < 8 && x < 26) { ch = "▒"; col = hsl(20, 80, 45); }     // Poster oben
      else { ch = hash(x, y, 7) > 0.7 ? ":" : "."; col = hsl(25, 15, 18 + y * 0.15); }
      s.set(x, y, ch, col, 0);
    }
    const bob = Math.sin(T * 1.6) * 0.5, cx = 60 * 0.6;
    P.cap(cx - 7, 38, cx - 8, 22 + bob, 3, 2, BLOND, 9); P.cap(cx + 7, 38, cx + 8, 22 + bob, 3, 2, BLOND, 9);   // lange Haare
    P.cap(cx, 34 + bob, cx, 66, 8.5, 9, BLACK, 10);                       // schwarzes Oberteil
    P.ell(cx, 22 + bob, 4.6, 6.2, SKIN, 12); P.ell(cx, 17.5 + bob, 5.3, 3.4, BLOND, 13);
    P.cap(cx - 4.8, 18 + bob, cx - 6, 32 + bob, 1.8, 2, BLOND, 13.5); P.cap(cx + 4.8, 18 + bob, cx + 6, 32 + bob, 1.8, 2, BLOND, 13.5);
    face(s, cx, 22 + bob, 0, 14); s.set(Math.round(cx / 0.6), Math.round(31 + bob), "♦", hsl(45, 90, 65), 14);
    const ty = 48 + Math.round(Math.sin(T * 1.6 + 0.4) * 1);
    for (const sx of [-1, 1]) { P.cap(cx + sx * 8.5, 34, cx + sx * 15, 44, 2.2, 1.8, BLACK, 11); P.cap(cx + sx * 15, 44, cx + sx * 15.5, ty - 1, 1.8, 1.6, SKIN, 21); }
    tray(s, P, cx, ty, 16, T, 20);
  };
  // A2: er mit dem Tablett nachts unter den Arkaden
  const sceneA2 = (s, T) => {
    const { hsl } = ASCII.S3, P = ASCII.P2(s, { light: [0.4, -0.5, 0.75] });
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      let ch, col;
      if (y < 30) {                                                       // Arkaden mit Bögen und Säulen
        const ax = x % 24, arch = y > 8 + 6 * Math.sqrt(Math.max(0, 1 - ((ax - 12) / 10) ** 2)) - 6;
        const pillar = ax < 3 || ax > 21;
        if (pillar) { ch = "#"; col = hsl(28, 50, 45 + (ax < 2 ? 8 : 0)); }
        else if (!arch) { ch = "%"; col = hsl(26, 55, 50); }
        else { ch = hash(x, y, 8) > 0.6 ? ":" : "."; col = hsl(30, 70, 30 + 20 * Math.exp(-(((ax - 12) / 5) ** 2) - ((y - 12) / 6) ** 2)); }
        if (ax === 12 && y === 9) { ch = "●"; col = hsl(48, 100, 80); }
      } else if (y < 34) { ch = "="; col = hsl(30, 20, 30); }               // Gehweg-Kante
      else { const line = Math.abs(y - 40 - (x - 60) * 0.02) < 0.5; ch = line ? "=" : hash(x, y, 9) > 0.6 ? ":" : "."; col = line ? hsl(48, 90, 55) : hsl(225, 12, 18 + (y - 34) * 0.2); }
      s.set(x, y, ch, col, 0);
    }
    // weißes Auto links, dunkles Auto, Mülltonnen
    for (let y = 23; y < 31; y++) for (let x = 2; x < 30; x++) { const top = y < 26 && (x < 9 || x > 24); if (top) continue; s.set(x, y, y < 26 ? "▒" : "▓", y < 26 ? hsl(210, 30, 40) : hsl(0, 0, 88), 2); }
    for (const wx of [8, 24]) s.set(wx, 31, "●", hsl(0, 0, 15), 3);
    for (let y = 24; y < 31; y++) for (let x = 34; x < 50; x++) s.set(x, y, "▓", hsl(225, 40, 22), 1);
    for (let y = 22; y < 31; y++) for (let x = 92; x < 112; x++) s.set(x, y, (x - 92) % 7 === 0 ? "|" : "▓", hsl(200, 8, 25), 2);
    const bob = Math.abs(Math.sin(T * 2.2)) * 0.6, cx = 60 * 0.6;
    P.cap(cx, 30 - bob, cx, 66, 8, 8.5, BLACK, 10);
    P.ell(cx, 19 - bob, 4.5, 6, SKIN, 12);
    P.ell(cx, 14 - bob, 5, 2.8, BLACK, 13); P.cap(cx - 4, 15.4 - bob, cx + 4, 15.4 - bob, 0.8, 0.8, BLACK, 13);   // Kappe
    s.text(Math.round(cx / 0.6) - 1, Math.round(13.4 - bob), "▬▬", hsl(0, 0, 70), 13.5);
    face(s, cx, 19 - bob, 0, 14);
    const ty = 46;
    for (const sx of [-1, 1]) { P.cap(cx + sx * 8, 30 - bob, cx + sx * 14, 40, 2.2, 1.8, BLACK, 11); P.cap(cx + sx * 14, 40, cx + sx * 14.5, ty - 1, 1.8, 1.6, SKIN, 21); }
    tray(s, P, cx, ty, 14, T + 1, 20);
  };
  // B: sie auf der weißen Mauer am Meer, der Roller daneben
  const sceneB = (s, T) => {
    const { hsl } = ASCII.S3, P = ASCII.P2(s, { light: [0.5, -0.55, 0.65] });
    const HZ = 30;
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      let ch, col;
      const wallTop = 44 - x * 0.08, road = y > wallTop + 12 - x * 0.05;
      if (y < HZ) {                                                       // Schäfchenwolken
        const c = fbm(x * 0.09 + T * 0.05, y * 0.35, 30), cell = n2(x * 0.35 + T * 0.1, y * 0.9, 31);
        const cl = c > 0.48 && cell > 0.45;
        ch = cl ? (cell > 0.6 ? "@" : "%") : hash(x, y, 32) > 0.5 ? "=" : "+"; col = cl ? hsl(210, 20, 90 + cell * 6) : hsl(208, 62, 74 - y * 0.4);
      } else if (y < wallTop - 2 && !(x > 90 && y < HZ + 4 + (x - 90) * -0.2)) {
        const grass = y > HZ + 6 + Math.sin(x * 0.2) * 2;
        if (grass) { const sw = Math.sin(T * 2 + x * 0.3); ch = sw > 0.3 ? "/" : sw < -0.3 ? "\\" : "|"; col = hsl(45, 45, 52 + hash(x, y, 33) * 15); }
        else { const gl = hash(x, Math.floor(y + T * 2), 34) > 0.94; ch = gl ? "*" : hash(x, y, 35) > 0.5 ? "~" : "-"; col = gl ? "#ffffff" : hsl(200, 70, 46 + (y - HZ) * 1.2); }
      } else if (y < wallTop - 2) { ch = "%"; col = hsl(40, 30, 55); }       // Landzunge rechts
      else if (!road) {                                                     // weiße Mauer mit Graffiti
        const yy = y - wallTop, top = yy < 2;
        const graf = !top && fbm(x * 0.12, y * 0.4, 36) > 0.58, heart = Math.hypot((x - 22) * 0.6 / 1.3, (yy - 7) * 1.2) < 3 + Math.sin(Math.atan2(yy - 7, x - 22) * 2) * 0;
        ch = top ? "=" : heart ? "♥" : graf ? (hash(x, y, 37) > 0.5 ? "~" : "S") : hash(x, y, 38) > 0.75 ? ":" : "+";
        col = top ? hsl(40, 15, 90) : heart ? hsl(355, 80, 50) : graf ? hsl([210, 0, 260, 120][Math.floor(hash(Math.floor(x / 6), 1, 39) * 4)], 60, 40) : hsl(40, 12, 82);
      } else { const line = Math.abs(y - (wallTop + 17) + x * 0.12) < 0.5; ch = line ? "=" : hash(x, y, 40) > 0.6 ? ":" : "."; col = line ? hsl(0, 0, 92) : hsl(220, 6, 42); }
      s.set(x, y, ch, col, 0);
    }
    // Roller (dunkelgrau, Topcase, Spiegel) – größer, rechts auf der Straße
    const DG = { h: 220, s: 6, l: 30 }, LG = { h: 220, s: 6, l: 58 };
    for (const wx of [80, 104]) { P.ell(wx * 0.6, 58, 4.2, 5.4, { h: 0, s: 0, l: 12 }, 8); P.ell(wx * 0.6, 58, 1.8, 2.2, { h: 0, s: 0, l: 60 }, 9); }
    P.cap(82 * 0.6, 50, 100 * 0.6, 52, 4.6, 3.8, DG, 7); P.ell(84 * 0.6, 44, 6.2, 3.2, { h: 220, s: 6, l: 15 }, 8);   // Sitz
    P.ell(76 * 0.6, 39, 5, 4.4, LG, 9); s.set(Math.round(76 - 2), 41, "▬", hsl(0, 80, 48), 10);                    // Topcase, Rücklicht
    P.cap(100 * 0.6, 52, 103 * 0.6, 34, 2.4, 1.8, DG, 9); P.cap(99 * 0.6, 33, 108 * 0.6, 32, 0.8, 0.8, { h: 0, s: 0, l: 18 }, 10);
    s.set(99, 30, "o", hsl(0, 0, 75), 11); s.set(108, 29, "o", hsl(0, 0, 75), 11);
    // sie sitzt auf der Mauer, Helm auf, und baumelt mit den Beinen
    const Q = 1.55, cx = 30 * 0.6, sy = 44, sw = Math.sin(T * 2.4) * 1.5;
    const TOP = { h: 210, s: 8, l: 74 }, JEANS = { h: 212, s: 45, l: 66 };
    P.cap(cx, sy - 12 * Q, cx - 0.5, sy, 4 * Q, 4.4 * Q, TOP, 10);
    P.cap(cx - 3 * Q, sy - 9 * Q, cx - 4 * Q, sy, 2.2 * Q, 1.6 * Q, BLOND, 9);
    for (const k of [0, 1]) { const off = k ? sw : -sw; P.cap(cx + 1, sy, cx + 6 * Q, sy + 1, 2 * Q, 1.8 * Q, JEANS, 11 + k); P.cap(cx + 6 * Q, sy + 1, cx + 6.5 * Q + off * 0.6, sy + 9 * Q, 1.7 * Q, 1.4 * Q, JEANS, 11 + k); P.ell(cx + 7.6 * Q + off * 0.6, sy + 9.6 * Q, 1.8 * Q, 0.9 * Q, { h: 0, s: 0, l: 94 }, 12 + k); }
    P.cap(cx + 2 * Q, sy - 10 * Q, cx + 5 * Q, sy - 4 * Q, 1.3 * Q, 1.1 * Q, TOP, 12); P.ell(cx + 5.4 * Q, sy - 3.5 * Q, 1.1 * Q, 1.1 * Q, SKIN, 13);
    P.ell(cx, sy - 16 * Q, 2.8 * Q, 3.4 * Q, SKIN, 13); P.ell(cx - 0.2, sy - 18 * Q, 3.5 * Q, 2.7 * Q, { h: 0, s: 0, l: 95 }, 14);
    P.cap(cx - 2.4 * Q, sy - 17 * Q, cx - 3.4 * Q, sy - 8 * Q, 1.2 * Q, 1 * Q, BLOND, 13.5);
    face(s, cx + 0.6, sy - 15.5 * Q, 0.6, 15);
  };
  // C: vor der weißen Tür – sie vorne mit dem Finger am Kinn, er schaut hinter ihr hervor
  const sceneC = (s, T) => {
    const { hsl } = ASCII.S3, P = ASCII.P2(s, { light: [0.3, -0.5, 0.8] });
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      let ch = hash(x, y, 41) > 0.7 ? ":" : "+", col = hsl(38, 25, 72);
      if (x > 18 && x < 56 && y > 2) { const frame = x < 21 || x > 53 || y < 5; ch = frame ? "#" : "▒"; col = frame ? hsl(40, 10, 90) : hsl(40, 8, 86 - (x - 21) * 0.15); }
      if (x === 50 && y === 34) { ch = "▬"; col = hsl(0, 0, 40); }
      if (x > 108) { ch = (x % 3) ? "▓" : "|"; col = hsl(220, 6, 30); }
      if (y > 62) { ch = "="; col = hsl(30, 20, 50); }
      s.set(x, y, ch, col, 0);
    }
    const peek = Math.sin(T * 1.4), hx = 70 * 0.6 + peek * 2.4;
    P.cap(hx, 30, hx, 66, 7.5, 8, BLACK, 5);                                 // er dahinter, größer
    P.ell(hx, 19, 4.3, 5.8, SKIN, 6); P.ell(hx, 14.6, 4.8, 2.6, BLACK, 7); P.cap(hx - 1, 13.5, hx - 6.2, 13.5, 0.9, 0.7, BLACK, 7);   // Kappe rückwärts
    s.text(Math.round(hx / 0.6) - 3, 13, "(▬)(▬)", hsl(200, 10, 75), 7.5);   // Sonnenbrille auf der Kappe
    face(s, hx, 19, peek * 0.4, 8); s.set(Math.round(hx / 0.6), 25, "|", hsl(45, 80, 60), 8);
    const cx = 54 * 0.6;
    P.cap(cx - 6, 40, cx - 7, 24, 2.6, 2, BLOND, 14); P.cap(cx + 6, 40, cx + 7, 24, 2.6, 2, BLOND, 14);
    P.cap(cx, 38, cx, 68, 9, 9.5, BLACK, 15);
    P.ell(cx, 31, 4.2, 5.8, SKIN, 16); P.ell(cx, 26.5, 4.8, 3.2, BLOND, 17); P.cap(cx - 4.4, 27, cx - 5.6, 40, 1.8, 2, BLOND, 17.5); P.cap(cx + 4.4, 27, cx + 5.6, 40, 1.8, 2, BLOND, 17.5);
    face(s, cx, 31, 0, 18);
    const tap = Math.abs(Math.sin(T * 3)) * 0.6;                            // Finger am Kinn
    P.cap(cx - 8, 40, cx - 6, 52, 2.2, 2, BLACK, 19); P.cap(cx - 6, 52, cx - 1.5, 36 + tap, 2, 1.4, BLACK, 19.5); P.cap(cx - 1.5, 36 + tap, cx - 0.4, 34 + tap, 0.6, 0.5, SKIN, 20);
    for (let i = 0; i < 3; i++) s.set(Math.round((cx - 5) / 0.6) + i, 47, "o", hsl(0, 0, 80), 20);   // Armbänder
  };
  // D: Halloween – Safari-Outfit, Leopardenohren, Plüsch-Orang-Utan, orange Becher
  const sceneD = (s, T) => {
    const { hsl } = ASCII.S3, P = ASCII.P2(s, { light: [0.45, -0.5, 0.7] });
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      const corner = x > 38 && x < 44, ceil = y < 14 - x * 0.04;
      s.set(x, y, corner ? "|" : hash(x, y, 42) > 0.7 ? ":" : "+", ceil ? hsl(36, 60, 72) : corner ? hsl(25, 20, 30) : hsl(32, 55, 56 - (x < 40 ? 10 : 0) + y * 0.1), 0);
    }
    const KHAKI = { h: 50, s: 18, l: 58 }, LEO = { h: 30, s: 15, l: 62, tex: (q, r) => (hash(Math.floor(q / 2), Math.floor(r / 2), 43) > 0.62 ? "@" : ":") };
    // er (links, Safari-Hemd, Halstuch)
    const ax = 30 * 0.6, look = Math.sin(T * 0.9) > 0 ? 1 : 0;
    P.cap(ax, 32, ax, 68, 9, 9.5, KHAKI, 5);
    for (const py of [38, 48]) s.text(Math.round(ax / 0.6) - 5, py, "[▫]  [▫]", hsl(50, 15, 45), 6);
    for (let k = 0; k < 6; k++) s.set(Math.round(ax / 0.6), 36 + k * 5, "•", hsl(40, 20, 35), 6);
    P.ell(ax, 31, 4.2, 2.2, { h: 40, s: 10, l: 90 }, 6.5);                  // Halstuch
    s.set(Math.round(ax / 0.6) + 1, 33, "∫", hsl(220, 30, 30), 7);
    P.ell(ax + look * 0.8, 20, 4.4, 6, SKIN, 7); P.ell(ax + look * 0.6, 15, 4.8, 3, { h: 30, s: 40, l: 30 }, 8);
    face(s, ax + look * 0.8, 20, look * 1.2, 9);
    const cheers = smooth(0.4, 0.7, (T % 6) / 6) * (1 - smooth(0.75, 0.95, (T % 6) / 6));
    P.cap(ax + 7, 36, ax + 10 + cheers * 6, 50 - cheers * 6, 2.4, 2, KHAKI, 10);
    const cupX = Math.round((ax + 11 + cheers * 7) / 0.6), cupY = Math.round(50 - cheers * 7);
    for (let k = 0; k < 4; k++) s.text(cupX - 1, cupY - 2 + k, "▓▓▓", hsl(25, 95, 55 - k * 3), 11);
    if (cheers > 0.8) s.text(cupX + 2, cupY - 4, "✦", hsl(50, 100, 75), 12);
    // sie (rechts): Leopardenohren, Leo-Oberteil, Orang-Utan im Arm
    const bx = 82 * 0.6;
    P.cap(bx - 7, 44, bx - 8, 24, 3.2, 2.2, BLOND, 13); P.cap(bx + 7, 46, bx + 8, 24, 3.2, 2.2, BLOND, 13);
    P.cap(bx, 36, bx, 68, 9, 9.5, LEO, 14);
    P.ell(bx, 24, 4.4, 6, SKIN, 15); P.ell(bx, 19.5, 5, 3, BLOND, 16);
    for (const ex of [-1, 1]) { P.ell(bx + ex * 3.4, 14.5, 2, 2.4, LEO, 16.5); s.set(Math.round((bx + ex * 3.4) / 0.6), 15, "•", hsl(25, 60, 30), 17); }
    for (let k = 0; k < 6; k++) s.set(Math.round((bx - 2.5 + (k % 3) * 2.5) / 0.6), 22 + (k > 2 ? 3 : 0) - (k % 3 === 1 ? 1 : 0), "·", hsl(25, 50, 35), 17);   // Leopardenpunkte im Gesicht
    face(s, bx, 24, -0.6, 17.5);
    const ORA = { h: 22, s: 65, l: 42, tex: () => (hash(Math.floor(T * 2), 1, 44) > 2 ? "" : "%") };
    const wave = Math.sin(T * 3) * 4;
    P.ell(bx - 2, 46, 7, 9, ORA, 18); P.ell(bx - 3, 36, 4.2, 4.4, ORA, 19); P.ell(bx - 3, 37.5, 2.8, 2.6, { h: 35, s: 35, l: 78 }, 19.5);
    s.text(Math.round((bx - 4.6) / 0.6), 35, "◉ ◉", hsl(30, 40, 20), 20);
    P.cap(bx - 6, 42, bx - 12, 34 + wave, 1.8, 1.6, ORA, 20);              // winkender Arm
    P.cap(bx + 6, 38, bx - 1, 48, 2.2, 1.8, LEO, 21); P.ell(bx - 1.4, 48.4, 1.3, 1.2, SKIN, 22);
  };
  // E: Seitenansicht am Berg – sein vom Wind aufgeblähtes Streifenshirt, sie sitzt mit Schokolade auf dem Fels
  const sceneE = (s, T) => {
    const { hsl } = ASCII.S3, P = ASCII.P2(s, { light: [0.6, -0.4, 0.7] });
    const ridge = (x, k) => 30 + k * 5 + 4 * Math.sin(x * 0.05 * (k + 1) + k) + 3 * n2(x * 0.08, k, 45 + k);
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      let ch = hash(x, y, 46) > 0.5 ? "=" : "-", col = hsl(220, 70, 28 + y * 0.8);
      const con = Math.abs(y - (8 + x * 0.2)) < 0.4 && x > 50 && x < 50 + T * 6 % 80;   // Kondensstreifen
      if (con) { ch = "-"; col = hsl(0, 0, 90); }
      for (let k = 0; k < 3; k++) if (y > ridge(x, k)) { ch = k === 2 ? "#" : "%"; col = hsl(215, 30 - k * 5, 52 - k * 13); }
      if (y > 54 - Math.max(0, x - 60) * 0.06 && x > 50) { const n = fbm(x * 0.2, y * 0.3, 47); ch = n > 0.55 ? "@" : n > 0.4 ? "%" : "#"; col = hsl(40, 6, 55 + n * 25); }
      s.set(x, y, ch, col, 0);
    }
    // er: Profil nach rechts, Streifenshirt vom Wind zur Kugel aufgebläht
    const hx = 36, puff = 1 + 0.08 * Math.sin(T * 2.3) + 0.04 * Math.sin(T * 5.1);
    for (const lx of [-1.5, 1.5]) P.cap(hx * 0.6 + lx * 0.3, 48, hx * 0.6 + lx * 0.4, 64, 2.2, 1.8, { h: 230, s: 8, l: 16 }, 5);   // schwarze Shorts / Beine
    for (let y = 18; y <= 50; y++) {
      const u = (y - 18) / 32, back = 4 + 5 * Math.sin(u * Math.PI) * puff, front = 5 + 12 * Math.pow(Math.sin(u * Math.PI * 0.92), 1.2) * puff;
      for (let x = Math.round(hx - back / 0.6); x <= Math.round(hx + front / 0.6); x++) {
        const edge = (x - hx) * 0.6, k = edge > 0 ? edge / front : -edge / back, ripple = Math.sin(y * 0.9 - T * 6 + x * 0.1) * 0.4;
        const stripe = Math.floor((y + ripple) / 1.5) % 2 === 0;
        const sh = 1 - k * 0.45;
        s.set(x, y, stripe ? "▓" : "░", stripe ? hsl(225, 35, 22 * sh + 6) : hsl(40, 10, 70 + 25 * sh), 6);
      }
    }
    P.cap(hx * 0.6 + 2, 22, hx * 0.6 + 4, 44, 2.3, 2, { h: 40, s: 10, l: 90, tex: (q, r) => (r % 3 ? "▓" : "░") }, 7);   // Arm
    P.ell(hx * 0.6 + 4.3, 45, 1.2, 1.3, SKIN, 8);
    P.ell(hx * 0.6 + 1, 13, 3.6, 4.6, SKIN, 8); P.ell(hx * 0.6, 9.6, 4.2, 2.4, { h: 222, s: 45, l: 22 }, 9); P.cap(hx * 0.6 - 2, 10, hx * 0.6 - 6.4, 10.6, 0.8, 0.6, { h: 222, s: 45, l: 22 }, 9);
    s.text(Math.round(hx + 3.6), 9, "◘▬", hsl(200, 10, 80), 9.5); s.set(Math.round(hx + 6.5), 12, "•", "#203040", 10); s.set(Math.round(hx + 6.9), 15, "‿", "#a05050", 10);
    // sie: sitzt auf dem Fels, schaut zu ihm hoch, Zopf, Schokolade
    const sx = 84 * 0.6, sy = 50, offer = smooth(0.5, 0.65, (T % 8) / 8) * (1 - smooth(0.85, 0.95, (T % 8) / 8));
    P.cap(sx + 4, sy, sx + 14, sy + 2, 2.4, 2, { h: 230, s: 8, l: 30 }, 11); P.cap(sx + 14, sy + 2, sx + 18, sy + 9, 2, 1.6, { h: 230, s: 8, l: 30 }, 11); P.ell(sx + 18.5, sy + 9.5, 2, 1, { h: 0, s: 0, l: 85 }, 12);
    P.cap(sx, sy - 14, sx + 1, sy, 3.6, 4, { h: 40, s: 10, l: 92 }, 12); P.ell(sx + 1.5, sy - 1, 4.6, 1.6, { h: 40, s: 10, l: 96 }, 12.5);   // weißes Oberteil, Hemd um die Hüfte
    const sway = Math.sin(T * 1.8) * 0.8;
    P.cap(sx + 2.2, sy - 19, sx + 3.4 + sway, sy - 10, 1.2, 0.9, { h: 44, s: 70, l: 62, tex: (q, r) => (r % 2 ? "8" : "%") }, 13.5);   // Zopf
    P.ell(sx, sy - 19, 3.2, 3.8, SKIN, 13); P.ell(sx + 0.4, sy - 21.5, 3.6, 2, { h: 90, s: 8, l: 55 }, 14); P.cap(sx - 2, sy - 21, sx - 5.6, sy - 20, 0.7, 0.5, { h: 90, s: 8, l: 55 }, 14);
    s.text(Math.round((sx - 3) / 0.6), Math.round(sy - 19.5), "▬", hsl(220, 20, 15), 15);
    P.cap(sx - 2, sy - 12, sx - 5 - offer * 3, sy - 6 - offer * 4, 1.3, 1.1, { h: 40, s: 10, l: 92 }, 15);
    const cxq = Math.round((sx - 6 - offer * 3) / 0.6), cyq = Math.round(sy - 7 - offer * 4);
    for (let k = 0; k < 4; k++) s.text(cxq - 1, cyq - 1 + k, "▓▓", k < 1 ? hsl(110, 30, 70) : hsl(20, 40, 22), 16);
  };

  // ======================= 3D: Gipfelkreuz in den Dolomiten =======================
  const { box, tube, ellipsoid } = ASCII.S3;
  const CROSS = [];
  const STEEL = { h: 210, s: 8, l: 70, metal: 1 };
  const stick = (u, v, p) => { const y = p[1]; if (y > 1.3 && y < 2.9 && hash(Math.floor(y * 7), Math.floor((p[0] + p[2]) * 9), 50) > 0.8) return { h: [50, 0, 200, 120, 30][Math.floor(hash(Math.floor(y * 7), 2, 51) * 5)], s: 70, l: 60 }; return STEEL; };
  box(CROSS, [0, 2.7, 0], [0.12, 2.7, 0.12], stick, { dens: 22 });
  box(CROSS, [0, 4.05, 0], [1.2, 0.12, 0.12], STEEL, { dens: 22 });
  box(CROSS, [0, 1.35, 0.2], [0.2, 0.16, 0.08], { h: 0, s: 0, l: 60 }, { dens: 30 });   // Gipfelbuch-Kasten
  const PEAKS = [0, 1, 2].map(k => Array.from({ length: [10, 16, 24][k] }, (_, i) => ({ a: hash(i, k, 52) * Math.PI * 2, h: [0.06, 0.1, 0.24][k] * (0.4 + hash(i, k, 53) * 0.8), s: [0.6, 1.2, 2.6][k] * (0.7 + hash(i, k, 54) * 0.7) })));
  const skyline = (az, k) => { let h = [0.015, 0.02, 0.0][k]; for (const p of PEAKS[k]) { const d = Math.abs((((az - p.a) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI); h = Math.max(h, p.h - d * p.s * (0.25 + 0.75 * p.h / 0.16)); } return h + (k === 2 ? 0.012 * (fbm(Math.cos(az) * 30 + 9, Math.sin(az) * 30, 55) - 0.5) : 0.004 * (n2(az * 40, k, 56) - 0.5)); };

  const summit = (G, lt, T) => {
    const { clamp } = ASCII, { hsl, camera, light, nrm } = ASCII.S3;
    const W = G.cols, R = G.rows;
    const HIM = [1.7, 0.7], START = [-3.4, -3.8], END = [1.33, 0.42];
    const walk = smooth(0.6, 6.6, lt), her = [lerp(START[0], END[0], walk), lerp(START[1], END[1], walk)];
    const walking = lt > 0.6 && lt < 6.6, hug = smooth(6.4, 7.6, lt);
    const yaw = -0.55 + lt * 0.035, pitch = 0.02 + 0.07 * smooth(9, 18, lt), dist = 5.2 + smooth(8, 18, lt) * 2.6, F = 112, cyS = R * 0.5;
    const at = [lerp(lerp(-0.8, 1.45, walk), 0.9, smooth(9, 18, lt) * 0.5), 1.15 + smooth(10, 18, lt) * 1.0, lerp(-1.2, 0.5, walk)];
    const cam = camera({ yaw, pitch, dist, F, cx: W / 2, cy: cyS, at });
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const toWorld = (X, Y, Z) => { const y = Y * cp + Z * sp, Z1 = -Y * sp + Z * cp; return [X * cyw + Z1 * syw, y, -X * syw + Z1 * cyw]; };
    const C = add(toWorld(0, 0, dist), at);
    const SUN = nrm([-0.5, 0.5, -0.72]), Lc = cam.rotN(SUN);
    const SHX = -SUN[0] / SUN[1], SHZ = -SUN[2] / SUN[1];
    const shadowOf = [[0, 0, 5.2], [HIM[0], HIM[1], 1.75], [her[0], her[1], 1.65]];
    // Hintergrund und Felsgipfel per Strahl
    for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
      const d = toWorld((x - W / 2) / F, (cyS - y) / (0.6 * F), -1), dn = len(d);
      if (d[1] < -0.002) {
        const tt = -C[1] / d[1], wx = C[0] + d[0] * tt, wz = C[2] + d[2] * tt, ang = Math.atan2(wz - 0.3, wx - 0.4);
        const rad = 6.5 + 2.2 * fbm(Math.cos(ang) * 2 + 5, Math.sin(ang) * 2, 57);
        if (Math.hypot(wx - 0.4, wz - 0.3) < rad) {
          const e = 0.15, n = fbm(wx * 1.1, wz * 1.1, 58), nx = fbm((wx + e) * 1.1, wz * 1.1, 58) - n, nz = fbm(wx * 1.1, (wz + e) * 1.1, 58) - n;
          const N = nrm([-nx * 9, 1, -nz * 9]);
          let b = clamp(0.5 + 0.5 * dot(N, SUN)), crack = Math.abs(n - 0.5) < 0.007;
          for (const [sx, sz, h] of shadowOf) { const px = wx - sx, pz = wz - sz, L2 = (SHX * SHX + SHZ * SHZ) * h * h, u = clamp((px * SHX * h + pz * SHZ * h) / L2), ex = px - SHX * h * u, ez = pz - SHZ * h * u; if (ex * ex + ez * ez < (h > 3 ? 0.02 : 0.06)) b *= 0.45; }
          const RAMP = ":=+*#%%@@";
          G.set(x, y, crack ? "-" : RAMP[Math.min(8, Math.floor(b * 9))], hsl(38, 7, crack ? 40 : 48 + b * 40), -tt);
          continue;
        }
      }
      const az = Math.atan2(d[0], -d[2]), el = Math.asin(d[1] / dn);
      let done = false;
      for (const k of [2, 1, 0]) {
        const h = skyline(az, k);
        if (el < h) {
          const n = fbm(az * 90, el * 160, 59 + k), lit = Math.sin(az * 37 + k) > 0;
          const l = [74, 64, 54][k] - (h - el) * [30, 60, 80][k] + (lit ? 7 : 0);
          G.set(x, y, k === 2 ? (n > 0.55 ? "|" : n > 0.42 ? "!" : ":") : n > 0.5 ? "%" : "#", hsl(212, [30, 28, 24][k], clamp(l, 34, 84)), -1e5 - k);
          done = true; break;
        }
      }
      if (done) continue;
      if (el < 0) { G.set(x, y, hash(x, y, 60) > 0.5 ? "~" : "-", hsl(210, 35, 62 + el * 60), -1.2e5); continue; }   // Dunst im Tal
      const sa = Math.acos(clamp(dot(d, SUN) / dn, -1, 1)), k = clamp(el / 0.6);
      const con = Math.abs(el - (0.3 + 0.1 * Math.sin(az * 1.3))) < 0.004 && hash(x, 0, 61) > 0.2;
      let ch = hash(x, y, 62) > 0.5 ? "=" : "+", col = hsl(214, 65 - k * 10, 74 - k * 26);
      if (con) { ch = "-"; col = hsl(0, 0, 92); }
      if (sa < 0.25) { const g = 1 - sa / 0.25; col = hsl(205, 60 - g * 50, 66 + g * 30); if (sa < 0.035) { ch = "@"; col = "#fffef0"; } }
      G.set(x, y, ch, col, -2e5);
    }
    // Sonnenstrahlen und Linsenreflexe
    const sv = cam.rotN(SUN);
    if (sv[2] < -0.1) {
      const sx = W / 2 + F * sv[0] / -sv[2], sy = cyS - F * sv[1] / -sv[2] * 0.6;
      for (let r = 0; r < 12; r++) { const a = r / 12 * Math.PI * 2 + 0.2, L = (r % 2 ? 14 : 26) * (0.85 + 0.15 * Math.sin(T * 2 + r)); for (let k = 3; k < L; k++) G.set(sx + Math.cos(a) * k / 0.6 * 0.6, sy + Math.sin(a) * k * 0.6, Math.abs(Math.cos(a)) > 0.8 ? "-" : Math.abs(Math.sin(a)) > 0.8 ? "|" : Math.cos(a) * Math.sin(a) > 0 ? "\\" : "/", `rgba(255,255,235,${0.6 * (1 - k / L)})`, -1.9e5); }
      for (let f = 1; f <= 4; f++) { const q = f * 0.45, fx = sx + (W / 2 - sx) * q * 2, fy = sy + (cyS - sy) * q * 2; ASCII.disc(G, fx, fy, 1 + f * 0.6, 0.7 + f * 0.4, () => ["o", ["rgba(120,255,200,.35)", "rgba(160,200,255,.3)", "rgba(255,220,160,.3)", "rgba(200,160,255,.3)"][f - 1]], 1e4); }
    }
    // Figuren und Kreuz als Punktwolken
    const pts = [];
    for (const p of CROSS) pts.push(p);
    const person = (pos, hd, o) => {
      const f = [Math.cos(hd), 0, Math.sin(hd)], r = [-Math.sin(hd), 0, Math.cos(hd)], k = o.k;
      const Lw = (lx, ly, lz) => [pos[0] + r[0] * lx + f[0] * lz, ly, pos[1] + r[2] * lx + f[2] * lz];
      const add_ = (arr, cfn) => { for (const q of arr) { q.c = cfn ? cfn(q.p) : q.c; pts.push(q); } };
      const tmp = () => [];
      const ph = o.phase;
      for (const sx of [-1, 1]) {
        const hip = Lw(sx * 0.1, 0.92 * k, 0), pp = ph + (sx > 0 ? Math.PI : 0);
        const foot = o.walking ? Lw(sx * 0.11, 0.07 + Math.max(0, Math.sin(pp)) * 0.12, Math.cos(pp) * 0.26) : Lw(sx * 0.12, 0.07, 0.02);
        const knee = ik(hip, foot, 0.45 * k, 0.45 * k, f);
        const a1 = tmp(); tube(a1, hip, knee, 0.085, 0.07, o.legs, { dens: 30 }); tube(a1, knee, foot, 0.065, 0.05, o.legs2 || o.legs, { dens: 30 }); add_(a1);
        const sh = tmp(); ellipsoid(sh, add(foot, mul(f, 0.05)), [0.06, 0.05, 0.06], { h: 0, s: 0, l: 92 }, { den: 2400 }); add_(sh);
      }
      const hipC = Lw(0, 0.9 * k, 0), chest = Lw(0, 1.4 * k, 0);
      const tor = tmp(); tube(tor, hipC, chest, 0.17, 0.185, o.shirt, { dens: 28 }); ellipsoid(tor, add(chest, [0, -0.02, 0]), [0.21, 0.11, 0.21], o.shirt, { den: 2000 }); add_(tor, o.shirtFn);
      for (const sx of [-1, 1]) {
        const sh = Lw(sx * 0.2, 1.38 * k, 0);
        let hand = o.walking ? Lw(sx * 0.25, 0.86 * k, Math.sin(ph + (sx > 0 ? 0 : Math.PI)) * 0.2) : Lw(sx * 0.24, 0.82 * k, 0.05);
        if (o.hug > 0 && o.hugT) hand = add(mul(hand, 1 - o.hug), mul(o.hugT(sx), o.hug));
        const el = ik(sh, hand, 0.3 * k, 0.29 * k, add(mul(r, sx), [0, -0.6, 0]));
        const a = tmp(); tube(a, sh, el, 0.055, 0.05, o.shirt, { dens: 30 }); tube(a, el, hand, 0.05, 0.045, o.shirt, { dens: 30 }); add_(a, o.shirtFn);
        const hnd = tmp(); ellipsoid(hnd, hand, [0.045, 0.045, 0.045], SKIN, { den: 2600 }); add_(hnd);
      }
      const hc = Lw(0, 1.62 * k, 0.02);
      const nk = tmp(); tube(nk, add(chest, [0, 0.05, 0]), add(hc, [0, -0.1, 0]), 0.05, 0.05, SKIN, { dens: 34 }); ellipsoid(nk, hc, [0.1, 0.12, 0.11], SKIN, { den: 2400 }); add_(nk);
      const cp_ = tmp(); ellipsoid(cp_, add(hc, [0, 0.05, 0]), [0.112, 0.08, 0.118], o.cap, { den: 2600, keep: (p, dd) => dd[1] > -0.1 });
      ellipsoid(cp_, add(Lw(0, 1.62 * k + 0.03, o.capBack ? -0.14 : 0.16), [0, 0, 0]), [0.08, 0.012, 0.08], o.cap, { den: 3000 }); add_(cp_);
      if (o.ponytail) { const pt = tmp(), a = Lw(0, 1.6 * k, -0.12), m = Lw(Math.sin(T * 2) * 0.03, 1.4 * k, -0.18), e = Lw(Math.sin(T * 2 + 1) * 0.05, 1.22 * k, -0.17); tube(pt, a, m, 0.045, 0.04, BLOND, { dens: 40 }); tube(pt, m, e, 0.04, 0.015, BLOND, { dens: 40 }); add_(pt); }
      return { f, r };
    };
    // er: Streifenshirt mit gelbem Aufdruck hinten, graue Shorts, Kappe rückwärts
    const herToHim = Math.atan2(her[1] - HIM[1], her[0] - HIM[0]);
    const himHd = lerp(-Math.PI / 2, herToHim, smooth(4.2, 6.2, lt));
    const fH = [Math.cos(himHd), 0, Math.sin(himHd)];
    person(HIM, himHd, {
      k: 1, walking: false, phase: 0, legs: { h: 215, s: 6, l: 46 }, legs2: SKIN, shirt: { h: 0, s: 0, l: 92 }, cap: { h: 222, s: 30, l: 32 }, capBack: true, hug,
      shirtFn: p => { const rel = sub(p, [HIM[0], 1.3, HIM[1]]); if (dot(rel, fH) < -0.12 && p[1] > 1.18 && p[1] < 1.32 && Math.abs(rel[0] * fH[2] - rel[2] * fH[0]) < 0.12) return { h: 58, s: 95, l: 55 }; return Math.floor(p[1] / 0.055) % 2 ? { h: 0, s: 0, l: 93 } : { h: 225, s: 30, l: 22 }; },
      hugT: sx => [her[0] + sx * 0.18 * Math.sin(himHd) + Math.cos(himHd) * 0.1, 1.05, her[1] - sx * 0.18 * Math.cos(himHd) + Math.sin(himHd) * 0.1],
    });
    // sie: weiße Jacke, graue Leggings, Kappe, Pferdeschwanz
    const herHd = walking ? Math.atan2(END[1] - START[1], END[0] - START[0]) : Math.atan2(HIM[1] - her[1], HIM[0] - her[0]);
    person(her, herHd, {
      k: 0.94, walking, phase: lt * 7.5, legs: { h: 220, s: 6, l: 40 }, shirt: { h: 40, s: 10, l: 95 }, cap: { h: 90, s: 8, l: 58 }, capBack: false, ponytail: true, hug,
      hugT: sx => [HIM[0] + sx * 0.17 * -Math.sin(herHd) + Math.cos(herHd) * 0.12, 1.36, HIM[1] + sx * 0.17 * Math.cos(herHd) + Math.sin(herHd) * 0.12],
    });
    // Wanderer in Blau in der Ferne
    person([5.6, -3.2], -2.6, { k: 0.95, walking: false, phase: 0, legs: { h: 215, s: 10, l: 30 }, shirt: { h: 210, s: 75, l: 48 }, cap: { h: 215, s: 20, l: 30 } });
    const RAMP = ":-=+*%#@";
    for (const pt of pts) {
      const q = cam.project(pt.p); if (!q) continue;
      const nc = cam.rotN(pt.n); if (nc[2] < -0.2) continue;
      const c = pt.c, dif = light(nc, Lc, false), rim = Math.pow(1 - Math.abs(nc[2]), 3) * 0.35;
      let b = clamp(0.5 + dif * 0.45 + rim), l = c.l * (0.72 + b * 0.4);
      if (c.metal) { const spec = Math.pow(clamp(dot(nc, cam.rotN(nrm([0.2, 0.9, 0.3])))), 6); l = 42 + b * 30 + spec * 25; }
      G.set(q[0], q[1], RAMP[Math.min(7, Math.floor(b * 8))], hsl(c.h, c.s, Math.min(96, l)), q[2] + 0.02);
    }
    // Herzchen bei der Umarmung
    if (hug > 0.5) for (let i = 0; i < 9; i++) {
      const age = ((lt * 0.35 + i / 9) % 1), q = cam.project([1.5 + Math.sin(i * 2 + age * 5) * 0.4, 1.9 + age * 1.6, 0.56]);
      if (q) G.set(q[0], q[1], "♥", `hsla(${345 + i * 3},90%,66%,${Math.sin(age * Math.PI) * hug})`, q[2] + 1);
    }
  };

  // ======================= Wand mit Polaroids =======================
  const grids = {};
  const scenes = [sceneA1, sceneA2, sceneB, sceneC, sceneD, sceneE, null];

  registerDay(17, {
    cols: 160, rows: 90, vary: true,
    caption: "Türchen 17",
    frame(g, T) {
      const { clamp } = ASCII, { hsl } = ASCII.S3;
      const W = g.cols, R = g.rows, t = T % LOOP;
      if (t >= T3D + 0.05) {
        summit(g, t - T3D, T);
        // Ende: Blitz wie beim Fotografieren, dann zurück zur Wand
        const fl = smooth(LOOP - 1.4, LOOP - 0.2, t);
        if (fl > 0) for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) if (hash(x, y, 70) < fl) g.set(x, y, "█", hsl(40, 30, 94), 1e7);
        return;
      }
      const [camX, camY, Z] = camAt(t);
      const focus = clamp((Z - 1.4) / 2.6);
      // sichtbare Polaroid-Szenen rendern
      const vis = CARDS.map(c => { const sx = (c.x - camX) * Z + W / 2, half = CW * Z / 2 + 4; return sx + half > 0 && sx - half < W; });
      CARDS.forEach((c, i) => {
        if (!vis[i]) return;
        if (!grids[i]) grids[i] = i === 6 ? ASCII.createGrid(160, 90) : ASCII.createGrid(SW, SH);
        const G = grids[i]; G.clear();
        if (i === 6) summit(G, 0, T); else scenes[i](G, T + i * 3);
      });
      // Wand, Lichterkette, Karten – pro Bildschirmzelle
      const tilts = CARDS.map((c, i) => c.tilt * (1 - focus) + 0.025 * Math.sin(T * 0.8 + i * 1.7) * (1 - focus));
      for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
        const wx = camX + (x - W / 2) / Z, wy = camY + (y - R / 2) / Z;
        let ch = null, col = null;
        for (let i = 0; i < CARDS.length && !ch; i++) {
          if (!vis[i]) continue;
          const c = CARDS[i], a = tilts[i], ux = (wx - c.x) * 0.6, uy = wy - c.py;
          const lx = (ux * Math.cos(-a) - uy * Math.sin(-a)) / 0.6, ly = ux * Math.sin(-a) + uy * Math.cos(-a);
          if (Math.abs(lx) <= 1.1 && ly > -1.2 && ly < 1.4) { ch = ly < 0.2 ? "▓" : "▒"; col = hsl(30, 45, 45 + ly * 8); continue; }   // Holzklammer
          const cx0 = -CW / 2, cy0 = 1.0;
          if (lx < cx0 || lx > CW / 2 || ly < cy0 || ly > cy0 + CH) continue;
          const ix = lx - (cx0 + 1.5), iy = ly - (cy0 + 1.6);
          if (ix >= 0 && ix < IW && iy >= 0 && iy < IH) {
            const G = grids[i]; if (!G) continue;
            const sx = Math.min(G.cols - 1, Math.floor(ix / IW * G.cols)), sy = Math.min(G.rows - 1, Math.floor(iy / IH * G.rows)), k = sy * G.cols + sx;
            ch = G.ch[k] || " "; col = G.col[k] || "#000";
            if (ch === " ") { ch = "·"; col = "rgba(0,0,0,0)"; }
          } else { ch = "█"; col = hsl(45, 18, 91 - (ly - cy0) * 0.2 - (hash(Math.floor(lx * 2), Math.floor(ly * 2), 71) > 0.8 ? 3 : 0)); }
        }
        if (!ch) {
          const sy_ = stringY(wx), ds = Math.abs(wy - sy_);
          let bulb = null;
          const bi = Math.round(wx / 7), bx = bi * 7, by = stringY(bx) + 0.9, bd = Math.hypot((wx - bx) * 0.6, wy - by);
          const hue = [45, 40, 30, 50][((bi % 4) + 4) % 4], tw = 0.75 + 0.25 * Math.sin(T * 2 + bi * 1.3);
          if (bd < 0.55) bulb = ["●", hsl(hue, 100, 72 * tw + 10)];
          else if (bd < 2.6) bulb = [bd < 1.4 ? "*" : "·", `hsla(${hue},100%,70%,${(1 - bd / 2.6) * 0.6 * tw})`];
          if (bulb) [ch, col] = bulb;
          else if (ds < 0.28) { ch = "~"; col = hsl(35, 30, 40); }
          else {                                                            // Wand: dunkles Ziegelmuster im warmen Licht
            const row = Math.floor(wy / 2), off = row % 2 ? 2.5 : 0, joint = (wy % 2) < 0.25 || ((wx + off) % 5) < 0.35;
            const glow = Math.max(0, 1 - Math.abs(wy - stringY(wx)) / 22);
            ch = joint ? "." : hash(Math.floor((wx + off) / 5), row, 72) > 0.5 ? "▒" : "░";
            col = hsl(lerp(250, 25, glow * 0.7), 22, (joint ? 8 : 15) + glow * 12);
          }
        }
        g.set(x, y, ch, col, 0);
      }
      // Bildunterschriften (handschriftlich) ab mittlerem Zoom
      if (Z > 2) CARDS.forEach((c, i) => {
        if (!vis[i]) return;
        const sy = (c.py + 1 + 1.6 + IH + 1.8 - camY) * Z + R / 2, sx = (c.x - camX) * Z + W / 2;
        if (Z < 3.4) { for (let k = 0; k < c.cap.length; k++) if (c.cap[k] !== " ") g.set(Math.round(sx - c.cap.length / 2) + k, Math.round(sy), c.cap[k], hsl(225, 45, 32), 5); return; }
        const bn = c.bn || (c.bn = ASCII.banner(c.cap, 9, "italic bold 64px 'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive"));
        const ox = Math.round(sx - bn.cols / 2), oy = Math.round(sy - bn.rows / 2 + 1);
        for (const [q, r, v] of bn.cells) if (v > 0.3) g.set(ox + q, oy + r, v > 0.65 ? "▓" : "▒", hsl(225, 50, 34 - v * 8), 5);
      });
      // Anfang: Blitz klingt ab
      const fl = 1 - smooth(0, 1.2, t);
      if (fl > 0) for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) if (hash(x, y, 70) < fl) g.set(x, y, "█", hsl(40, 30, 94), 1e7);
    },
  });
})();
