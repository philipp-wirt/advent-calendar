// Türchen 9: Abends in Bologna. Zwei Leute stehen vor einem Rolltor, reden und trinken abwechselnd Bier.
// Die Figuren sind aus "Kapseln" (dicke Linien mit runden Enden) gebaut und werden wie Kugeln schattiert.
(() => {
  const RAMP = ".:-=+*#%@";
  const LOOP = 24;
  // Wer macht wann was: [Start, Ende, wer, was]
  const PLAN = [
    [0.6, 3.6, "A", "talk"], [3.4, 6, "B", "drink"],
    [6, 9, "B", "talk"], [8.8, 11.4, "A", "drink"],
    [11.4, 14.4, "A", "talk"], [14.2, 16.8, "B", "drink"],
    [16.8, 19.6, "B", "talk"], [19.4, 21.6, "A", "drink"],
    [21.6, 23.6, "AB", "cheers"],
  ];
  const WORDS = {
    A: ["bla bla ...", "na, noch eins?", "hehe"],
    B: ["haha!", "bla bla bla", "♥"],
  };

  registerDay(9, {
    cols: 150, rows: 84,
    caption: "Türchen 9",
    frame(g, T) {
      const { clamp, hash, ease } = ASCII, { hsl } = ASCII.S3;
      const W = g.cols, R = g.rows, GY = R - 10;     // GY = Höhe des Bodens (Füße)
      const t = T % LOOP;
      const X = u => u / 0.6;                        // x in "Einheiten" (= Zeilenhöhe) -> Spalte

      // ---------- Zeichen-Bausteine ----------
      const { cap, ell, elbow } = ASCII.P2(g, { ramp: RAMP, light: [0.55, -0.45, 0.7] });

      // Plastikbecher mit Bier: Mitte (x,y), Neigung a, Füllstand lv (0..1)
      const cup = (x, y, a, lv, z) => {
        const c = Math.cos(a), s = Math.sin(a), hw = 1.25, hh = 2.1;
        for (let r = Math.floor(y - 3); r <= Math.ceil(y + 3); r++) for (let q = Math.floor(X(x - 3)); q <= Math.ceil(X(x + 3)); q++) {
          const ox = q * 0.6 - x, oy = r - y, u = ox * c + oy * s, v = -ox * s + oy * c;   // in Becher-Koordinaten
          const w = hw * (1 - 0.22 * (v + hh) / (2 * hh));                                 // oben breiter
          if (Math.abs(v) > hh || Math.abs(u) > w) continue;
          const surf = hh - lv * 2 * hh;                                                    // Bieroberfläche
          const wall = Math.abs(u) > w - 0.6 || v > hh - 0.6;
          if (lv > 0.02 && v > surf) {
            const foam = v < surf + 0.8;
            g.set(q, r, foam ? "~" : wall ? "|" : hash(q, r, Math.floor(T * 4)) > 0.85 ? "°" : "#", foam ? "#fff6dc" : hsl(38, 90, wall ? 50 : 55), z + 0.5);
          } else g.set(q, r, wall ? "|" : " ", "rgba(220,235,255,0.55)", z);
        }
      };
      const bubble = (x, y, text, side, alpha, z = 80) => {           // Sprechblase über einem Kopf
        const w = [...text].length + 4, q0 = Math.round(X(x) - w / 2), col = `rgba(255,248,230,${alpha})`;
        g.text(q0 + 1, y - 3, "-".repeat(w - 2), col, z); g.text(q0 + 1, y + 1, "-".repeat(w - 2), col, z);
        g.text(q0, y - 2, "/", col, z); g.text(q0 + w - 1, y - 2, "\\", col, z);
        g.text(q0, y, "\\", col, z); g.text(q0 + w - 1, y, "/", col, z);
        g.text(q0, y - 1, "|", col, z); g.text(q0 + w - 1, y - 1, "|", col, z);
        g.text(q0 + 2, y - 1, text, `rgba(255,220,150,${alpha})`, z);
        g.text(q0 + Math.floor(w / 2) - side, y + 2, side > 0 ? "\\" : "/", col, z);
      };

      // ---------- Hintergrund (in kühlem Blau, damit die zwei gut zu sehen sind) ----------
      const P1 = 22, P2 = 72;                                          // Pfeiler bis P1, Wand ab P2 (Einheiten)
      for (let r = 0; r < GY - 3; r++) for (let q = 0; q < W; q++) {
        const u = q * 0.6, n = hash(q, r, 9);
        if (u < P1) {                                                  // Steinpfeiler mit Fugen
          const row = Math.floor(r / 10), joint = r % 10 === 0 || (Math.floor((u + (row % 2) * 6) / 12) !== Math.floor((u + 0.6 + (row % 2) * 6) / 12));
          const edge = u > P1 - 1.2;
          g.set(q, r, joint ? "-" : edge ? "|" : n > 0.8 ? ":" : ".", joint ? hsl(28, 30, 22) : hsl(28, 40, edge ? 40 : 30 + n * 8), -50);
        } else if (u < P2) {                                           // Rolltor: ruhige Lamellen in Petrol
          const lam = r % 3, glow = clamp(1 - Math.hypot((u - 44) / 30, (r - 40) / 40));   // heller Schein hinter den beiden
          const l = 20 + glow * 14;
          g.set(q, r, lam === 0 ? "-" : n > 0.75 ? "." : " ", hsl(188, 35, lam === 0 ? l + 6 : l), -50);
          if (u > P2 - 2) g.set(q, r, "|", hsl(188, 25, 30), -49);
        } else {                                                       // warme Wand
          g.set(q, r, n > 0.93 ? ":" : ".", hsl(40, 50, 32 + n * 10), -50);
        }
      }
      // Schild an der Wand
      const SX = X(76), SY = 20;
      for (let r = SY; r < SY + 16; r++) for (let q = Math.round(SX); q < Math.round(SX) + 22; q++) g.set(q, r, r === SY || r === SY + 15 ? "-" : q === Math.round(SX) || q === Math.round(SX) + 21 ? "|" : " ", hsl(30, 10, 55), -40);
      ASCII.disc(g, SX + 11, SY + 5, 3.4, 2.2, (dx, dy) => [Math.hypot(dx, dy) < 0.5 ? "S" : "@", hsl(30, 10, 85)], -39);
      g.text(Math.round(SX) + 3, SY + 10, "STRAKKINO", hsl(35, 30, 85), -39);
      g.text(Math.round(SX) + 4, SY + 12, "B O L O G N A", hsl(35, 15, 65), -39);
      // Boden: Terrazzo, vorne Gehsteig-Platten
      for (let r = GY - 3; r < R; r++) for (let q = 0; q < W; q++) {
        const n = hash(q, r, 7), side = r >= GY + 3;
        if (side) g.set(q, r, (q + (r % 2) * 7) % 14 === 0 || r === GY + 3 ? "-" : n > 0.7 ? "." : " ", hsl(220, 8, 38 + n * 10), -45);
        else g.set(q, r, n > 0.6 ? ":" : n > 0.3 ? "." : ",", hsl(n > 0.85 ? 40 : 10, 35, 26 + n * 14), -45);
      }
      // warmer Lichtschein von der Straßenlaterne (rechts oben)
      for (let i = 0; i < 90; i++) {
        const a = hash(i, 1, 3) * 6.28, rr = Math.sqrt(hash(i, 2, 3)) * 30;
        const tw = 0.5 + 0.5 * Math.sin(T * 2 + i);
        g.set(W - 6 + Math.cos(a) * rr / 0.6, 4 + Math.sin(a) * rr * 0.5, "·", `rgba(255,220,150,${0.15 + 0.25 * tw})`, -30);
      }

      // ---------- Wer macht gerade was? ----------
      const act = (who, what) => { for (let i = 0; i < PLAN.length; i++) { const [a, b, w, k] = PLAN[i]; if (w.includes(who) && k === what && t >= a && t < b) return [(t - a) / (b - a), i]; } return null; };
      const lift = p => p ? ease(clamp(p[0] * 3.5)) * ease(clamp((1 - p[0]) * 3.5)) : 0;   // hoch, halten, runter
      const sips = who => PLAN.filter(([a, b, w, k]) => w.includes(who) && (k === "drink") && t > (a + b) / 2).length;
      const fill = clamp(t / 1.2);                                    // am Anfang füllt sich das Bier
      const level = who => clamp(0.85 * ease(fill) - sips(who) * 0.22);

      // ---------- Er (links, schaut nach rechts) ----------
      {
        const fx = 34, dA = act("A", "drink"), tA = act("A", "talk"), cA = act("AB", "cheers");
        const d = lift(dA), ch = lift(cA), bob = Math.sin(T * 1.3) * 0.25;
        const SKIN = { h: 24, s: 45, l: 62 }, BLACK = { h: 260, s: 8, l: 40 }, SHOE = { h: 30, s: 12, l: 38 };
        const HAIR = { h: 22, s: 35, l: 20, tex: (q, r, s) => "/|(\\"[Math.floor(hash(q, r, 4) * 4)] };
        ell(fx - 1.8, GY - 0.6, 2.4, 1.2, SHOE, 11); ell(fx + 2.2, GY - 0.8, 2.4, 1.2, SHOE, 12);
        cap(fx - 1.2, GY - 27, fx - 1.6, GY - 1.6, 2.3, 1.7, BLACK, 10);
        cap(fx + 1.4, GY - 27, fx + 2, GY - 1.8, 2.3, 1.7, BLACK, 12);
        const sh = GY - 45 + bob;
        cap(fx, GY - 27, fx + 0.6 - d * 0.6, sh + 1, 4.4, 5.2, BLACK, 15);
        cap(fx + 1.2, sh - 1, fx + 1.6 - d * 0.4, sh - 4, 1.4, 1.4, SKIN, 14);
        const hx = fx + 2 - d * 0.8, hy = sh - 7.6 + (tA ? Math.sin(T * 9) * 0.25 : 0);
        ell(hx, hy, 3.1, 4, SKIN, 20); ell(hx + 3, hy + 0.4, 0.8, 0.8, SKIN, 21);                  // Kopf + Nase
        ell(hx - 0.4, hy - 2.2, 3.4, 2.4, HAIR, 22); cap(hx - 2.6, hy - 1.5, hx - 2.4, hy + 1.6, 1.1, 0.9, HAIR, 22);
        cap(hx + 0.2, hy - 2.8, hx + 2.6, hy - 2.2, 1.2, 0.6, HAIR, 23);                          // Pony nach vorne
        g.set(X(hx + 1.7), hy - 0.4, "•", "#1a1410", 24);
        const open = (tA && Math.sin(T * 14) > 0) || (cA && cA[0] > 0.45 && cA[0] < 0.8);
        g.set(X(hx + 2.4), hy + 2, open ? "o" : "-", "#5a2a20", 24);
        // hinterer Arm: gestikuliert beim Reden
        const g1 = tA ? Math.sin(T * 5) : 0;
        const [bx, by] = [fx + 5 + g1 * 1.2, GY - 31 - Math.abs(g1) * 3];
        const [be, bey] = elbow(fx - 1.5, sh + 1, bx, by, 9, 8.5, -1);
        cap(fx - 1.5, sh + 1, be, bey, 1.8, 1.4, BLACK, 9); cap(be, bey, bx, by, 1.3, 1.1, SKIN, 9);
        // vorderer Arm mit Becher: Ruhe -> Mund (trinken) bzw. -> Mitte (anstoßen)
        const rx = fx + 6, ry = GY - 32;
        const tx = rx + (hx + 3.4 - rx) * d + (fx + 8.2 - rx) * ch, ty = ry + (hy + 4.6 - ry) * d + (sh + 5 - ry) * ch;
        const [ex, ey] = elbow(fx + 2.6, sh + 1, tx, ty, 9, 8.5, -1);
        cap(fx + 2.6, sh + 1, ex, ey, 2, 1.6, BLACK, 26); cap(ex, ey, tx, ty, 1.4, 1.2, SKIN, 27);
        cup(tx + 0.4 + d * 0.6, ty - 1.8 - d * 0.6, -d * 0.9 + ch * 0.15, level("A"), 28);
        if (tA) bubble(hx + 2, hy - 9, WORDS.A[Math.floor(tA[1] / 4) % 3], 1, clamp(Math.min(tA[0], 1 - tA[0]) * 8));
      }

      // ---------- Sie (rechts, schaut nach links) ----------
      {
        const fx = 54, dB = act("B", "drink"), tB = act("B", "talk"), cB = act("AB", "cheers");
        const d = lift(dB), ch = lift(cB), sway = Math.sin(T * 1.1 + 1) * 0.3;
        const SKIN = { h: 22, s: 50, l: 68 }, JEANS = { h: 214, s: 45, l: 64 };
        const OLIVE = { h: 72, s: 32, l: 38 }, SHOE = { h: 40, s: 15, l: 88 };
        const HAIR = { h: 44, s: 75, l: 62, tex: (q, r, s) => hash(q, r, 8) > 0.75 && s > 0.3 ? ")" : RAMP[Math.round(s * (RAMP.length - 1))] };
        ell(fx - 2.4, GY - 0.6, 2.4, 1.1, SHOE, 11); ell(fx + 1.6, GY - 0.4, 2.4, 1.1, SHOE, 12);
        cap(fx - 1.4, GY - 29, fx - 2.4, GY - 2, 2.0, 3.0, JEANS, 12);
        cap(fx + 1.2, GY - 29, fx + 1.6, GY - 1.8, 2.0, 3.0, JEANS, 10);
        cap(fx - 1.2, GY - 30.5, fx + 1.2, GY - 30.5, 2.4, 2.4, JEANS, 13);                     // Hüfte
        cap(fx + sway * 0.3, GY - 31, fx + sway * 0.5, GY - 34, 3.2, 3.3, SKIN, 13);              // Bauch
        const sh = GY - 46 + Math.sin(T * 1.3 + 2) * 0.2;
        cap(fx + sway * 0.5, GY - 34.5, fx - 0.2 + sway + d * 0.4, sh + 1, 3.8, 4.4, OLIVE, 15);
        for (let k = -2; k <= 2; k++) g.set(X(fx + k * 1.2 + sway * 0.5), GY - 34.5, k % 2 ? "-" : "=", hsl(72, 30, 50), 16); // Saum
        const hx = fx - 1.2 + sway + d * 0.6, hy = sh - 7.4 + (tB ? Math.sin(T * 8) * 0.2 : 0);
        cap(hx + 0.8, sh - 1, hx + 0.6, sh - 4, 1.2, 1.2, SKIN, 14);
        // lange blonde Haare: hinter dem Kopf bis zur Brust, eine Strähne vorne
        const wv = Math.sin(T * 1.6) * 0.3;
        cap(hx + 1.2, hy - 1, hx + 2.6 + wv, sh + 9, 3.4, 2.4, HAIR, 13);
        ell(hx + 0.4, hy - 0.6, 3.6, 4.6, HAIR, 17);
        ell(hx - 0.6, hy, 2.7, 3.7, SKIN, 20); ell(hx - 3.2, hy + 0.3, 0.7, 0.8, SKIN, 21);
        cap(hx - 1.4, hy - 3.6, hx + 1.6, hy - 2.4, 1.3, 1.6, HAIR, 22);                         // Scheitel
        cap(hx + 1.6, hy - 2, hx + 2.2 + wv, hy + 7, 1.4, 1.2, HAIR, 23);
        g.set(X(hx - 2), hy - 0.4, "•", "#20304a", 24);
        const open = (tB && Math.sin(T * 13) > 0) || (cB && cB[0] > 0.45 && cB[0] < 0.8);
        g.set(X(hx - 2.6), hy + 2, open ? "o" : "-", "#a04050", 24);
        // beide Hände am Becher
        const rx = fx - 4, ry = GY - 35;
        const tx = rx + (hx - 3.4 - rx) * d + (fx - 8.6 - rx) * ch, ty = ry + (hy + 4.6 - ry) * d + (sh + 5 - ry) * ch;
        const [ex, ey] = elbow(fx + 1.6 + sway, sh + 1.4, tx + 0.6, ty + 0.6, 8.5, 8, 1);
        cap(fx + 1.6 + sway, sh + 1.4, ex, ey, 1.4, 1.1, SKIN, 9); cap(ex, ey, tx + 0.6, ty + 0.6, 1.1, 0.9, SKIN, 9);
        const [fx2, fy2] = elbow(fx - 2 + sway, sh + 1.2, tx + 0.4, ty + 0.2, 8.5, 8, 1);
        cap(fx - 2 + sway, sh + 1.2, fx2, fy2, 1.4, 1.1, SKIN, 26); cap(fx2, fy2, tx + 0.4, ty + 0.2, 1.1, 0.9, SKIN, 27);
        g.text(X(fx2 + (tx - fx2) * 0.7) - 1, Math.round(fy2 + (ty - fy2) * 0.7), "=", hsl(45, 20, 80), 27.5);  // Armreif
        cup(tx - 0.4 - d * 0.6, ty - 1.8 - d * 0.6, d * 0.9 - ch * 0.15, level("B"), 28);
        if (tB) bubble(hx - 2, hy - 9, WORDS.B[Math.floor(tB[1] / 4) % 3], -1, clamp(Math.min(tB[0], 1 - tB[0]) * 8));
      }

      // Anstoßen: "Cin cin!" und ein paar Funken zwischen den Bechern
      const cc = act("AB", "cheers");
      if (cc && cc[0] > 0.4) {
        const k = clamp((cc[0] - 0.4) * 4), mx = X(44), my = GY - 45;
        const a = clamp(Math.min(k, (1 - cc[0]) * 6));
        g.text(Math.round(mx - 4), my - 6, "Cin cin!", `rgba(255,214,120,${a})`, 90);
        for (let i = 0; i < 10; i++) {
          const ang = i / 10 * 6.28, rr = 2 + k * 5;
          g.set(mx + Math.cos(ang) * rr / 0.6, my + Math.sin(ang) * rr * 0.6, i % 3 ? "·" : "*", `rgba(255,236,170,${a * (1 - k * 0.6)})`, 90);
        }
      }
    },
  });
})();
