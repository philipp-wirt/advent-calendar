// ===== Einstellungen =====
const YEAR = 2026;              // Kalenderjahr
const TZ = "Europe/Rome";       // Zeitzone, in der Türchen um 00:00 aufgehen
const ORDER = [7,15,1,22,11,4,18,9,24,13,2,20,6,16,10,23,3,12,19,8,14,21,5,17]; // Türchen-Anordnung

const TITLE = String.raw`
           *            .        *        .
     .          /\          *         .
               /  \    A D V E N T S -
      *       /<>  \       K A L E N D E R
             /  o   \      f ü r   C L A R A
            /________\   *        .
     .         |  |             *         .
`;

// Vorschau zum Testen: ?vorschau öffnet alles (nur für dich, nicht mitschicken)
const PREVIEW = new URLSearchParams(location.search).has("vorschau");

function todayInTZ() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "numeric", day: "numeric" })
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day };
}
function isUnlocked(n) {
  if (PREVIEW) return true;
  const t = todayInTZ();
  if (t.y > YEAR) return true;
  return t.y === YEAR && t.m === 12 && t.d >= n;
}
function daysUntil(n) {
  const t = todayInTZ();
  const now = Date.UTC(t.y, t.m - 1, t.d), target = Date.UTC(YEAR, 11, n);
  return Math.round((target - now) / 864e5);
}

const store = {
  get() { try { return JSON.parse(localStorage.getItem("advent-open") || "[]"); } catch { return []; } },
  add(n) { try { const s = new Set(this.get()); s.add(n); localStorage.setItem("advent-open", JSON.stringify([...s])); } catch {} },
};

// ===== Kalender =====
const $ = id => document.getElementById(id);
$("title").textContent = TITLE.replace(/^\n/, "");

function renderGrid() {
  const opened = new Set(store.get()), t = todayInTZ();
  $("grid").innerHTML = "";
  for (const n of ORDER) {
    const b = document.createElement("button");
    const unlocked = isUnlocked(n);
    const isToday = !PREVIEW && t.y === YEAR && t.m === 12 && t.d === n;
    b.className = "d" + (unlocked ? "" : " locked") + (opened.has(n) ? " open" : "") + (isToday && !opened.has(n) ? " today" : "");
    b.innerHTML = `${String(n).padStart(2, "0")}<small>${opened.has(n) ? "[ offen ]" : unlocked ? (isToday ? "[ heute ]" : "[ ... ]") : "[ zu ]"}</small>`;
    b.setAttribute("aria-label", `Türchen ${n}`);
    b.onclick = () => tryOpen(n, b);
    $("grid").appendChild(b);
  }
}

function tryOpen(n, btn) {
  if (!isUnlocked(n)) {
    const k = daysUntil(n);
    btn.classList.remove("shake"); void btn.offsetWidth; btn.classList.add("shake");
    $("hint").textContent = k === 1 ? `Türchen ${n} geht erst morgen auf. Nicht schummeln! ;)`
      : `Türchen ${n} ist noch zu. Noch ${k} Tage Geduld …`;
    return;
  }
  $("hint").textContent = "";
  openDoor(n);
}

// ===== Türchen-Ansicht =====
let raf = null, current = null;
const renderer = ASCII.createRenderer($("art"));

function loadDay(n) {
  if (window.DAYS[n]) return Promise.resolve(window.DAYS[n]);
  return new Promise(res => {
    const s = document.createElement("script");
    s.src = `days/day${String(n).padStart(2, "0")}.js`;
    s.onload = () => res(window.DAYS[n] || null);
    s.onerror = () => res(null);
    document.head.appendChild(s);
  });
}

async function openDoor(n, push = true) {
  const def = await loadDay(n) || window.DAYS[0];
  store.add(n);
  if (push) history.pushState({ door: n }, "", `#${n}`);
  show(def, n);
}

function show(def, n) {
  $("calendar").hidden = true; $("door").hidden = false;
  $("caption").textContent = def.caption ? def.caption.replace("{n}", n) : "";
  // Türchen als normale Webseite (statt ASCII-Animation)
  const old = $("page"); if (old) old.remove();
  $("art").hidden = !!def.html;
  if (def.html) {
    cancelAnimationFrame(raf);
    const el = document.createElement("div"); el.id = "page";
    $("stage").appendChild(el);
    current = { def, page: el };
    def.html(el);
    return;
  }
  const grid = ASCII.createGrid(def.cols, def.rows);
  current = { def, grid, start: performance.now() };
  const fit = () => { const r = $("stage").getBoundingClientRect(); renderer.fit(grid, r); };
  current.fit = fit; fit();
  cancelAnimationFrame(raf);
  const loop = now => {
    if (!current) return;
    grid.clear();
    def.frame(grid, (now - current.start) / 1000);
    if (def.vary) ASCII.applyVary(grid);
    renderer.draw(grid);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}

function close() {
  if (current && current.def.unmount) current.def.unmount();
  const pg = $("page"); if (pg) pg.remove();
  current = null; cancelAnimationFrame(raf);
  $("door").hidden = true; $("calendar").hidden = false;
  renderGrid();
}

// Zurück: war die Tür im Kalender geöffnet, einfach einen Schritt zurück; nach Neuladen direkt zum Kalender
function goBack() {
  if (history.state && history.state.door) history.back();
  else { history.replaceState(null, "", location.pathname + location.search); close(); }
}
$("back").onclick = goBack;
window.addEventListener("popstate", () => { const n = +location.hash.slice(1); n && isUnlocked(n) ? openDoor(n, false) : close(); });
window.addEventListener("resize", () => current && current.fit && current.fit());
document.addEventListener("keydown", e => e.key === "Escape" && current && !(e.target.matches && e.target.matches("input, textarea")) && goBack());

// Platzhalter, falls ein Tag noch keine Datei hat
registerDay(0, {
  cols: 50, rows: 14, caption: "Hier wird noch gebastelt …",
  frame(g, t) {
    const box = ["+----------------------+", "|                      |", "|   kommt bald  :)     |", "|                      |", "+----------------------+"];
    box.forEach((l, i) => g.text(13, 4 + i, l, "#ffd166"));
    for (let i = 0; i < 40; i++) { const x = (ASCII.hash(i, 1) * 50) | 0, y = ((ASCII.hash(i, 2) * 14 + t * (1 + ASCII.hash(i, 3))) % 14) | 0; g.set(x, y, "*", "#8fa3ff", -1); }
  },
});

renderGrid();
const initial = +location.hash.slice(1);
if (initial && isUnlocked(initial)) openDoor(initial, false);
setInterval(() => !current && renderGrid(), 60000); // um Mitternacht automatisch aktualisieren
