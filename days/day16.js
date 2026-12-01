// Türchen 16: Nordlichter über einer verschneiten Holzhütte. Grüne und violette Lichtvorhänge wogen über den
// Himmel, spiegeln sich im zugefrorenen See, aus dem Kamin steigt Rauch, im Fenster brennt warmes Licht.
(() => {
  const { hash } = ASCII;
  const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  // weiches Rauschen (1D), damit die Vorhänge fließen
  const noise = (x, s) => { const i = Math.floor(x), f = x - i, a = hash(i, s, 1), b = hash(i + 1, s, 1); return a + (b - a) * f * f * (3 - 2 * f); };

  registerDay(16, {
    cols: 160, rows: 90, vary: true,
    caption: "Türchen 16",
    frame(g, T) {
      const { clamp } = ASCII, { hsl } = ASCII.S3;
      const W = g.cols, R = g.rows, HOR = 56, LAKE0 = 60, LAKE1 = 74;

      // ---------- Himmel: Verlauf und Sterne ----------
      for (let y = 0; y < HOR; y++) for (let x = 0; x < W; x++) {
        const n = hash(x, y, 2);
        if (n > 0.985) { const tw = 0.5 + 0.5 * Math.sin(T * (1 + n * 3) + x); g.set(x, y, tw > 0.85 ? "*" : "·", `rgba(220,230,255,${0.3 + tw * 0.6})`, -100); }
        else if (n < 0.06) g.set(x, y, ".", hsl(230, 50, 8 + y / HOR * 10), -110);
      }

      // ---------- Nordlicht: drei Vorhänge, jeder eine geschwungene Linie mit senkrechten Strahlen ----------
      const intensity = 0.6 + 0.4 * Math.sin(T * 0.23) * Math.sin(T * 0.11 + 1);
      const curtains = [
        { base: 30, amp: 8, freq: 0.035, speed: 0.12, h0: 125, h1: 290, height: 22, s: 1 },
        { base: 22, amp: 6, freq: 0.05, speed: -0.09, h0: 160, h1: 310, height: 16, s: 2 },
        { base: 38, amp: 5, freq: 0.06, speed: 0.07, h0: 115, h1: 200, height: 12, s: 3 },
      ];
      const auroraAt = new Float32Array(W);                            // für die Spiegelung im See
      const auroraHue = new Float32Array(W);
      for (const c of curtains) for (let x = 0; x < W; x++) {
        const fx = x * c.freq + T * c.speed;
        const bottom = c.base + Math.sin(fx * 2.1 + c.s) * c.amp * 0.6 + (noise(fx * 1.7, c.s) - 0.5) * c.amp * 2;
        const bright = clamp(noise(x * 0.09 + T * 0.5 * c.speed * 6, c.s + 10) * 1.5 - 0.1) * intensity;
        const ray = 0.6 + 0.4 * Math.sin(x * 1.7 + T * 2.5 + noise(x * 0.3, c.s) * 6);   // senkrechte Streifen
        const height = c.height * (0.6 + 0.6 * noise(x * 0.05 + T * 0.1, c.s + 20));
        for (let y = Math.floor(bottom - height); y <= bottom + 1; y++) {
          if (y < 0 || y >= HOR) continue;
          const u = (bottom - y) / height;                                  // 0 = unterer Rand, 1 = oben
          let a = bright * ray * (u < 0 ? 1 + u * 3 : Math.pow(1 - u, 1.4)) * (u < 0.08 ? 1.4 : 1);
          if (a < 0.08) continue;
          const hue = c.h0 + (c.h1 - c.h0) * clamp(u * 1.1);
          const ch = a > 0.85 ? "|" : a > 0.6 ? "!" : a > 0.4 ? ":" : a > 0.22 ? "'" : ".";
          g.set(x, y, ch, hsl(hue, 90, 36 + a * 50), -60 + a);
          if (u < 0.2) { auroraAt[x] = Math.max(auroraAt[x], a); auroraHue[x] = hue; }
        }
      }

      // ---------- Berge am Horizont ----------
      const ridge = x => HOR - 6 - 7 * noise(x * 0.04, 30) - 4 * noise(x * 0.11, 31) - (x > 95 && x < 135 ? 8 * Math.sin((x - 95) / 40 * Math.PI) : 0);
      for (let x = 0; x < W; x++) for (let y = Math.floor(ridge(x)); y < LAKE0; y++) {
        const top = y - ridge(x) < 1.5, snowy = y - ridge(x) < 4 && hash(x, y, 5) > 0.3;
        g.set(x, y, top ? "^" : snowy ? ":" : hash(x, y, 6) > 0.5 ? "#" : "%", top || snowy ? hsl(220, 30, 70 + auroraAt[x] * 15) : hsl(225, 30, 14), -40);
      }
      // ---------- Tannenwald ----------
      const fir = (cx, base, h, z, lit = 0) => {
        for (let r = 0; r <= h; r++) {
          const w = (r / h) * h * 0.32 * (0.7 + 0.3 * ((r % 4) / 4));
          for (let k = -Math.floor(w / 0.6); k <= Math.floor(w / 0.6); k++) {
            const snow = (r % 4 === 0 && Math.abs(k) > w / 0.6 - 3) || hash(cx + k, r, 8) > 0.9;
            g.set(cx + k, base - h + r, snow ? "^" : k < 0 ? "/" : k > 0 ? "\\" : "|", snow ? hsl(210, 30, 85) : hsl(150, 35, 13 + lit * 8 + (k < 0 ? 5 : 0)), z);
          }
        }
        g.set(cx, base + 1, "|", hsl(25, 40, 20), z);
      };
      for (let i = 0; i < 26; i++) {
        const x = Math.round(hash(i, 1, 40) * W), h = 8 + Math.round(hash(i, 2, 40) * 10);
        if (x > 56 && x < 104) continue;                                    // Platz für die Hütte
        fir(x, LAKE0 - 1 + Math.round(hash(i, 3, 40) * 2), h, -30 + i * 0.01);
      }
      // ---------- Holzhütte mit Schneedach, Fenster, Tür und Kamin ----------
      const HX = 80, HY = LAKE0 - 1, HW = 18, HH = 11;
      for (let y = HY - HH; y <= HY; y++) for (let x = HX - HW; x <= HX + HW; x++) {
        const log = (HY - y) % 2 === 0;
        g.set(x, y, log ? "=" : "-", hsl(24, 50, log ? 30 : 22), 10);
        if (Math.abs(x - HX + HW) < 1 || Math.abs(x - HX - HW) < 1) g.set(x, y, "#", hsl(24, 45, 26), 11);
      }
      for (let r = 0; r <= 11; r++) {                                       // Dach mit dicker Schneeschicht
        const half = HW + 3 - r * 1.85;
        for (let x = Math.round(HX - half); x <= Math.round(HX + half); x++) {
          const edge = Math.abs(x - HX) > half - 2;
          g.set(x, HY - HH - 1 - r, edge ? (x < HX ? "/" : "\\") : hash(x, r, 9) > 0.5 ? "@" : "%", edge ? hsl(24, 40, 25) : hsl(210, 20, 88 + hash(x, r, 9) * 8), 12);
        }
      }
      for (let x = HX - HW - 2; x <= HX + HW + 2; x++) g.set(x, HY - HH - 1, "~", "#f4f8ff", 13);  // Schneekante
      for (let i = 0; i < 12; i++) g.set(HX - HW + 2 + i * 3, HY - HH, "!", hsl(200, 40, 85), 13);  // Eiszapfen
      // Kamin und Rauch
      for (let y = HY - HH - 12; y <= HY - HH - 5; y++) for (let x = HX + 9; x <= HX + 11; x++) g.set(x, y, "#", hsl(5, 35, 32), 14);
      for (let x = HX + 8; x <= HX + 12; x++) g.set(x, HY - HH - 13, "^", "#eef4ff", 15);
      for (let i = 0; i < 40; i++) {
        const age = (T * 0.12 + i / 40) % 1, y = HY - HH - 14 - age * 24;
        const x = HX + 10 + Math.sin(age * 5 + T * 0.7) * 3 * age + age * 10 + Math.sin(i) * age * 2;
        g.set(x, y, age < 0.3 ? "@" : age < 0.6 ? "o" : "°", `rgba(200,205,220,${0.6 * (1 - age)})`, 16);
      }
      // Fenster mit warmem, flackerndem Licht und Fensterkreuz
      const flick = 0.85 + 0.15 * Math.sin(T * 7) * Math.sin(T * 3.3);
      for (const wx of [HX - 10, HX + 9]) for (let y = HY - 8; y <= HY - 3; y++) for (let x = wx - 4; x <= wx + 4; x++) {
        const cross = x === wx || y === HY - 6;
        g.set(x, y, cross ? "+" : "▒", cross ? hsl(24, 40, 25) : hsl(40, 95, 55 + 20 * flick), 20);
      }
      for (let y = HY - 8; y <= HY; y++) for (let x = HX - 3; x <= HX + 2; x++) g.set(x, y, y === HY - 4 && x === HX + 2 ? "o" : "|", y === HY - 4 && x === HX + 2 ? "#f0c860" : hsl(20, 45, 18), 20);
      // Lichtschein auf dem Schnee vor der Hütte
      for (let i = 0; i < 120; i++) {
        const a = hash(i, 1, 50) * Math.PI, r = Math.sqrt(hash(i, 2, 50)) * 14;
        g.set(HX - 1 + Math.cos(a) * r * 1.6, HY + 1 + Math.sin(a) * r * 0.35, "·", `rgba(255,200,120,${0.35 * flick * (1 - r / 14)})`, 5);
      }
      // ---------- zugefrorener See mit Spiegelung ----------
      for (let y = LAKE0; y < LAKE1; y++) for (let x = 0; x < W; x++) {
        const d = y - LAKE0, src = Math.round(HOR - 1 - d * 2.2 + Math.sin(x * 0.4 + T) * 0.6);
        const a = auroraAt[x] * (1 - d / (LAKE1 - LAKE0)) * 0.8;
        const n = hash(x, y, 11);
        if (a > 0.1) g.set(x, y, n > 0.5 ? "-" : "~", hsl(auroraHue[x], 70, 20 + a * 40), -20);
        else g.set(x, y, n > 0.92 ? "-" : n > 0.6 ? "." : " ", hsl(210, 30, 25 + (n > 0.92 ? 20 : 0)), -25);
        void src;
      }
      // Ufer und Schnee im Vordergrund
      for (let y = LAKE1; y < R; y++) for (let x = 0; x < W; x++) {
        const top = LAKE1 + 1.5 * Math.sin(x * 0.07) + 1;
        if (y < top) continue;
        const n = hash(x, y, 12), sp = hash(x, y, Math.floor(T * 2)) > 0.996;
        g.set(x, y, sp ? "*" : y - top < 1 ? "~" : n > 0.7 ? ":" : ".", sp ? "#ffffff" : hsl(215, 25, 60 - (y - top) * 0.8 + auroraAt[x] * 10), -10);
      }
      fir(12, R - 3, 20, 30, 1); fir(148, R - 2, 24, 30, 1); fir(24, R - 1, 14, 31, 1);
      // ---------- Sternschnuppe und ein Fuchs, der übers Eis läuft ----------
      const sp = (T % 17) / 1.4;
      if (sp < 1) for (let k = 0; k < 14; k++) {
        const q = sp - k * 0.018;
        g.set(120 - q * 70, 4 + q * 14, k ? "·" : "*", `rgba(255,255,255,${1 - k / 14})`, -5);
      }
      const fp = (T % 24) / 24, fx = -10 + fp * (W + 20), fy = LAKE1 - 3;
      if (fp < 1) {
        const step = Math.floor(T * 6) % 2;
        g.text(Math.round(fx), fy - 2, "  /\\_/\\", hsl(20, 80, 55), 40);
        g.text(Math.round(fx), fy - 1, "~( o.o )", hsl(20, 80, 55), 40);
        g.text(Math.round(fx), fy, step ? "  /  \\" : "  \\  /", hsl(20, 70, 45), 40);
        g.set(Math.round(fx), fy - 1, "~", "#ffffff", 41);
      }
    },
  });
})();
