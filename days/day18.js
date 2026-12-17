// Türchen 18: Bombocrep in Bologna bei Nacht. Die Ladenfront ohne Menschen: ockerfarbene Wand, rote Markise
// "BOMBOCREP★ DAL 1978", das pinke Leuchtschild, die offene Glastür mit Theke, Regalen und Kühlschrank,
// links ein Leuchtkasten und der Aufsteller "Yogurt / Frappè", rechts der Menü-Leuchtkasten mit Crêpes,
// Hörnchen und Schokolade, davor die Steinplatten mit der Regenrinne. Pinke und weiße Lichterketten blinken.
(() => {
  const { hash, clamp } = ASCII;
  const { hsl } = ASCII.S3;
  const W = 180, R = 110;
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const n2 = (x, y, sd) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi, sd), b = hash(xi + 1, yi, sd), c = hash(xi, yi + 1, sd), d = hash(xi + 1, yi + 1, sd); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, sd) => 0.5 * n2(x, y, sd) + 0.3 * n2(x * 2.1, y * 2.1, sd + 1) + 0.2 * n2(x * 4.3, y * 4.3, sd + 2);

  // ---------- Aufteilung (Spalten x, Zeilen y) ----------
  const AWN = { x0: 18, x1: 160, y0: 8, y1: 15 };                 // Markise (Volant)
  const SHUT = { x0: 44, x1: 136, y0: 16, y1: 21 };               // Rollladenkasten
  const SIGN = { x0: 36, x1: 144, y0: 22, y1: 33 };               // Leuchtschild
  const DOOR = { x0: 54, x1: 126, y0: 34, y1: 88 };               // Türöffnung
  const LBOX = { x0: 20, x1: 48, y0: 37, y1: 74 };                // Leuchtkasten links
  const MENU = { x0: 132, x1: 155, y0: 39, y1: 86 };              // Menü-Leuchtkasten rechts
  const BOARD = { x0: 4, x1: 33, y0: 58, y1: 93 };                // Aufsteller
  const PIL = 162;                                                // Steinpfeiler rechts ab dieser Spalte
  const GROUND = 91;
  const WALL = new Uint8Array(W * R);                             // Putzwand-Zellen (dort darf das Schild glühen)                                              // ab hier Gehweg

  // Lichtquellen für Wand und Boden: [x, y, Radius, Stärke, rosa?]
  const LIGHTS = [
    [90, 62, 50, 1.0, 0], [28, 20, 20, 0.9, 0], [152, 20, 20, 0.9, 0],
    [90, 28, 24, 0.75, 1], [36, 55, 16, 0.5, 0], [143, 62, 16, 0.55, 0], [90, 100, 40, 0.5, 0],
  ];

  // Text in ein festes Kästchen aus cols x rows Zellen einpassen (Tinte füllt das Kästchen genau aus)
  const fitText = (text, cols, rows, font) => {
    const c = document.createElement("canvas"), ctx = c.getContext("2d");
    ctx.font = font; const w = Math.ceil(ctx.measureText(text).width) + 40;
    c.width = w; c.height = 200; ctx.font = font; ctx.fillStyle = "#fff"; ctx.textBaseline = "middle"; ctx.fillText(text, 20, 100);
    const d = ctx.getImageData(0, 0, w, 200).data;
    let x0 = w, x1 = 0, y0 = 200, y1 = 0;
    for (let y = 0; y < 200; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const cw = (x1 - x0 + 1) / cols, chh = (y1 - y0 + 1) / rows, cells = [];
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      let sum = 0, n = 0;
      for (let y = Math.floor(y0 + r * chh); y < y0 + (r + 1) * chh; y++) for (let x = Math.floor(x0 + q * cw); x < x0 + (q + 1) * cw; x++) { sum += d[(y * w + x) * 4 + 3]; n++; }
      const v = sum / Math.max(1, n) / 255; if (v > 0.1) cells.push([q, r, v]);
    }
    return { cols, rows, cells };
  };
  let TXT = null;
  const prep = () => {
    const round = "bold 120px 'Arial Rounded MT Bold', 'Varela Round', 'Nunito', 'Helvetica Neue', Arial, sans-serif";
    TXT = {
      sign: fitText("BOMBOCREP", 74, 8, round),
      awn: fitText("BOMBOCREP", 54, 5, round),
      dal: fitText("DAL 1978", 34, 5, round),
      bombo: fitText("BOMBO", 20, 4, round),
      crepes: fitText("CREPES", 22, 4, round),
      gelato: fitText("GELATO", 15, 3, round),
      yogurt: fitText("YOGURT", 25, 5, round),
      frappe: fitText("FRAPPÈ", 25, 5, round),
    };
  };
  // Stern: Punkt (x in Einheiten, y in Zeilen) im fünfzackigen Stern um (cx, cy) mit Radius r?
  const inStar = (px, py, cx, cy, r) => {
    const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy); if (d > r) return false;
    const a = Math.atan2(dy, dx) + Math.PI / 2, seg = Math.PI * 2 / 5;
    const m = (((a + seg / 2) % seg) + seg) % seg - seg / 2;                  // Winkel zur nächsten Spitze
    const inner = r * 0.42, rr = (r * inner * Math.cos(seg / 2)) / (inner * Math.cos(Math.abs(m)) + (r - inner) * Math.cos(seg / 2) * 0 + 1e-9);
    // Kante zwischen Spitze (r) und Einbuchtung (inner) linear im Winkel
    const lim = inner + (r - inner) * (1 - Math.abs(m) / (seg / 2));
    return d <= lim;
  };

  registerDay(18, {
    cols: W, rows: R, vary: true,
    caption: "Türchen 18",
    frame(g, T) {
      if (!TXT) prep();
      // Unbewegte Teile einmal zeichnen und zwischenspeichern, pro Bild nur kopieren
      if (!CACHE) {
        const s = ASCII.createGrid(W, R); s.clear();
        paint(s, 0, true);
        CACHE = { ch: s.ch.slice(), col: s.col.slice() };
      }
      for (let i = 0; i < CACHE.ch.length; i++) { g.ch[i] = CACHE.ch[i]; g.col[i] = CACHE.col[i]; }
      paint(g, T, false);
    },
  });
  let CACHE = null;
  function paint(g, T, still) {
      const rect = (o, x, y) => x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1;
      const flick = 0.92 + 0.08 * Math.sin(T * 13) * Math.sin(T * 5.7);
      // Neon flackert ab und zu kurz (einzelner Buchstabe "C")
      const glitchT = T % 9.5, glitch = glitchT > 6.2 && glitchT < 6.9 && Math.sin(T * 60) > -0.2;

      // ---------- Licht an einer Stelle der Wand / des Bodens ----------
      const lightAt = (x, y) => {
        let w = 0, p = 0;
        for (const [lx, ly, r, k, pink] of LIGHTS) {
          const dx = (x - lx) * 0.6, dy = y - ly, e = k * Math.exp(-(dx * dx + dy * dy) / (r * r));
          if (pink) p += e * flick; else w += e;
        }
        return [w, p];
      };

      if (still) {
      // ---------- Hintergrund: Wand, Pfeiler, Bogen links, Gehweg ----------
      for (let y = 0; y < R; y++) for (let x = 0; x < W; x++) {
        const [lw, lp] = lightAt(x, y);
        if (y >= GROUND) {
          // Steinplatten: perspektivische Fugen, unten größer
          const v = (y - GROUND) / (R - GROUND);
          const rowsY = [GROUND, 95, 100, 107];
          let joint = rowsY.includes(y);
          const band = rowsY.filter(r => r <= y).length;
          const wdt = 22 + band * 8, off = band * 13;
          if ((x + off) % wdt === 0 && y !== 103 && y !== 104) joint = true;
          const grate = y >= 102 && y <= 104;
          const L = 0.3 + lw * 0.85 + lp * 0.5;
          if (grate) {
            const bar = x % 3 === 0;
            g.set(x, y, y === 102 || y === 104 ? "=" : bar ? "|" : " ", y === 102 || y === 104 ? hsl(30, 6, 22 + L * 22) : hsl(30, 5, 14 + L * 18), -100);
            continue;
          }
          const n = fbm(x * 0.15, y * 0.4, 5), spark = hash(x, y, 6) > 0.985;
          const hue = 32 - 50 * clamp(lp / (lw + lp + 0.01)), sat = 10 + 30 * clamp(lp * 1.5);
          g.set(x, y, joint ? (y === GROUND ? "_" : "-") : n > 0.78 ? "▒" : "▓",
            joint ? hsl(30, 8, 8 + L * 14) : hsl(hue, sat, Math.min(60, 12 + L * 34 + n * 4 + (1 - v) * 3)), -100);
          continue;
        }
        if (x >= PIL) {
          // Steinpfeiler (grau-beige Quader)
          const by = Math.floor(y / 6), bx = Math.floor((x - PIL + (by % 2) * 5) / 10);
          const mortar = y % 6 === 0 || (x - PIL + (by % 2) * 5) % 10 === 0 || x === PIL;
          const n = fbm(x * 0.3, y * 0.3, 7), L = 0.25 + lw * 0.6 + lp * 0.3;
          g.set(x, y, x === PIL ? "|" : mortar ? (y % 6 === 0 ? "-" : "|") : n > 0.55 ? "▓" : "▒",
            mortar ? hsl(35, 10, 12 + L * 18) : hsl(38 + 8 * hash(bx, by, 8), 14, 18 + L * 32 + n * 8), -90);
          continue;
        }
        if (x < 6) {
          // Arkadenpfeiler links im Schatten
          const n = fbm(x * 0.4, y * 0.2, 9);
          g.set(x, y, x === 5 ? "|" : n > 0.5 ? ":" : ".", hsl(32, 25, 10 + n * 8 + y * 0.03), -90);
          continue;
        }
        // Putzwand: ocker, vom Laden und den Lampen angeleuchtet, nahe am Schild rosa
        const n = fbm(x * 0.12, y * 0.2, 10), crack = Math.abs(n2(x * 0.08, y * 0.12, 11) - 0.5) < 0.012;
        WALL[y * W + x] = 1;
        const L = 0.22 + lw * 0.95 + lp * 0.55, pink = clamp(lp / (lw + lp + 0.05) * 1.3) * clamp(lp * 3);
        const hue = 40 - 72 * pink, sat = 58 + 10 * pink;
        g.set(x, y, n > 0.85 ? "▒" : "▓",
          hsl((hue + 360) % 360, sat, Math.min(62, (crack ? 13 : 16) + L * 42 + n * 5)), -80);
      }

      // Hausnummer "4" links (weißes Schild)
      for (let y = 40; y <= 42; y++) for (let x = 12; x <= 16; x++) g.set(x, y, "█", hsl(40, 15, 70), -60);
      g.set(14, 41, "4", "#222", -59);
      // Leitung und Rohr oben an der Wand
      for (let x = 6; x < PIL; x++) {
        g.set(x, 3, "=", hsl(30, 8, 22 + 8 * hash(x, 1, 12)), -50);
        const sag = 5 + Math.round(1.5 * Math.sin((x - 6) / (PIL - 6) * Math.PI));
        g.set(x, sag, "~", hsl(0, 0, 10), -50);
      }
      for (const x of [20, 70, 120]) g.set(x, 3, "#", hsl(30, 8, 30), -49);

      // ---------- Markise mit Schrift ----------
      for (let y = AWN.y0; y <= AWN.y1; y++) for (let x = AWN.x0; x <= AWN.x1; x++) {
        const edge = y === AWN.y0 || y === AWN.y1, fold = Math.sin((x - AWN.x0) * 0.9) > 0.85;
        const L = 34 + 10 * Math.max(0, 1 - Math.abs(x - 90) / 80) + (y === AWN.y0 ? 6 : 0);
        g.set(x, y, edge ? (y === AWN.y1 ? "▀" : "▄") : fold ? "|" : "▒", edge ? hsl(355, 70, L - 12) : hsl(356, 78, L - (fold ? 6 : 0)), -40);
      }
      // linke Seitenbahn hängt herunter, mit gelbem Streifen
      for (let y = AWN.y0; y <= 30; y++) for (let x = AWN.x0; x <= AWN.x0 + 4; x++) {
        const stripe = x === AWN.x0 + 2;
        g.set(x, y, stripe ? "¦" : "▒", stripe ? hsl(45, 90, 55) : hsl(356, 75, 28 + (30 - y) * 0.4), -39);
      }
      for (let x = AWN.x0; x <= AWN.x0 + 4; x++) g.set(x, 31, x % 2 ? "v" : "V", hsl(356, 70, 25), -39);
      // Schrift "BOMBOCREP★ DAL 1978" in gelb
      {
        const Y = hsl(46, 95, 58), Yd = hsl(40, 90, 40);
        for (const [B, ox] of [[TXT.awn, 40], [TXT.dal, 102]]) for (const [q, r, v] of B.cells) if (v > 0.3) g.set(ox + q, AWN.y0 + 1 + r, v > 0.6 ? "█" : "▓", v > 0.6 ? Y : Yd, -38);
        ["  █  ", "█████", " ███ ", "██ ██"].forEach((row, r) => [...row].forEach((c, q) => c !== " " && g.set(95 + q, AWN.y0 + 1 + r, "█", Y, -37)));
      }

      // ---------- Rollladenkasten ----------
      for (let y = SHUT.y0; y <= SHUT.y1; y++) for (let x = SHUT.x0; x <= SHUT.x1; x++)
        g.set(x, y, y === SHUT.y0 ? "▄" : y % 2 ? "-" : "=", hsl(220, 6, 10 + (y - SHUT.y0) * 1.5 + 4 * hash(x, 1, 13)), -30);

      // ---------- Wandlampen links und rechts ----------
      for (const cx of [28, 152]) {
        for (let y = 17; y <= 22; y++) for (let x = cx - 4; x <= cx + 4; x++) {
          const frame = y === 17 || y === 22 || Math.abs(x - cx) === 4;
          g.set(x, y, frame ? "▓" : "█", frame ? hsl(30, 5, 30) : hsl(48, 60, 88 + 6 * flick), -20);
        }
      }

      // ---------- Türöffnung: Innenraum ----------
      const D = DOOR, IX0 = D.x0 + 3, IX1 = D.x1 - 3;
      for (let y = D.y0; y <= D.y1; y++) for (let x = IX0; x <= IX1; x++) {
        const u = (x - IX0) / (IX1 - IX0);
        let ch = " ", c = null;
        if (y <= D.y0 + 2) {                                                     // Decke mit Leuchtfeldern
          const panel = (x - IX0) % 14 < 10 && y === D.y0 + 1;
          ch = panel ? "▀" : "-"; c = panel ? hsl(50, 30, 96) : hsl(40, 10, 70);
        } else if (y <= 63) {                                                    // Rückwand
          g.set(x, y, "█", hsl(34, 35, 80 - (y - D.y0) * 0.25 - 3 * hash(x, y, 17)), -6);
          continue;
        } else if (y <= 84) {
          ch = "█"; c = hsl(330, 15, 12);                                        // (wird von der Theke überdeckt)
        } else {                                                                 // Fliesenboden
          const tile = (x + (y % 2) * 3) % 6 === 0;
          ch = tile ? "|" : "_"; c = hsl(30, 6, 55 + 10 * (1 - Math.abs(u - 0.5)));
        }
        g.set(x, y, ch, c, -6);
      }
      // Coca-Cola-Kühlschrank links innen
      for (let y = 38; y <= 84; y++) for (let x = IX0; x <= IX0 + 9; x++) {
        const edge = x === IX0 || x === IX0 + 9 || y === 38 || y === 84, logo = y >= 41 && y <= 43;
        const glass = !edge && !logo && y >= 46 && y <= 80 && x > IX0 + 1 && x < IX0 + 8;
        let ch = "█", c = hsl(357, 85, 42);
        if (edge) { ch = "▓"; c = hsl(357, 80, 30); }
        if (logo) { ch = "~"; c = "#ffffff"; }
        if (glass) {
          const shelf = (y - 46) % 7 === 6, bottle = !shelf && (x + y) % 2 === 0 && (y - 46) % 7 > 1;
          ch = shelf ? "=" : bottle ? (hash(x, y, 18) > 0.5 ? "i" : "!") : " ";
          c = shelf ? hsl(0, 0, 80) : [hsl(357, 80, 50), hsl(120, 50, 45), hsl(30, 80, 55), hsl(200, 60, 60)][Math.floor(hash(x, Math.floor((y - 46) / 7), 19) * 4)];
          g.set(x, y, "█", hsl(200, 20, 88), -4.6);
          if (ch === " ") continue;
        }
        g.set(x, y, ch, c, -4.5);
      }
      // Coca-Cola-Banner oben rechts innen und inneres Schild "★ BOMBO"
      for (let y = 38; y <= 40; y++) for (let x = 100; x <= IX1; x++) g.set(x, y, "█", hsl(357, 85, 45), -5);
      g.text(104, 39, "Coca-Cola", "#ffffff", -4.9);
      for (let y = 37; y <= 43; y++) for (let x = 70; x <= 98; x++) {
        const frame = y === 37 || y === 43;
        g.set(x, y, frame ? "▄" : "█", frame ? hsl(15, 40, 55) : hsl(42, 45, 82), -5);
      }
      for (const [q, r, v] of TXT.bombo.cells) if (v > 0.3) g.set(77 + q, 38 + r, v > 0.6 ? "█" : "▓", hsl(355, 70, 32), -4.9);
      ["  █  ", "█████", " █ █ "].forEach((row, r) => [...row].forEach((c, q) => c !== " " && g.set(71 + q, 39 + r, "█", hsl(355, 70, 32), -4.9)));
      // Regale mit Gläsern, Flaschen und Dosen
      for (const sy of [48, 54, 60]) {
        for (let x = 70; x <= IX1; x++) g.set(x, sy, "▔", hsl(25, 35, 40), -4.8);
        for (let x = 71; x <= IX1 - 1; x += 1) {
          const kind = hash(x, sy, 20);
          if (kind < 0.35) continue;
          const tall = kind > 0.75, col = [hsl(357, 75, 48), hsl(45, 90, 55), hsl(25, 60, 42), hsl(320, 70, 60), hsl(140, 40, 40), hsl(210, 50, 55)][Math.floor(hash(x, sy, 21) * 6)];
          g.set(x, sy - 1, tall ? "█" : "▄", col, -4.7);
          if (tall) g.set(x, sy - 2, "▄", col, -4.7);
        }
      }
      // Crêpe-Platten auf der Theke (dunkles Eisen, goldener Teig)
      for (const cx of [80, 104]) {
        ASCII.disc(g, cx, 63, 7, 1.4, (dx, dy) => [Math.hypot(dx, dy) < 0.75 ? "≈" : "▓", Math.hypot(dx, dy) < 0.75 ? hsl(38, 70, 55 + 10 * Math.sin(T + cx)) : hsl(0, 0, 18)], -4.2);
      }
      // Theke: Glasvitrine mit Zutaten, Front in Aubergine mit pinkem Streifen
      for (let y = 65; y <= 84; y++) for (let x = 68; x <= IX1 - 2; x++) {
        let ch, c;
        if (y === 65) { ch = "▁"; c = hsl(200, 15, 85); }
        else if (y <= 69) {
          const bowl = Math.floor((x - 68) / 6), inB = (x - 68) % 6 !== 0 && y >= 67;
          const fill = [[355, 80, 50, "●"], [20, 50, 25, "▓"], [45, 30, 92, "●"], [30, 55, 55, "•"], [0, 0, 95, "~"], [350, 70, 65, "●"], [25, 70, 35, "▒"], [45, 80, 60, "•"]][bowl % 8];
          ch = inB ? fill[3] : y === 66 ? "-" : "|"; c = inB ? hsl(fill[0], fill[1], fill[2]) : hsl(200, 20, 80);
        } else if (y === 70) { ch = "▀"; c = hsl(316, 80, 60); }
        else { const panel = (x - 68) % 9 === 0; ch = panel ? "|" : y % 3 === 0 ? "-" : "▓"; c = panel ? hsl(320, 20, 35) : hsl(330, 25, 18 + (84 - y) * 0.4); }
        g.set(x, y, ch, c, -4);
      }
      // pinker Stapel-Poller (gestapelte Ringe) rechts in der Tür
      for (let y = 70; y <= 88; y++) {
        const ring = (y - 70) % 3, rad = ring === 1 ? 4.4 : 3.6;
        for (let x = 117 - 5; x <= 117 + 5; x++) {
          const dx = (x - 117) / rad; if (Math.abs(dx) > 1) continue;
          const sh = 0.55 + 0.45 * Math.cos(dx * 1.3 - 0.4);
          g.set(x, y, ring === 1 ? "▓" : "█", hsl(330, 80, 35 + sh * 30), -3);
        }
      }
      for (let x = 114; x <= 120; x++) g.set(x, 69, "▄", hsl(330, 80, 60), -3);
      // Glastüren (aufgeklappt) und Rahmen
      for (let y = D.y0; y <= D.y1; y++) {
        for (const x of [D.x0, D.x0 + 1, D.x1 - 1, D.x1]) g.set(x, y, "█", hsl(210, 8, 55 + 8 * (x === D.x0 || x === D.x1 ? 0 : 1)), -2);
        for (const [a, b] of [[D.x0 + 2, D.x0 + 2], [D.x1 - 2, D.x1 - 2]]) g.set(a, y, "│", hsl(210, 10, 75), -2);
        // Spiegelungen in den Scheiben
        for (const x of [D.x0 + 3, D.x0 + 4, D.x1 - 4, D.x1 - 3]) if ((x + y) % 9 === 0) g.set(x, y, "/", "rgba(220,240,255,.55)", -1.9);
      }
      for (let x = D.x0; x <= D.x1; x++) g.set(x, D.y0, "▀", hsl(210, 8, 60), -2);
      // Hinweiszettel an der linken Tür
      for (let y = 46; y <= 52; y++) for (let x = D.x0 + 3; x <= D.x0 + 6; x++) g.set(x, y, y === 47 || y === 49 ? "-" : "█", y === 47 || y === 49 ? "#555" : "#f4f4f0", -1.8);
      // Schwelle (Metallstufe)
      for (let y = 88; y <= 90; y++) for (let x = D.x0 - 2; x <= D.x1 + 2; x++)
        g.set(x, y, y === 88 ? "▄" : y === 89 ? "=" : "▀", y === 89 ? hsl(210, 6, 58 + 15 * Math.max(0, Math.sin(x * 0.2 - T))) : hsl(210, 6, 40), -1);

      // ---------- Leuchtkasten links (Crêpe-Plakat) ----------
      {
        const B = LBOX;
        for (let y = B.y0; y <= B.y1; y++) for (let x = B.x0; x <= B.x1; x++) {
          const frame = x <= B.x0 + 1 || x >= B.x1 - 1 || y === B.y0 || y === B.y1;
          if (frame) { g.set(x, y, x <= B.x0 + 1 || x >= B.x1 - 1 ? "▐" : "▄", hsl(210, 6, 45), -8); continue; }
          const v = (y - B.y0) / (B.y1 - B.y0);
          g.set(x, y, "█", hsl(330, 40 * (1 - v), 90 - 8 * v), -8);
        }
        for (const [q, r, v] of TXT.crepes.cells) if (v > 0.35) g.set(B.x0 + 3 + q, B.y0 + 2 + r, v > 0.6 ? "█" : "▓", hsl(320, 75, 45), -7);
        // gefaltete Crêpe-Tüte mit Schokolade und Erdbeeren
        const cx = (B.x0 + B.x1) / 2, tipY = B.y0 + 21;
        for (let y = B.y0 + 7; y <= tipY; y++) for (let x = B.x0 + 2; x <= B.x1 - 2; x++) {
          const dx = (x - cx) * 0.6, dy = tipY - y, rr = Math.hypot(dx, dy), ang = Math.atan2(dx, dy);
          if (Math.abs(ang) > 0.55 || rr > 13.5) continue;
          if (rr > 11.5) { g.set(x, y, hash(x, y, 24) > 0.55 ? "●" : "%", hash(x, y, 24) > 0.55 ? hsl(356, 85, 48) : hsl(20, 60, 20), -7); continue; }
          const rim = Math.abs(ang) > 0.45, drizzle = Math.abs(((dy * 0.9 + Math.abs(dx) * 1.6) % 3) - 1.5) < 0.3 && dy > 3;
          g.set(x, y, drizzle ? "~" : rim ? (dx < 0 ? "(" : ")") : hash(x, y, 25) > 0.85 ? "▒" : "▓",
            drizzle ? hsl(20, 60, 22) : rim ? hsl(32, 70, 40) : hsl(38, 80, 55 + 10 * Math.cos(ang * 4)), -7);
        }
        for (let y = tipY - 13; y <= tipY - 12; y++) for (let x = cx - 9; x <= cx + 9; x++) if (hash(x, y, 26) > 0.5) g.set(x, y, "●", "#fdfaf2", -6.9);
      }

      // ---------- Menü-Leuchtkasten rechts: vier Bildfelder ----------
      {
        const M = MENU;
        // kleines Dach oben
        for (let y = M.y0 - 3; y < M.y0; y++) for (let x = M.x0 - (y - M.y0 + 3); x <= M.x1 + (y - M.y0 + 3); x++) g.set(x, y, y === M.y0 - 1 ? "▀" : "▄", hsl(210, 6, 50), -8);
        const H = (M.y1 - M.y0 - 2) / 4;
        for (let y = M.y0; y <= M.y1; y++) for (let x = M.x0; x <= M.x1; x++) {
          const frame = x <= M.x0 + 1 || x >= M.x1 - 1 || y === M.y0 || y === M.y1;
          if (frame) { g.set(x, y, x <= M.x0 + 1 || x >= M.x1 - 1 ? "█" : "▄", hsl(210, 5, 58 - (x === M.x0 || x === M.x1 ? 10 : 0)), -8); continue; }
          const k = (y - M.y0 - 1) / H, f = k % 1;
          if (f > 0.93) { g.set(x, y, "▄", hsl(210, 6, 70), -8); continue; }
          g.set(x, y, "█", hsl(335 + f * 25, 70 - f * 35, 72 + f * 16), -8);
        }
        const cx = (M.x0 + M.x1) / 2, px = k => Math.round(M.y0 + 1 + H * k);
        const blob = (x0, y0, rx, ry, ch, col, z = -7) => ASCII.disc(g, x0, y0, rx, ry, () => [ch, col], z);
        // 1) Crêpe-Dreiecke auf dem Teller mit Erdbeeren und Sahne
        blob(cx, px(0) + 8, 9, 1.6, "▓", "#f6f3ee");
        for (const sgn of [-1, 1]) for (let y = 0; y < 6; y++) for (let x = 0; x < 8 - y; x++)
          g.set(cx + sgn * (1 + x), px(0) + 7 - y, x === 7 - y ? (sgn < 0 ? "/" : "\\") : "▓", x === 7 - y ? hsl(30, 70, 42) : hsl(38, 80, 58 - y * 2), -6.95);
        for (const [ox, oy] of [[-2, 2], [0, 1], [2, 2], [-4, 3], [4, 3], [1, 3], [-1, 3]]) g.set(cx + ox, px(0) + oy, "●", hsl(356, 85, 46 + 6 * hash(ox, oy, 27)), -6.9);
        for (const ox of [-3, -1, 1, 3]) g.set(cx + ox, px(0) + 4, "●", "#ffffff", -6.9);
        g.set(cx, px(0) + 0, "♣", hsl(110, 60, 38), -6.9);
        // 2) Bomboloni mit Zucker, einer aufgeschnitten mit Schokofüllung
        for (const [ox, oy, cut] of [[-5, 4, 0], [5, 4, 0], [0, 8, 1]]) {
          ASCII.disc(g, cx + ox, px(1) + oy, 5.5, 2.6, (dx, dy) => {
            if (cut && Math.abs(dy) < 0.28 && Math.abs(dx) < 0.85) return ["~", hsl(20, 65, 22)];
            const sh = 0.6 - dy * 0.3 - dx * 0.2;
            return [hash(Math.round(dx * 20), Math.round(dy * 20), 29) > 0.8 ? "█" : "▓", hash(Math.round(dx * 20), Math.round(dy * 20), 29) > 0.8 ? "#fff8ee" : hsl(32, 80, 38 + sh * 25)];
          }, -7 + (cut ? 0.05 : 0));
        }
        // 3) Schale mit Schokolade, Löffel, Kakaobohnen
        blob(cx - 2, px(2) + 6, 7, 2.4, "▓", "#f4f2ee");
        blob(cx - 2, px(2) + 5.2, 5.6, 1.1, "~", hsl(22, 65, 26), -6.95);
        ASCII.line(g, cx, px(2) + 5, cx + 7, px(2) + 1, "/", hsl(210, 10, 82), -6.9);
        for (let k = 0; k < 7; k++) g.set(cx + 5 + hash(k, 1, 28) * 5, px(2) + 8 + hash(k, 2, 28) * 2, "●", hsl(20, 55, 20), -6.9);
        // 4) Nutella-Glas und Brot
        for (let y = px(3) + 1; y <= px(3) + 9; y++) for (let x = cx - 6; x <= cx; x++) {
          const lid = y <= px(3) + 2, lab = y >= px(3) + 4 && y <= px(3) + 7;
          g.set(x, y, lid ? "▄" : "█", lid ? "#f2f2f2" : lab ? hsl(0, 0, 96) : hsl(20, 55, 24), -7);
        }
        g.text(cx - 5, px(3) + 5, "nut", hsl(357, 85, 45), -6.9);
        g.text(cx - 5, px(3) + 6, "ella", hsl(0, 0, 15), -6.9);
        for (let y = px(3) + 5; y <= px(3) + 9; y++) for (let x = cx + 2; x <= cx + 8; x++) {
          const crust = y === px(3) + 5 || x === cx + 2 || x === cx + 8;
          g.set(x, y, crust ? "▒" : (x + y) % 3 ? "▓" : "~", crust ? hsl(30, 60, 35) : (x + y) % 3 ? hsl(40, 50, 75) : hsl(20, 55, 25), -7);
        }
      }
      // Gegensprechanlage / Briefkasten rechts unten
      for (let y = 80; y <= 87; y++) for (let x = 157; x <= PIL - 1; x++) g.set(x, y, y === 82 ? "-" : "█", y === 82 ? "#333" : hsl(40, 5, 55), -8);

      // ---------- Aufsteller "Yogurt / Frappè" ----------
      {
        const B = BOARD;
        for (let y = B.y0; y <= B.y1; y++) for (let x = B.x0; x <= B.x1; x++) {
          const frame = x <= B.x0 + 1 || x >= B.x1 - 1 || y === B.y0 || y === B.y1;
          const v = (y - B.y0) / (B.y1 - B.y0);
          g.set(x, y, frame ? (x <= B.x0 + 1 || x >= B.x1 - 1 ? "▌" : "▀") : "█", frame ? hsl(25, 70, 45) : hsl(42, 45 - v * 15, 84 - v * 6), -5);
        }
        // Fuß
        for (let x = B.x0 - 1; x <= B.x1 + 1; x++) g.set(x, B.y1 + 1, "▀", hsl(25, 70, 40), -5);
        for (const [q, r, v] of TXT.yogurt.cells) if (v > 0.35) g.set(B.x0 + 3 + q, B.y0 + 1 + r, v > 0.6 ? "█" : "▓", hsl(355, 65, 38), -4);
        // Joghurtbecher mit Früchten
        const cx = (B.x0 + B.x1) / 2;
        for (let y = B.y0 + 7; y <= B.y0 + 13; y++) { const w = 6 - (y - B.y0 - 7) * 0.5; for (let x = cx - w; x <= cx + w; x++) g.set(x, y, y < B.y0 + 9 ? "●" : "▓", y < B.y0 + 9 ? "#fff" : hsl(200, 15, 80), -4); }
        for (const [ox, ch, c] of [[-4, "●", hsl(356, 80, 50)], [-1, "●", hsl(280, 50, 35)], [2, "●", hsl(40, 90, 55)], [5, "●", hsl(356, 80, 50)]]) g.set(cx + ox, B.y0 + 6, ch, c, -3.9);
        for (const [q, r, v] of TXT.frappe.cells) if (v > 0.35) g.set(B.x0 + 3 + q, B.y0 + 15 + r, v > 0.6 ? "█" : "▓", hsl(355, 65, 38), -4);
        // hohes Glas mit Sahne und Strohhalm
        for (let y = B.y0 + 22; y <= B.y1 - 3; y++) { const w = 3.2 - (y - B.y0 - 22) * 0.12; for (let x = cx - w; x <= cx + w; x++) g.set(x, y, y < B.y0 + 24 ? "●" : "▓", y < B.y0 + 24 ? "#fff" : hsl(30, 45, 55 + (y % 2) * 6), -4); }
        ASCII.line(g, cx + 2, B.y0 + 22, cx + 4, B.y0 + 20.4, "/", hsl(330, 70, 55), -3.9);
        g.set(cx, B.y0 + 21, "●", hsl(356, 80, 50), -3.9);
      }

      } else {
      // ---------- Leuchtschild (pink, weiße Schrift, Sterne) ----------
      {
        const S = SIGN, bright = glitch ? 0.6 : 1;
        // Schein ums Schild
        for (let y = S.y0 - 3; y <= S.y1 + 3; y++) for (let x = S.x0 - 6; x <= S.x1 + 6; x++) {
          if (rect(S, x, y) || !WALL[y * W + x]) continue;
          const dx = Math.max(S.x0 - x, 0, x - S.x1) * 0.6, dy = Math.max(S.y0 - y, 0, y - S.y1), d = Math.hypot(dx, dy);
          if (d > 2.6) continue;
          const k = d / 2.6;
          g.set(x, y, "▓", hsl((325 + 70 * k) % 360, 70 - 8 * k, (52 - 10 * k) * flick), -15);
        }
        for (let y = S.y0; y <= S.y1; y++) for (let x = S.x0; x <= S.x1; x++) {
          const border = y === S.y0 || y === S.y1 || x === S.x0 || x === S.x1;
          const inner = y === S.y0 + 1 || y === S.y1 - 1 || x === S.x0 + 1 || x === S.x1 - 1;
          if (border) { g.set(x, y, y === S.y0 || y === S.y1 ? "═" : "║", hsl(300, 40, 80 * flick), -10); continue; }
          if (inner) { g.set(x, y, y === S.y0 + 1 || y === S.y1 - 1 ? "─" : "│", hsl(305, 70, 62 * flick), -10); continue; }
          const n = hash(x, y, 16);
          g.set(x, y, n > 0.8 ? "▓" : "▒", hsl(308, 85, (38 + 6 * Math.sin(x * 0.15 + T * 1.5)) * flick), -10);
        }
        // Schrift
        const B = TXT.sign, ox = Math.round((S.x0 + S.x1) / 2 - B.cols / 2), oy = S.y0 + 2;
        const cStart = Math.round(B.cols * 0.555 * 1), cEnd = Math.round(B.cols * 0.67);   // ungefähr das "C"
        for (const [q, r, v] of B.cells) {
          const dim = glitch && q >= cStart && q <= cEnd ? 0.35 : 1;
          const L = (v > 0.6 ? 97 : 85) * flick * dim * bright;
          g.set(ox + q, oy + r, v > 0.6 ? "█" : v > 0.35 ? "▓" : "▒", v > 0.6 ? hsl(310, 30 + (1 - dim) * 40, L) : hsl(310, 60, L - 10), -9);
        }
        // Sterne links und rechts
        for (const sx of [S.x0 + 9, S.x1 - 9]) {
          const tw = 0.85 + 0.15 * Math.sin(T * 3 + sx);
          for (let y = S.y0 + 2; y <= S.y1 - 2; y++) for (let x = sx - 6; x <= sx + 6; x++)
            if (inStar(x * 0.6, y, sx * 0.6, (S.y0 + S.y1) / 2 + 0.3, 3.7)) g.set(x, y, "█", hsl(310, 25, 95 * tw * flick), -9);
        }
      }

      // Dampf über den Platten
      for (let k = 0; k < 18; k++) {
        const age = (T * 0.25 + k / 18) % 1, cx = k % 2 ? 80 : 104;
        const sy = 61 - age * 12;
        g.set(cx + Math.sin(age * 7 + k) * 3, sy, "█", hsl(34, 25, Math.min(96, 80 - (sy - 34) * 0.25 + 14 * (1 - age))), -4.1);
      }
      // ---------- Blinkende Lichterketten in Pink und Weiß ----------
      const bulb = (x, y, i, chain) => {
        const pinkB = (i + chain) % 2 === 0;
        const wave = 0.5 + 0.5 * Math.sin(T * 2.4 - i * 0.55 + chain);
        const tw = hash(i, chain, Math.floor(T * 3)) > 0.88 ? 0.2 : 1;           // einzelne zwinkern
        const on = clamp(wave * 1.4 - 0.2) * tw;
        const col = pinkB ? hsl(320, 95, 40 + on * 35) : hsl(300, on * 20, 45 + on * 52);
        g.set(x, y, on > 0.5 ? "●" : "•", col, 30);

      };
      // unter der Markise in Bögen
      {
        let i = 0;
        for (let x = AWN.x0 + 6; x <= AWN.x1 - 2; x++) {
          const seg = (x - AWN.x0 - 6) / 16, f = seg % 1, y = AWN.y1 + 1 + Math.sin(f * Math.PI) * 1.8;
          if (Math.round(x) % 4 === 0) bulb(x, Math.round(y) + 1, i++, 0);
          else if (x % 2 === 0) g.set(x, Math.round(y), "-", hsl(120, 10, 22), 28);
        }
      }
      // links und rechts an der Tür entlang
      let j = 0;
      for (let y = DOOR.y0 + 1; y <= DOOR.y1 - 1; y += 3) { bulb(DOOR.x0 - 2, y, j, 1); bulb(DOOR.x1 + 2, y, j, 2); j++; }
      // um den linken Leuchtkasten
      j = 0;
      for (let x = LBOX.x0; x <= LBOX.x1; x += 4) bulb(x, LBOX.y0 - 1, j++, 3);

      }
  }
})();
