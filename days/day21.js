// Türchen 21: Basketball in der runden Halle in Bologna, vom Oberrang aus gesehen. Kuppel mit Stahlgitter und
// Lichterkranz, volle Ränge, der Würfel mit der Anzeige über dem Mittelkreis, und unten spielen Virtus (schwarz)
// und Trieste (weiß/rot). Bei jedem Dreier brüllt einer "TRRRRRIPLAAA": die Schrift blitzt auf, das Bild wackelt,
// die Halle springt.
(() => {
  const { hash, clamp, ease } = ASCII;
  const W = 170, R = 100;
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;

  // ---------- Halle (Meter): Spielfeld 28 x 15, rote Fläche drumherum, Ränge als abgerundetes Rechteck ----------
  const R0 = 17.5, R1 = 27, R2 = 40;                      // Unterrang ab R0, Balkon bei R1, Oberrang bis R2
  const H1 = 9.5, HB = 1.8;                               // Höhe Unterrang oben, Balkonbrüstung
  const rr = (x, z) => Math.pow(Math.pow(Math.abs(x), 4) + Math.pow(Math.abs(z) / 0.72, 4), 0.25);   // "Radius"
  const tierH = r => {
    if (r < R0) return 0;
    if (r < R1) return Math.floor((r - R0) / 0.85) * 0.85 * (H1 / (R1 - R0)) + 0.4;
    if (r < R1 + 0.7) return H1 + HB;                      // Balkonbrüstung (LED-Band)
    if (r < R2) return H1 + 1.2 + Math.floor((r - R1 - 0.7) / 0.85) * 0.85 * 0.45;
    return 60;                                             // Außenwand
  };
  const domeH = (x, z) => { const r = rr(x, z); return 31 - 0.0085 * r * r; };
  const HOOP = 14 - 1.575;                                 // Korbmitte von der Mittellinie

  // ---------- Kamera: Oberrang, schaut schräg aufs Feld ----------
  const CAM = { yaw: 0.62, pitch: 0.5, dist: 38, F: 165, at: [0.5, 0, 0.5] };
  const cyS = R * 0.6;
  const cyw = Math.cos(CAM.yaw), syw = Math.sin(CAM.yaw), cp = Math.cos(CAM.pitch), sp = Math.sin(CAM.pitch);
  const toWorld = (X, Y, Z) => { const y = Y * cp + Z * sp, Z1 = -Y * sp + Z * cp; return [X * cyw + Z1 * syw, y, -X * syw + Z1 * cyw]; };
  const C = (() => { const o = toWorld(0, 0, CAM.dist); return [CAM.at[0] + o[0], CAM.at[1] + o[1], CAM.at[2] + o[2]]; })();
  let cam = null;

  // ---------- Text in ein Kästchen einpassen ----------
  const fitText = (text, cols, rows, font) => {
    const c = document.createElement("canvas"), ctx = c.getContext("2d");
    ctx.font = font; const w = Math.ceil(ctx.measureText(text).width) + 40;
    c.width = w; c.height = 200; ctx.font = font; ctx.fillStyle = "#fff"; ctx.textBaseline = "middle"; ctx.fillText(text, 20, 100);
    const d = ctx.getImageData(0, 0, w, 200).data;
    let x0 = w, x1 = 0, y0 = 200, y1 = 0;
    for (let y = 0; y < 200; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const cw = (x1 - x0 + 1) / cols, chh = (y1 - y0 + 1) / rows, cells = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      let sum = 0, n = 0;
      for (let y = Math.floor(y0 + r * chh); y < y0 + (r + 1) * chh; y++) for (let x = Math.floor(x0 + q * cw); x < x0 + (q + 1) * cw; x++) { sum += d[(y * w + x) * 4 + 3]; n++; }
      cells[r * cols + q] = sum / Math.max(1, n) / 255;
    }
    // Spaltengrenzen der einzelnen Buchstaben (für das Einblenden Buchstabe für Buchstabe)
    const xb = [...text].map((_, i) => (20 + ctx.measureText(text.slice(0, i)).width - x0) / cw).concat([cols + 1]);
    return { cols, rows, cells, xb };
  };

  // ---------- Feste Szene einmal per Strahl berechnen ----------
  let BG = null;
  const CROWD_COLS = [[0, 0, 9], [0, 0, 12], [0, 0, 7], [0, 0, 15], [0, 0, 10], [0, 0, 70], [220, 10, 28], [0, 0, 9], [48, 80, 45], [0, 0, 45], [30, 20, 25], [0, 0, 11], [210, 25, 22]];
  const SKIN = [[25, 45, 66], [22, 40, 55], [28, 35, 40], [20, 30, 25]];
  function buildBG() {
    const { hsl } = ASCII.S3;
    const N = W * R;
    BG = { ch: new Array(N).fill(" "), col: new Array(N).fill(null), z: new Float32Array(N).fill(-1e9), crowd: new Uint8Array(N), seed: new Float32Array(N), light: [] };
    const set = (i, ch, col, z) => { BG.ch[i] = ch; BG.col[i] = col; BG.z[i] = z; };
    for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, d = toWorld((x - W / 2) / CAM.F, (cyS - y) / (0.6 * CAM.F), -1);
      let t = 0.4, hit = 0, p = null, prev = 0.4;
      while (t < 140) {
        p = [C[0] + d[0] * t, C[1] + d[1] * t, C[2] + d[2] * t];
        if (p[1] <= tierH(rr(p[0], p[2]))) { hit = 1; break; }
        if (p[1] >= domeH(p[0], p[2])) { hit = 2; break; }
        prev = t; t += 0.12 + t * 0.012;
      }
      if (!hit) continue;
      // Rand genauer suchen
      let a = prev, b = t;
      for (let k = 0; k < 8; k++) { const m = (a + b) / 2, q = [C[0] + d[0] * m, C[1] + d[1] * m, C[2] + d[2] * m]; const inside = hit === 1 ? q[1] <= tierH(rr(q[0], q[2])) : q[1] >= domeH(q[0], q[2]); if (inside) b = m; else a = m; }
      t = b; p = [C[0] + d[0] * t, C[1] + d[1] * t, C[2] + d[2] * t];
      const [px, py, pz] = p, r = rr(px, pz), ang = Math.atan2(pz, px), pix = t / CAM.F;           // Größe einer Zelle in Metern
      if (hit === 2) {
        // Kuppel: radiale Rippen, Ringe, Gitterdiagonalen, Lichterkranz
        const rad = Math.hypot(px, pz), na = 40, fa = ((ang / (Math.PI * 2) * na) % 1 + 1) % 1;
        const rib = Math.min(fa, 1 - fa) * rad * Math.PI * 2 / na < Math.max(0.18, pix * 0.7);
        const ring = Math.abs(((rad / 3.2) % 1) - 0.5) > 0.5 - Math.max(0.05, pix * 0.6 / 3.2);
        const lat = Math.abs(((ang * rad * 0.9 + rad * 0.6) % 2.4 + 2.4) % 2.4 - 1.2) < pix * 0.6 || Math.abs(((ang * rad * 0.9 - rad * 0.6) % 2.4 + 2.4) % 2.4 - 1.2) < pix * 0.6;
        const dim = 10 + 10 * clamp(1 - rad / 45);
        if (rib) set(i, ang % 0.5 > 0.25 ? "|" : "/", hsl(220, 6, dim + 20), -t);
        else if (ring) set(i, "=", hsl(220, 6, dim + 16), -t);
        else if (lat) set(i, "x", hsl(220, 5, dim + 8), -t);
        else set(i, hash(x, y, 3) > 0.7 ? "." : " ", hsl(225, 10, dim), -t);
        if (rad < 4.5) set(i, rad < 1.4 ? "@" : "#", hsl(220, 6, 30), -t);       // Mittelnabe
        continue;
      }
      if (r < R0 - 0.01) {
        // Hallenboden: Spielfeld, rote Fläche, Rest dunkel
        const ax = Math.abs(px), az = Math.abs(pz), lw = Math.max(0.07, pix * 0.5 / Math.max(0.35, -d[1]));
        let ch, col;
        if (ax <= 16.2 && az <= 9.6) {
          const inCourt = ax <= 14 && az <= 7.5;
          const hx = HOOP * Math.sign(px || 1), dh = Math.hypot(px - hx, pz);
          const line =
            (Math.abs(ax - 14) < lw && az <= 7.5 + lw) || (Math.abs(az - 7.5) < lw && ax <= 14 + lw) ||          // Außenlinien
            (Math.abs(px) < lw && az <= 7.5) || Math.abs(Math.hypot(px, pz) - 1.8) < lw ||                         // Mittellinie, Mittelkreis
            (ax > 14 - 5.8 - lw && ax <= 14 && Math.abs(az - 2.45) < lw) || (Math.abs(ax - (14 - 5.8)) < lw && az <= 2.45) ||   // Zone
            (Math.abs(Math.hypot(ax - (14 - 5.8), pz) - 1.8) < lw && ax <= 14 - 5.8) ||                               // Freiwurfkreis
            (Math.abs(dh - 6.75) < lw && az <= 6.6 && ax <= HOOP + 0.5) || (Math.abs(az - 6.6) < lw && ax > HOOP + 0.3 && ax <= 14);  // Dreierlinie
          if (!inCourt) { ch = "█"; col = line ? "#f4f0ea" : hsl(357, 78, 42 + 6 * hash(x, y, 4)); }
          else if (line) { ch = "█"; col = "#f6f3ee"; }
          else if (Math.hypot(px, pz) < 1.5) { ch = "█"; col = hsl(0, 0, 12); }                                   // schwarzes Logo im Mittelkreis
          else {
            const plank = Math.floor(pz * 2.2), grain = hash(Math.floor(px * 0.7 + plank * 3), plank, 5);
            ch = "█"; col = hsl(36, 52, 56 + grain * 8 - (Math.abs(pz) > 7.3 ? 4 : 0));
          }
        } else {
          ch = hash(x, y, 6) > 0.6 ? "▒" : "▓"; col = hsl(30, 20, 22 + 8 * hash(x, y, 7));                         // Boden um das Feld
          if (az > 9.6 && az < 11.2 && ax < 8) { ch = "█"; col = hsl(0, 0, 10); }                                 // Kampfgericht
          if (az > 10 && ax > 2 && ax < 14 && hash(Math.floor(px), 1, 8) > 0.4 && az < 11) { ch = "●"; col = hsl(25, 15, 18); }
        }
        set(i, ch, col, -t);
        continue;
      }
      // Ränge, Balkon, Außenwand
      const sec = ((ang / (Math.PI * 2) * 16) % 1 + 1) % 1, aisle = Math.min(sec, 1 - sec) * r * Math.PI * 2 / 16 < Math.max(0.7, pix * 0.8);
      if (r >= R1 && r < R1 + 0.7 && py > H1 - 0.05) {
        set(i, "█", hsl(0, 0, 6), -t);
        continue;
      }
      if (r >= R2) { set(i, hash(x, y, 9) > 0.96 ? "▪" : "▒", hash(x, y, 9) > 0.96 ? hsl(130, 70, 45) : hsl(220, 8, 12), -t); continue; }
      if (aisle) { set(i, "=", hsl(220, 5, 30 + 10 * hash(x, y, 10)), -t); continue; }
      // Zuschauer: Kopf oder Körper, je nach Lage in der Reihe; einige leere rote Sitze
      const rowF = (((r < R1 ? r - R0 : r - R1 - 0.7) / 0.85) % 1 + 1) % 1;
      const empty = r < R1 && ang > -0.7 && ang < -0.05 && r < 23 && hash(Math.floor(ang * 60), Math.floor(r), 11) > 0.35;
      if (empty) { set(i, rowF < 0.5 ? "▄" : "▀", hsl(357, 70, 38), -t); continue; }
      const sd = hash(x, y, 12);
      BG.crowd[i] = 1; BG.seed[i] = sd;
      if (rowF < 0.24) { const s = SKIN[Math.floor(sd * 4)]; set(i, sd > 0.5 ? "●" : "•", hsl(s[0], s[1] * 0.5, s[2] * 0.42), -t); }
      else { const c = CROWD_COLS[Math.floor(hash(x, y, 13) * CROWD_COLS.length)]; set(i, sd > 0.5 ? "█" : "▓", hsl(c[0], c[1], c[2] * 0.8), -t); }
    }
    // Laufschrift auf dem Balkonband: Punkte entlang des Bandes projizieren, nur wo das Band sichtbar ist
    {
      const cam0 = ASCII.S3.camera({ yaw: CAM.yaw, pitch: CAM.pitch, dist: CAM.dist, F: CAM.F, cx: W / 2, cy: cyS, at: CAM.at });
      const txt = "FOREVER BO · VIRTUS · BOLOGNA · V NERE · ";
      let last = -1, L = 0;
      for (let a = -Math.PI; a < Math.PI; a += 0.0005) {
        const c = Math.cos(a), sn = Math.sin(a), r0 = R1 - 0.02;
        const x = r0 * Math.sign(c) * Math.sqrt(Math.abs(c)), z = 0.72 * r0 * Math.sign(sn) * Math.sqrt(Math.abs(sn));
        const q = cam0.project([x, H1 + HB * 0.55, z]); if (!q) continue;
        const qx = Math.round(q[0]), qy = Math.round(q[1]); if (qx < 0 || qy < 0 || qx >= W || qy >= R) continue;
        const idx = qy * W + qx;
        if (Math.abs(BG.z[idx] - q[2]) > 1.2 || idx === last || (C[0] - x) * -x + (C[2] - z) * -z / 0.52 < 0) continue;
        last = idx; const ch = txt[L++ % txt.length];
        if (ch !== " ") { BG.ch[idx] = ch; BG.col[idx] = ch === "·" ? hsl(48, 90, 60) : "#f2f2f2"; }
      }
    }
    // Lichterkranz unter der Kuppel
    for (let k = 0; k < 44; k++) {
      const a = k / 44 * Math.PI * 2, rad = 30 + (k % 2) * 0.8;
      BG.light.push([Math.cos(a) * rad, domeH(Math.cos(a) * rad, Math.sin(a) * rad) - 0.4, Math.sin(a) * rad]);
    }
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; BG.light.push([Math.cos(a) * 14, domeH(Math.cos(a) * 14, Math.sin(a) * 14) - 0.4, Math.sin(a) * 14]); }
  }

  // ---------- Spiel: abwechselnde Angriffe, Pässe, Wurf ----------
  const POSS = 12;
  // Team 0 = Virtus (schwarz) greift +x an, Team 1 = Trieste (weiß) greift -x an
  const shotType = k => (k % 2 === 0 ? (k % 4 === 0 || hash(k, 1, 20) > 0.45 ? 3 : 2) : (hash(k, 2, 20) > 0.55 ? 3 : 2));
  const SPOTS = [[-6.9, 0], [-5.3, 4.6], [-5.3, -4.6], [-0.6, 6.55], [-0.6, -6.55]];   // relativ zum Korb (dx in Angriffsrichtung)
  const offPos = (k, j, tt) => {
    const side = k % 2 === 0 ? 1 : -1, s = SPOTS[(j + k) % 5];
    const wob = [Math.sin(tt * 0.9 + j * 2 + k) * 0.8, Math.cos(tt * 0.7 + j * 3) * 0.7];
    return [side * (HOOP + s[0] * 1.02 + wob[0] * 0.5), side * (s[1] + wob[1])];
  };
  const defPos = (k, j, tt) => { const side = k % 2 === 0 ? 1 : -1, o = offPos(k, j, tt); return [lerp(o[0], side * HOOP, 0.28) + Math.sin(tt * 1.3 + j) * 0.3, o[1] * 0.75]; };
  const holder = (k, n) => n === 0 ? (k * 3) % 5 : (holder(k, n - 1) + 1 + Math.floor(hash(k, n, 21) * 4)) % 5;
  // Lage aller 10 Spieler zur Zeit tt im Angriff k (ohne Übergang)
  const rawPlayers = (k, tt) => {
    const off = k % 2, P = [];
    const shooter = holder(k, 4), lay = shotType(k) === 2, side = k % 2 === 0 ? 1 : -1;
    for (let j = 0; j < 5; j++) {
      let o = offPos(k, j, tt);
      if (lay && j === shooter) { const g = smooth(7.6, 9.2, tt); o = [lerp(o[0], side * (HOOP - 0.6), g), lerp(o[1], 0.4, g)]; }
      let d = defPos(k, j, tt);
      if (lay && j === shooter) d = [lerp(d[0], side * (HOOP - 1.2), smooth(7.6, 9.2, tt)), lerp(d[1], -0.6, smooth(7.6, 9.2, tt))];
      P[off * 5 + j] = o; P[(1 - off) * 5 + j] = d;
    }
    return P;
  };
  const players = T => {
    const k = Math.floor(T / POSS), tt = T - k * POSS;
    const P = rawPlayers(k, tt);
    if (tt < 2.2 && k > 0) { const prev = rawPlayers(k - 1, POSS), g = ease(tt / 2.2); return P.map((p, i) => [lerp(prev[i][0], p[0], g), lerp(prev[i][1], p[1], g)]); }
    return P;
  };
  const score = k => { let a = 64, b = 61; for (let i = 0; i < k; i++) if (i % 2 === 0) a += shotType(i); else b += shotType(i); return [a, b]; };

  let TRIP = null;
  registerDay(21, {
    cols: W, rows: R, vary: false,
    caption: "Türchen 21 · Virtus in der Halle",
    frame(g, T) {
      T = Math.max(0, T);                                    // erster Frame kann minimal negativ sein
      const { hsl } = ASCII.S3;
      if (!BG) { buildBG(); cam = ASCII.S3.camera({ yaw: CAM.yaw, pitch: CAM.pitch, dist: CAM.dist, F: CAM.F, cx: W / 2, cy: cyS, at: CAM.at }); }
      if (!TRIP) { const f = "900 120px 'Arial Black', Impact, 'Helvetica Neue', Arial, sans-serif"; TRIP = [fitText("TRRRRRRRRRRRR", 160, 18, f), fitText("RRRRRRIPLAAA!", 160, 18, f)]; }
      const k = Math.floor(T / POSS), tt = T - k * POSS, team = k % 2, side = team === 0 ? 1 : -1, st = shotType(k);
      const made = tt >= 9.55, tripla = st === 3 ? clamp((tt - 9.55) / 2.4) : 0, trOn = tripla > 0 && tripla < 1;
      const ts = tripla * 2.4, IP = 1.45;                    // Sekunden seit dem Treffer; ab IP steht "IPLAAA!" da
      const hype = trOn && ts > IP ? Math.max(0, 1 - (ts - IP) / 1.3) : 0;

      // ---------- Hintergrund aus dem Speicher, Zuschauer bewegen sich ----------
      const N = W * R;
      for (let i = 0; i < N; i++) {
        let ch = BG.ch[i], col = BG.col[i];
        if (BG.crowd[i]) {
          const s = BG.seed[i];
          if (hype > 0 && s > 0.35) {                                           // alle springen auf, Arme hoch, Handyblitze
            if (hash(i, Math.floor(T * 5), 14) > 0.95) { ch = "Y"; col = "#e8e8e8"; }
            else if (hash(i, Math.floor(T * 6), 15) > 0.994) { ch = "*"; col = "#fffbe0"; }
          } else if (hash(i, Math.floor(T * 1.5 + s * 9), 16) > 0.995) { ch = "·"; col = "#fff6d0"; }   // vereinzelte Handylichter
        }
        g.ch[i] = ch; g.col[i] = col;
      }
      // Lichterkranz
      for (const L of BG.light) { const q = cam.project(L); if (q) { g.set(q[0], q[1], "●", "#ffffff", 1e6); g.set(q[0] - 1, q[1], "·", "rgba(255,255,255,.5)", 1e6); g.set(q[0] + 1, q[1], "·", "rgba(255,255,255,.5)", 1e6); } }

      // ---------- Körbe ----------
      const drawHoop = sgn => {
        const hx = sgn * HOOP, bx = sgn * (14 + 1.1);
        const seg = (a, b, ch, col, n = 30) => { for (let i = 0; i <= n; i++) { const q = cam.project([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), lerp(a[2], b[2], i / n)]); if (q) g.set(q[0], q[1], ch, col, q[2] + 0.3); } };
        // Ständer und Arm
        for (const dz of [-0.45, 0.45]) seg([bx, 0, dz], [bx, 2.2, dz], "█", hsl(0, 0, 22), 14);
        seg([bx, 2.2, 0], [sgn * 14.3, 3.2, 0], "=", hsl(0, 0, 30), 14);
        seg([bx, 0.3, 0], [bx + sgn * 0.6, 0.3, 0], "▄", hsl(0, 0, 18), 6);
        // Brett (durchsichtig mit weißem Rahmen)
        const bb = sgn * 14 * 0.999 - sgn * 1.2;
        for (const [a, b] of [[[bb, 2.9, -0.9], [bb, 2.9, 0.9]], [[bb, 3.95, -0.9], [bb, 3.95, 0.9]], [[bb, 2.9, -0.9], [bb, 3.95, -0.9]], [[bb, 2.9, 0.9], [bb, 3.95, 0.9]]]) seg(a, b, "·", "#e8f0f8", 20);
        // Ring und Netz
        const net = Math.max(0, 1 - Math.abs(tt - 9.6) * 3) * (sgn === side ? 1 : 0);
        for (let i = 0; i < 16; i++) {
          const a = i / 16 * Math.PI * 2, q = cam.project([hx + Math.cos(a) * 0.23, 3.05, Math.sin(a) * 0.23]); if (q) g.set(q[0], q[1], "o", hsl(20, 90, 50), q[2] + 0.4);
          const m = cam.project([hx + Math.cos(a) * 0.15, 2.65 + net * 0.15 * Math.sin(T * 40 + i), Math.sin(a) * 0.15]); if (m && i % 2 === 0) g.set(m[0], m[1], "¦", "#ffffff", m[2] + 0.35);
        }
      };
      drawHoop(1); drawHoop(-1);

      // ---------- Spieler und Schiedsrichter ----------
      const P = players(T);
      const shooter = holder(k, 4);
      const figure = (pos, kind, phase, moving) => {
        const foot = cam.project([pos[0], 0, pos[1]]), head = cam.project([pos[0], 1.95, pos[1]]); if (!foot || !head) return;
        const h = Math.max(4, Math.round(foot[1] - head[1])), x = Math.round(foot[0]), y0 = Math.round(foot[1]) - h, z = foot[2] + 3;
        const J = kind === 0 ? { shirt: hsl(0, 0, 10), trim: "#e8e8e8", shorts: hsl(0, 0, 12), skin: SKIN[2] } :
                  kind === 1 ? { shirt: "#f4f4f4", trim: hsl(357, 80, 45), shorts: "#f0f0f0", skin: SKIN[0] } :
                               { shirt: hsl(0, 0, 45), trim: hsl(0, 0, 70), shorts: hsl(0, 0, 8), skin: SKIN[1] };
        const sk = hsl(J.skin[0], J.skin[1], J.skin[2]);
        g.set(x, y0, "●", sk, z);
        const torso = Math.max(1, Math.round(h * 0.4)), legs = h - 1 - torso;
        for (let r = 1; r <= torso; r++) { g.set(x, y0 + r, "█", r === torso && kind < 2 ? J.shorts : J.shirt, z); g.set(x - 1, y0 + r, r === 1 ? "▐" : " ", J.trim, z); if (r === 1) g.set(x + 1, y0 + r, "▌", J.trim, z); }
        const stride = moving ? Math.sin(T * 9 + phase) : 0;
        for (let r = 1; r <= legs; r++) { const yy = y0 + torso + r; g.set(x + (stride > 0.3 && r === legs ? -1 : 0), yy, stride > 0.3 ? "/" : "|", sk, z); g.set(x + 1 + (stride < -0.3 && r === legs ? 1 : 0), yy, stride < -0.3 ? "\\" : "|", sk, z); }
        // Schatten
        g.set(x, Math.round(foot[1]) + 1, "▂", "rgba(0,0,0,.45)", foot[2] + 0.5);
      };
      for (let i = 0; i < 10; i++) figure(P[i], i < 5 ? 0 : 1, i * 1.7, true);
      // Schiedsrichter
      for (const [rx, rz, ph] of [[side * 4 + Math.sin(T * 0.5) * 2, 8.2, 0], [side * 11, -8.1, 2], [-side * 2, 8.4, 4]]) figure([rx, rz], 2, ph, true);

      // ---------- Ball: Pässe, dann Wurf ----------
      let ball;
      const offBase = team * 5;
      if (tt < 2.2) { const p = P[offBase + holder(k, 0)]; ball = [p[0] + 0.3, 0.5 + Math.abs(Math.sin(T * 7)) * 0.6, p[1]]; }        // Dribbling nach vorne
      else if (tt < 7.8) {
        const s = (tt - 2.2) / 1.4, n = Math.min(3, Math.floor(s)), f = s - n;
        const a = P[offBase + holder(k, n)], b = P[offBase + holder(k, n + 1)];
        if (f < 0.65) ball = [a[0] + 0.3, 0.5 + Math.abs(Math.sin(T * 7)) * 0.6, a[1]];
        else { const u = (f - 0.65) / 0.35; ball = [lerp(a[0], b[0], u), 1.4 + Math.sin(u * Math.PI) * 0.8, lerp(a[1], b[1], u)]; }
      } else if (tt < 8.6 || (st === 2 && tt < 9.0)) { const p = P[offBase + shooter]; ball = [p[0], 1.2 + (st === 2 ? smooth(8.6, 9.0, tt) : smooth(8.2, 8.6, tt)) * 1.1, p[1]]; }
      else if (tt < 9.55) {
        const p = P[offBase + shooter], t0 = st === 2 ? 9.0 : 8.6, u = smooth(0, 1, (tt - t0) / (9.55 - t0)) * 0.6 + (tt - t0) / (9.55 - t0) * 0.4;
        const apex = st === 3 ? 6.2 : 3.6;
        ball = [lerp(p[0], side * HOOP, u), lerp(2.3, 3.1, u) + Math.sin(u * Math.PI) * (apex - 2.7), lerp(p[1], 0, u)];
      } else { const u = tt - 9.55, bounce = Math.abs(Math.cos(u * 5)) * Math.max(0, 2.6 - u * 1.2); ball = [side * (HOOP - u * 0.6), Math.max(0.12, 3.0 - u * 6) + (u > 0.45 ? bounce : 0), u * 0.4]; }
      {
        const q = cam.project(ball), sh = cam.project([ball[0], 0.02, ball[2]]);
        if (sh) g.set(sh[0], sh[1], "▂", "rgba(0,0,0,.5)", sh[2] + 0.6);
        if (q) g.set(q[0], q[1], "●", hsl(22, 95, 52), q[2] + 5);
      }

      // ---------- Anzeigewürfel über dem Mittelkreis ----------
      {
        const [sa, sb] = score(made ? k + 1 : k);
        const clock = Math.max(0, 217 - Math.floor(T) % 218), cl = `${Math.floor(clock / 60)}:${String(clock % 60).padStart(2, "0")}`;
        const CY0 = 11.2, CY1 = 15.6, HW = 4.4;
        // zwei sichtbare Seiten: Gesicht = Ecke, Richtung u, Richtung v
        const faces = [[[-HW, CY1, HW], [2 * HW, 0, 0]], [[HW, CY1, HW], [0, 0, -2 * HW]], [[HW, CY1, -HW], [-2 * HW, 0, 0]], [[-HW, CY1, -HW], [0, 0, 2 * HW]]];
        for (const [o, du] of faces) {
          const nrm = [-du[2], 0, du[0]], cen = [o[0] + du[0] / 2, 0, o[2] + du[2] / 2];
          if ((C[0] - cen[0]) * nrm[0] + (C[2] - cen[2]) * nrm[2] < 0) continue;       // Rückseite
          const NU = 60, NV = 22;
          for (let a = 0; a <= NU; a++) for (let b = 0; b <= NV; b++) {
            const u = a / NU, v = b / NV;
            const p = [o[0] + du[0] * u, o[1] - (CY1 - CY0) * v, o[2] + du[2] * u], q = cam.project(p); if (!q) continue;
            let ch = "█", col = hsl(0, 0, 6);
            const frame = u < 0.02 || u > 0.98 || v < 0.04 || v > 0.96;
            if (frame) col = hsl(0, 0, 25);
                        else if (v < 0.72 && (u < 0.36 || u > 0.64)) {                          // Live-Bild: Spielfeld mit Punkten
              const uu = u < 0.36 ? u / 0.36 : (u - 0.64) / 0.36, live = hash(Math.floor(uu * 14 + T * 2), Math.floor(v * 8), 30) > 0.9;
              ch = live ? "•" : "▓"; col = live ? (hash(Math.floor(uu * 9), 1, 31) > 0.5 ? "#111" : "#fff") : (v < 0.15 ? hsl(357, 70, 45) : hsl(205, 40, 70));
            } else if (v < 0.72) {                                                    // Virtus-Logo
              const lx = (u - 0.5) / 0.14, ly = (v - 0.33) / 0.3;
              const inV = Math.abs(lx) < 1 && ly > -1 && ly < 0.9 && Math.abs(Math.abs(lx) - (ly + 1) * 0.42) < 0.17;
              ch = "█"; col = inV ? "#ffffff" : Math.hypot(lx, ly * 0.9) < 1.1 && Math.hypot(lx, ly * 0.9) > 0.95 ? "#dddddd" : hsl(0, 0, 8);
            } else { col = hsl(0, 0, 4); }
            g.set(q[0], q[1], ch, col, q[2] + 0.2);
          }
          // Spielstand in der unteren Zeile (direkt als Text)
          let s0 = cam.project([o[0] + du[0] * 0.08, CY1 - (CY1 - CY0) * 0.86, o[2] + du[2] * 0.08]);
          let s1 = cam.project([o[0] + du[0] * 0.92, CY1 - (CY1 - CY0) * 0.86, o[2] + du[2] * 0.92]);
          if (s0 && s1) {
            const cells = Math.floor(Math.abs(s1[0] - s0[0])) + 1;
            const opts = trOn ? ["TRIPLA!!", "TRIPLA", "3!"] : [`VIRTUS ${sa}  ${cl}  ${sb} TRIESTE`, `VIR ${sa} ${cl} ${sb} TRS`, `${sa} ${cl} ${sb}`, `${sa}-${sb}`];
            const txt = opts.find(o => o.length <= cells) || opts[opts.length - 1], n = txt.length;
            if (s1[0] < s0[0]) { const tmp = s0.slice(); s0.splice(0, 3, ...s1); s1.splice(0, 3, ...tmp); }
            const ty = Math.round((s0[1] + s1[1]) / 2), tx = Math.round((s0[0] + s1[0]) / 2 - n / 2);
            for (let i = 0; i < n; i++) { g.set(tx + i, ty, txt[i], /\d/.test(txt[i]) || trOn ? hsl(48, 100, 60) : "#ffffff", Math.max(s0[2], s1[2]) + 1); }
          }
        }
        // Seile/Gestänge nach oben
        for (const [x, z] of [[-HW, HW], [HW, HW], [HW, -HW], [-HW, -HW]]) for (let i = 0; i < 14; i++) { const q = cam.project([x * 0.8, CY1 + i * 1.2, z * 0.8]); if (q) g.set(q[0], q[1], "|", hsl(0, 0, 35), q[2]); }
      }

      // ---------- Köpfe der Leute direkt vor uns (unterer Bildrand) ----------
      const jump = hype > 0 ? Math.abs(Math.sin(T * 9)) * 3 * hype : 0;
      for (const [hx, hy, rx, ry, ph] of [[22, R + 4, 16, 9, 0], [62, R + 6, 14, 8, 1.3], [118, R + 5, 15, 9, 2.1], [156, R + 3, 13, 8, 0.7]]) {
        const yy = hy - jump * (0.6 + 0.4 * Math.sin(ph * 3));
        ASCII.disc(g, hx, yy, rx, ry, (dx, dy) => [dy < -0.6 && Math.abs(dx) < 0.5 ? "▓" : "█", hsl(25, 15, 6 + 6 * Math.max(0, -dy - 0.4))], 2e6);
        if (hype > 0 && ph > 1) for (const s of [-1, 1]) for (let r = 0; r < 10 * hype; r++) g.set(hx + s * (rx * 0.7 + r * 0.4), yy - ry - r, "█", hsl(25, 20, 10), 2e6);   // Arme hoch
      }

      // ---------- TRRRRIPLAAA: blitzen, zittern, wackeln ----------
      if (trOn) {
        // Buchstabe für Buchstabe: T, dann rollt ein R nach dem anderen, zum Schluss "IPLAAA!" auf einmal
        const appear = gi => gi === 0 ? 0 : gi <= 18 ? 0.1 + gi * 0.07 : IP;
        let newest = 0; for (let gi = 0; gi <= 18; gi++) if (appear(gi) <= ts) newest = gi;
        TRIP.forEach((S, li) => {
          const ox = Math.round(W / 2 - S.cols / 2), oy = Math.round(R * 0.34 + li * 21);
          for (let r = 0; r < S.rows; r++) for (let q = 0; q < S.cols; q++) {
            const v = S.cells[r * S.cols + q]; if (v < 0.45) continue;
            let li2 = 0; while (S.xb[li2 + 1] <= q + 0.5) li2++;
            const gi = li * 13 + li2, t0 = appear(gi); if (ts < t0) continue;
            const isR = gi >= 1 && gi <= 18, age = ts - t0;
            // das gerade gerollte R zittert, alle R schwingen leicht, solange gerollt wird
            const jit = gi === newest && ts < IP ? Math.round((hash(gi, Math.floor(T * 40), 41) - 0.5) * 2.4) : 0;
            const wave = isR && ts < IP + 0.3 ? Math.round(Math.sin(T * 30 + gi * 0.9) * 0.7) : 0;
            const popY = age < 0.08 ? -1 : 0;
            const x = ox + q + jit, y = oy + r + wave + popY;
            for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) g.set(x + dx, y + dy, "█", "#000000", 3e6);   // dunkler Rand
            g.set(x, y, v > 0.7 ? "█" : "▓", gi > 18 ? (r < S.rows / 2 ? "#ffe066" : "#ffc12e") : (r < S.rows / 2 ? "#ffffff" : "#dcdcdc"), 3e6 + 50);
          }
        });
        // Bild wackelt
        const shake = ts > IP ? Math.max(0, 1 - (ts - IP) / 0.5) * 1.6 : 0, sx = Math.round((hash(Math.floor(T * 30), 1, 43) - 0.5) * 2 * shake), sy = Math.round((hash(Math.floor(T * 30), 2, 43) - 0.5) * shake);
        if (sx || sy) {
          const ch = g.ch.slice(), col = g.col.slice();
          for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
            const fx = x - sx, fy = y - sy, i = y * W + x;
            if (fx < 0 || fy < 0 || fx >= W || fy >= R) { g.ch[i] = " "; g.col[i] = null; continue; }
            g.ch[i] = ch[fy * W + fx]; g.col[i] = col[fy * W + fx];
          }
        }
      }
    },
  });
})();
