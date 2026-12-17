// Türchen 24: unsere gemeinsame Essens-Bucketlist. Kein ASCII, sondern eine schlichte, gut lesbare Liste:
// Neues hinzufügen, abhaken, Erledigtes steht darunter mit Datum.
// Speicher: Ist FIREBASE_URL gesetzt, teilen sich alle Geräte die Liste (Firebase Realtime Database, REST).
// Sonst bleibt sie nur auf diesem Gerät (localStorage).
(() => {
  const FIREBASE_URL = "https://advent-bucketlist-default-rtdb.europe-west1.firebasedatabase.app";
  const PATH = "bucketlist";
  const SEED = ["Mettbrötchen", "Glühgin", "Nürnberger Döner", "Russisches Essen (Manti)", "Reh (Elke)", "Rinderzunge", "Pizza King", "Knochenmark-Brühe"];

  // ---------- Speicher ----------
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const seedItems = () => Object.fromEntries(SEED.map((text, i) => [`seed${i}`, { text, done: false, added: i }]));
  const local = {
    async load() { try { const v = JSON.parse(localStorage.getItem("advent-bucket") || "null"); if (v) return v; } catch {} const s = seedItems(); this.save(s); return s; },
    save(items) { try { localStorage.setItem("advent-bucket", JSON.stringify(items)); } catch {} },
    async set(id, item) { const all = await this.load(); if (item) all[id] = item; else delete all[id]; this.save(all); },
  };
  const remote = {
    url: id => `${FIREBASE_URL.replace(/\/$/, "")}/${PATH}${id ? "/" + id : ""}.json`,
    async load() {
      const r = await fetch(this.url()); if (!r.ok) throw new Error(r.status);
      let v = await r.json();
      if (!v) { v = seedItems(); await fetch(this.url(), { method: "PUT", body: JSON.stringify(v) }); }
      local.save(v);                                          // Kopie für unterwegs ohne Netz
      return v;
    },
    async set(id, item) {
      const r = await fetch(this.url(id), item ? { method: "PUT", body: JSON.stringify(item) } : { method: "DELETE" });
      if (!r.ok) throw new Error(r.status);
    },
  };
  const store = FIREBASE_URL ? remote : local;

  const CSS = `
  #page{width:100%;height:100%;overflow:auto;display:flex;justify-content:center;align-items:flex-start;padding:46px 4px 8px;-webkit-overflow-scrolling:touch}
  .bl{width:100%;max-width:520px;background:linear-gradient(180deg,#141518,#0a0a0c);color:#e6e8ec;border:1px solid #3a3d44;border-radius:18px;padding:26px 22px 20px;
      box-shadow:0 10px 40px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.06);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;position:relative}
  .bl h1{font-size:27px;margin:0 0 18px;letter-spacing:.2px;background:linear-gradient(180deg,#ffffff 10%,#b9bec7 55%,#7d828c 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
  .bl form{display:flex;gap:8px;margin-bottom:18px}
  .bl input{flex:1;min-width:0;font:inherit;font-size:16px;padding:11px 14px;border:1px solid #33363c;border-radius:12px;background:#1a1b1f;color:inherit;outline:none}
  .bl input::placeholder{color:#6f737c}
  .bl input:focus{border-color:#b9bec7}
  .bl button.add{font:inherit;font-size:20px;font-weight:600;width:48px;border:0;border-radius:12px;background:linear-gradient(180deg,#f2f3f5,#a9aeb7);color:#111;cursor:pointer}
  .bl button.add:active{transform:scale(.97)}
  .bl h2{font-size:12px;text-transform:uppercase;letter-spacing:.12em;color:#8b9099;margin:18px 0 6px;font-weight:600}
  .bl ul{list-style:none;margin:0;padding:0}
  .bl li{display:flex;align-items:center;gap:12px;padding:11px 4px;border-bottom:1px solid #222429;font-size:17px;animation:pop .25s ease}
  .bl li:last-child{border-bottom:0}
  .bl .tick{flex:none;width:26px;height:26px;border-radius:50%;border:2px solid #555a63;background:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:15px;color:#111;padding:0;transition:.15s}
  .bl .tick:hover{border-color:#d4d8de}
  .bl li.done .tick{background:linear-gradient(180deg,#f2f3f5,#a9aeb7);border-color:#c9cdd3}
  .bl li .txt{flex:1;word-break:break-word}
  .bl li.done .txt{color:#7b8089;text-decoration:line-through;text-decoration-color:rgba(200,205,212,.5)}
  .bl li .date{font-size:13px;color:#6f737c;white-space:nowrap}
  .bl .del{flex:none;border:0;background:none;color:#5b5f68;font-size:20px;cursor:pointer;padding:0 2px;line-height:1}
  .bl .del:hover{color:#e6e8ec}
  .bl .empty{color:#6f737c;font-size:15px;padding:8px 4px}
  .bl .status{font-size:12px;color:#5b5f68;text-align:right;margin-top:14px;min-height:1em}
  .bl .confetti{position:absolute;pointer-events:none;font-size:20px;animation:fly 1s ease-out forwards}
  @keyframes pop{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
  @keyframes fly{to{transform:translate(var(--dx),var(--dy)) rotate(var(--r));opacity:0}}`;

  let timer = null, items = {}, root = null;
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const fmt = ms => new Date(ms).toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" });

  function render() {
    if (!root) return;
    const all = Object.entries(items || {});
    const open = all.filter(([, v]) => !v.done).sort((a, b) => (a[1].added || 0) - (b[1].added || 0));
    const done = all.filter(([, v]) => v.done).sort((a, b) => (b[1].doneAt || 0) - (a[1].doneAt || 0));
    const row = ([id, v]) => `<li class="${v.done ? "done" : ""}" data-id="${esc(id)}">
        <button class="tick" aria-label="${v.done ? "Wieder offen" : "Abhaken"}">${v.done ? "✓" : ""}</button>
        <span class="txt">${esc(v.text)}</span>
        ${v.done && v.doneAt ? `<span class="date">${fmt(v.doneAt)}</span>` : ""}
        <button class="del" aria-label="Löschen" title="Löschen">×</button></li>`;
    root.querySelector(".open").innerHTML = open.length ? open.map(row).join("") : `<li class="empty">Alles gegessen! Zeit für neue Ideen 🎉</li>`;
    root.querySelector(".done").innerHTML = done.length ? done.map(row).join("") : `<li class="empty">Noch nichts – bald!</li>`;
    root.querySelector(".cnt").textContent = done.length ? ` (${done.length})` : "";
  }
  const status = t => { const s = root && root.querySelector(".status"); if (s) s.textContent = t; };
  async function refresh() {
    try { items = await store.load(); status(FIREBASE_URL ? "gemeinsame Liste ✓" : ""); }
    catch { items = await local.load(); status("offline – zeige die letzte Kopie"); }
    render();
  }
  async function change(id, item) {
    if (item) items[id] = item; else delete items[id];
    render();
    try { await store.set(id, item); if (FIREBASE_URL) local.save(items); }
    catch { status("Speichern hat nicht geklappt – bitte nochmal versuchen"); setTimeout(refresh, 1500); }
  }
  function confetti(x, y) {
    const box = root.querySelector(".bl"), r = box.getBoundingClientRect();
    for (let i = 0; i < 10; i++) {
      const e = document.createElement("span"); e.className = "confetti";
      e.textContent = ["✨", "🥂", "😋", "❤️", "🍴"][i % 5];
      e.style.left = (x - r.left) + "px"; e.style.top = (y - r.top) + "px";
      const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 60;
      e.style.setProperty("--dx", Math.cos(a) * d + "px"); e.style.setProperty("--dy", Math.sin(a) * d - 30 + "px"); e.style.setProperty("--r", (Math.random() * 120 - 60) + "deg");
      box.appendChild(e); setTimeout(() => e.remove(), 1000);
    }
  }

  registerDay(24, {
    caption: "Türchen 24 · Frohe Weihnachten ❤",
    html(el) {
      root = el;
      if (!document.getElementById("bl-css")) { const st = document.createElement("style"); st.id = "bl-css"; st.textContent = CSS; document.head.appendChild(st); }
      el.innerHTML = `<div class="bl">
        <h1>Gourmet Bucketlist</h1>
        <form><input placeholder="Neue Idee …" maxlength="80" enterkeyhint="done"><button class="add" type="submit">+</button></form>
        <h2>Noch offen</h2><ul class="open"></ul>
        <h2>Schon gegessen<span class="cnt"></span></h2><ul class="done"></ul>
        <div class="status"></div></div>`;
      el.querySelector("form").onsubmit = e => {
        e.preventDefault();
        const inp = el.querySelector("input"), text = inp.value.trim(); if (!text) return;
        inp.value = ""; change(newId(), { text, done: false, added: Date.now() });
      };
      el.addEventListener("click", e => {
        const li = e.target.closest("li[data-id]"); if (!li) return;
        const id = li.dataset.id, v = items[id]; if (!v) return;
        if (e.target.closest(".del")) { change(id, null); return; }
        if (e.target.closest(".tick") || e.target.closest(".txt")) {
          const done = !v.done;
          if (done) confetti(e.clientX, e.clientY);
          change(id, done ? { ...v, done: true, doneAt: Date.now() } : { text: v.text, done: false, added: v.added || Date.now() });
        }
      });
      items = {}; render(); refresh();
      clearInterval(timer); if (FIREBASE_URL) timer = setInterval(refresh, 8000);   // Änderungen vom anderen Handy holen
    },
    unmount() { clearInterval(timer); root = null; },
  });
})();
