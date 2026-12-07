(() => {
  "use strict";

  const BIRDS = window.BIRDS;
  const BY_ID = Object.fromEntries(BIRDS.map(b => [b.id, b]));
  const MAX_BOX = 5;           // Leitner-Fächer 0 (neu) … 5 (sicher)
  const MASTER_BOX = 4;        // ab hier gilt ein Vogel als „gelernt“
  const KEY = "voegel-lernen-v1";

  // ---------- Speicher ----------
  const defaults = () => ({
    set: "all",
    hideNames: false,
    marked: [...window.FLYER_MARKED],
    stats: {},               // id -> { box, right, wrong, seen }
    quiz: { mode: "img2name", len: 10 },
    history: []              // [{ t, mode, right, total }]
  });
  let S;
  try {
    S = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || "{}"));
  } catch (e) { S = defaults(); }
  S.marked = S.marked.filter(id => BY_ID[id]);
  if (!["img2name", "name2img", "type", "mix"].includes(S.quiz.mode)) S.quiz.mode = "img2name";
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* privat-modus */ } };

  const st = id => (S.stats[id] ||= { box: 0, right: 0, wrong: 0, seen: 0 });
  function record(id, ok) {
    const s = st(id);
    s.seen++;
    if (ok) { s.right++; s.box = Math.min(MAX_BOX, s.box + 1); }
    else { s.wrong++; s.box = 1; } // falsch: zurück in Fach 1
    s.last = Date.now();
    save();
  }

  // ---------- Hilfen ----------
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pool = () => S.set === "marked" && S.marked.length ? BIRDS.filter(b => S.marked.includes(b.id)) : BIRDS;
  const isMarked = id => S.marked.includes(id);

  function img(b, { size = "s", alt, cls = "", eager = false } = {}) {
    const a = alt ?? b.name;
    const src = size === "l" ? `img/${b.id}.webp` : `img/${b.id}-s.webp`;
    const srcset = `img/${b.id}-s.webp 600w, img/${b.id}.webp 1400w`;
    const sizes = size === "l" ? "(min-width: 900px) 60vw, 100vw" : "(min-width: 1200px) 20vw, (min-width: 900px) 25vw, (min-width: 560px) 33vw, 50vw";
    return `<img class="${cls}" src="${src}" srcset="${srcset}" sizes="${sizes}" alt="${esc(a)}" ${eager ? "" : 'loading="lazy"'} decoding="async">`;
  }
  const dots = box => `<span class="dots ${box >= MAX_BOX ? "full" : ""}" title="Lernstand ${box} von ${MAX_BOX}" aria-label="Lernstand ${box} von ${MAX_BOX}">${Array.from({ length: MAX_BOX }, (_, i) => `<i class="${i < box ? "on" : ""}"></i>`).join("")}</span>`;

  function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast"; t.textContent = msg; t.setAttribute("role", "status");
    document.body.append(t);
    setTimeout(() => t.remove(), 1800);
  }

  // Bestätigung ohne confirm(): erster Tipp fragt nach, zweiter führt aus
  function confirmTap(btn, askLabel, fn) {
    const orig = btn.textContent; let armed = false, timer;
    btn.addEventListener("click", () => {
      if (!armed) {
        armed = true; btn.textContent = askLabel;
        timer = setTimeout(() => { armed = false; btn.textContent = orig; }, 3000);
        return;
      }
      clearTimeout(timer); fn();
    });
  }

  // Gewichtete Auswahl: schwache Vögel kommen öfter dran
  function pickWeighted(list, avoid = []) {
    const cand = list.filter(b => !avoid.includes(b.id));
    const use = cand.length ? cand : list;
    const w = use.map(b => { const x = MAX_BOX + 1 - st(b.id).box; return x * x; });
    let r = Math.random() * w.reduce((a, c) => a + c, 0);
    for (let i = 0; i < use.length; i++) { r -= w[i]; if (r <= 0) return use[i]; }
    return use[use.length - 1];
  }

  // Ablenker: zuerst Verwechslungskandidaten, dann zufällige
  function distractors(b, n = 3) {
    const out = [];
    for (const id of shuffle(b.confuse || [])) if (out.length < Math.min(2, n) && BY_ID[id]) out.push(BY_ID[id]);
    const rest = shuffle(BIRDS.filter(x => x.id !== b.id && !out.includes(x)));
    // bevorzugt aus dem aktuellen Lernset
    const p = pool().map(x => x.id);
    rest.sort((x, y) => (p.includes(y.id) ? 1 : 0) - (p.includes(x.id) ? 1 : 0));
    while (out.length < n && rest.length) out.push(rest.shift());
    return out;
  }

  // Eingabe-Vergleich (Umlaute, Groß/Klein, Bindestriche egal)
  const norm = s => s.toLowerCase().trim()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z]/g, "");
  function lev(a, b) {
    const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  // "exact" | "typo" | "wrong"
  function checkTyped(input, b) {
    const x = norm(input);
    if (!x) return "wrong";
    const targets = [b.name, b.alt].filter(Boolean).map(norm);
    if (targets.includes(x)) return "exact";
    // Tippfehler nur tolerieren, wenn die Eingabe nicht genau ein anderer Vogel ist
    if (BIRDS.some(o => o.id !== b.id && [o.name, o.alt].filter(Boolean).map(norm).includes(x))) return "wrong";
    for (const t of targets) {
      const tol = t.length >= 10 ? 2 : t.length >= 5 ? 1 : 0;
      if (lev(x, t) <= tol) return "typo";
    }
    return "wrong";
  }

  // ---------- Router ----------
  const app = $("#app");
  let view = "gallery";
  const views = { gallery: renderGallery, cards: renderCards, quiz: renderQuiz, progress: renderProgress };

  function go(v, { keep = false } = {}) {
    view = views[v] ? v : "gallery";
    $$(".tabs button").forEach(b => { if (b.dataset.view === view) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    if (!keep) { quizState = null; cardState = null; }
    views[view]();
    if (location.hash.slice(1) !== view) history.replaceState(null, "", "#" + view);
    window.scrollTo({ top: 0 });
  }

  function updateHeader() {
    $("#count-all").textContent = BIRDS.length;
    $("#count-marked").textContent = S.marked.length;
    $$(".set-switch button").forEach(b => b.setAttribute("aria-checked", String(b.dataset.set === S.set)));
  }

  $$(".tabs button").forEach(b => b.addEventListener("click", () => go(b.dataset.view)));
  $$(".set-switch button").forEach(b => b.addEventListener("click", () => {
    if (b.dataset.set === "marked" && !S.marked.length) { toast("Noch keine Vögel markiert"); return; }
    S.set = b.dataset.set; save(); updateHeader(); go(view);
  }));

  // ---------- Galerie ----------
  let searchTerm = "";
  function renderGallery() {
    const list = pool();
    app.innerHTML = `
      <div class="view-head">
        <div>
          <h2>Galerie</h2>
          <p class="sub">${list.length} Vögel ${S.set === "marked" ? "(markiert)" : ""} · Tippe auf einen Vogel für Details</p>
        </div>
        <div class="gallery-tools">
          <input class="search" type="search" placeholder="Suchen…" aria-label="Vogel suchen" value="${esc(searchTerm)}" ${S.hideNames ? "disabled" : ""}>
          <label class="toggle"><input type="checkbox" id="hide" ${S.hideNames ? "checked" : ""}> Namen verdecken</label>
        </div>
      </div>
      <div class="grid" id="grid"></div>`;
    const grid = $("#grid");
    const draw = () => {
      const q = norm(searchTerm);
      const shown = list.filter(b => S.hideNames || !q || norm(b.name).includes(q) || (b.alt && norm(b.alt).includes(q)));
      grid.innerHTML = shown.map(b => `
        <button class="bird-tile" data-id="${b.id}" aria-label="${S.hideNames ? "Unbekannter Vogel – aufdecken" : esc(b.name)}">
          <div class="pic">${img(b, { alt: S.hideNames ? "Vogel" : b.name })}</div>
          ${isMarked(b.id) ? '<span class="mark" title="Markiert" aria-hidden="true">✓</span>' : ""}
          <div class="meta">
            <span class="nm ${S.hideNames ? "hidden" : ""}">${esc(b.name)}</span>
            <div class="row">${dots(st(b.id).box)}</div>
          </div>
        </button>`).join("") || `<p class="empty">Kein Vogel gefunden.</p>`;
    };
    draw();
    grid.addEventListener("click", e => {
      const t = e.target.closest(".bird-tile"); if (!t) return;
      if (S.hideNames) {
        const nm = $(".nm", t);
        if (nm.classList.contains("hidden")) { nm.classList.remove("hidden"); return; }
      }
      openDetail(t.dataset.id, shownIds());
    });
    const shownIds = () => $$(".bird-tile", grid).map(t => t.dataset.id);
    $(".search").addEventListener("input", e => { searchTerm = e.target.value; draw(); });
    $("#hide").addEventListener("change", e => { S.hideNames = e.target.checked; save(); renderGallery(); });
  }

  // ---------- Detail ----------
  const dlg = $("#detail");
  let detailList = [], detailIdx = 0;
  function openDetail(id, list = BIRDS.map(b => b.id)) {
    detailList = list.includes(id) ? list : [id];
    detailIdx = detailList.indexOf(id);
    drawDetail();
    if (!dlg.open) dlg.showModal();
  }
  function drawDetail() {
    const b = BY_ID[detailList[detailIdx]];
    const s = st(b.id);
    dlg.innerHTML = `
      <div class="detail-wrap">
        <div class="detail-top">
          <button class="icon-btn" data-act="close" aria-label="Schließen">✕</button>
          <div class="nav">
            <button class="icon-btn" data-act="prev" aria-label="Vorheriger Vogel" ${detailList.length < 2 ? "disabled" : ""}>‹</button>
            <button class="icon-btn" data-act="next" aria-label="Nächster Vogel" ${detailList.length < 2 ? "disabled" : ""}>›</button>
          </div>
        </div>
        <div class="detail-main">
          <div class="detail-img" title="Zum Vergrößern tippen">${img(b, { size: "l", eager: true })}</div>
          <div class="detail-body">
            <div>
              <h2 id="detail-title">${esc(b.name)}</h2>
              ${b.alt ? `<div class="alt">auch: ${esc(b.alt)}</div>` : ""}
            </div>
            <div class="section"><h3>Nicht verwechseln mit</h3>
              <div class="confuse">${b.confuse.map(id => BY_ID[id]).map(c => `
                <button data-goto="${c.id}"><div class="p">${img(c)}</div><span>${esc(c.name)}</span></button>`).join("")}</div>
            </div>
            <div class="section"><h3>Dein Stand</h3>
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">${dots(s.box)}
                <span class="sub" style="margin:0">${s.right} richtig · ${s.wrong} falsch</span></div>
            </div>
            <div><button class="btn ${isMarked(b.id) ? "" : "primary"}" data-act="mark">${isMarked(b.id) ? "✓ Markierung entfernen" : "✓ Markieren"}</button></div>
          </div>
        </div>
      </div>`;
    dlg.scrollTop = 0;
  }
  dlg.addEventListener("click", e => {
    if (e.target === dlg) { dlg.close(); return; }
    const act = e.target.closest("[data-act]")?.dataset.act;
    const gotoId = e.target.closest("[data-goto]")?.dataset.goto;
    if (act === "close") dlg.close();
    else if (act === "prev") { detailIdx = (detailIdx - 1 + detailList.length) % detailList.length; drawDetail(); }
    else if (act === "next") { detailIdx = (detailIdx + 1) % detailList.length; drawDetail(); }
    else if (act === "mark") {
      const id = detailList[detailIdx];
      S.marked = isMarked(id) ? S.marked.filter(x => x !== id) : [...S.marked, id];
      if (!S.marked.length && S.set === "marked") S.set = "all";
      save(); updateHeader(); drawDetail();
    } else if (gotoId) { openDetail(gotoId, [gotoId, ...detailList.filter(x => x !== gotoId)]); }
    else if (e.target.closest(".detail-img")) { e.target.closest(".detail-img").classList.toggle("zoomed"); }
  });
  dlg.addEventListener("close", () => { if (view === "gallery" || view === "progress") views[view](); });
  dlg.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") { detailIdx = (detailIdx + 1) % detailList.length; drawDetail(); }
    if (e.key === "ArrowLeft") { detailIdx = (detailIdx - 1 + detailList.length) % detailList.length; drawDetail(); }
  });
  // Wischen im Detail
  let tx = null;
  dlg.addEventListener("touchstart", e => { tx = e.touches[0].clientX; }, { passive: true });
  dlg.addEventListener("touchend", e => {
    if (tx == null || detailList.length < 2) return;
    const dx = e.changedTouches[0].clientX - tx; tx = null;
    if ($(".detail-img.zoomed", dlg)) return;
    if (Math.abs(dx) > 70) { detailIdx = (detailIdx + (dx < 0 ? 1 : -1) + detailList.length) % detailList.length; drawDetail(); }
  }, { passive: true });

  // ---------- Karteikarten ----------
  let cardState = null;
  function renderCards() {
    if (!cardState) cardState = { cur: null, shown: false, recent: [], done: 0, right: 0 };
    const list = pool();
    if (!cardState.cur) cardState.cur = pickWeighted(list, cardState.recent);
    const b = cardState.cur, s = st(b.id);
    app.innerHTML = `
      <div class="flash">
        <div class="view-head">
          <div><h2>Karteikarten</h2><p class="sub">Bild ansehen, Namen überlegen, dann aufdecken. Schwache Vögel kommen öfter.</p></div>
        </div>
        <div class="flash-meta"><span>Diese Runde: ${cardState.right} / ${cardState.done} gewusst</span>${dots(s.box)}</div>
        <div class="card flash-card">
          <div class="pic">${img(b, { size: "l", alt: cardState.shown ? b.name : "Welcher Vogel ist das?", eager: true })}</div>
          <div class="answer ${cardState.shown ? "" : "hidden-ans"}">
            ${cardState.shown ? `
              <div class="big-name">${esc(b.name)}${b.alt ? ` <span class="sub" style="font-size:1rem;font-weight:600">(${esc(b.alt)})</span>` : ""}</div>
`
            : `<button class="btn primary" id="reveal" style="min-width:220px;min-height:54px">Aufdecken</button>`}
          </div>
        </div>
        ${cardState.shown ? `
          <div class="flash-actions">
            <button class="btn bad" id="no">✗ Nicht gewusst</button>
            <button class="btn good" id="yes">✓ Gewusst</button>
          </div>` : ""}
      </div>`;
    $("#reveal")?.addEventListener("click", () => { cardState.shown = true; renderCards(); });
    const answer = ok => {
      record(b.id, ok);
      cardState.done++; if (ok) cardState.right++;
      cardState.recent = [b.id, ...cardState.recent].slice(0, Math.min(4, Math.max(0, list.length - 2)));
      cardState.cur = null; cardState.shown = false;
      renderCards();
    };
    $("#yes")?.addEventListener("click", () => answer(true));
    $("#no")?.addEventListener("click", () => answer(false));
  }

  // ---------- Quiz ----------
  const MODES = [
    { id: "img2name", e: "🖼️", t: "Bild → Name", d: "Bild sehen, richtigen Namen wählen" },
    { id: "name2img", e: "🔎", t: "Name → Bild", d: "Name lesen, richtiges Bild wählen" },
    { id: "type", e: "⌨️", t: "Name eintippen", d: "Wie in der Prüfung: Namen selbst schreiben" },
    { id: "mix", e: "🎲", t: "Gemischt", d: "Alles durcheinander" }
  ];
  let quizState = null;

  function renderQuiz() {
    if (!quizState) return renderQuizSetup();
    if (quizState.i >= quizState.qs.length) return renderQuizSummary();
    renderQuestion();
  }

  function renderQuizSetup() {
    const n = pool().length;
    const lens = [10, 20, n].filter((v, i, a) => v <= Math.max(n, 10) && a.indexOf(v) === i);
    if (!lens.includes(S.quiz.len)) S.quiz.len = lens[0];
    app.innerHTML = `
      <div class="quiz">
        <div class="view-head"><div><h2>Quiz</h2><p class="sub">${n} Vögel im Lernset ${S.set === "marked" ? "(nur markierte)" : ""}</p></div></div>
        <div class="card setup">
          <div>
            <h3>Art der Fragen</h3>
            <div class="opt-grid">${MODES.map(m => `
              <button class="opt" data-mode="${m.id}" aria-pressed="${S.quiz.mode === m.id}">
                <span class="e" aria-hidden="true">${m.e}</span><span><span class="t">${m.t}</span><span class="d">${m.d}</span></span>
              </button>`).join("")}</div>
          </div>
          <div>
            <h3>Anzahl Fragen</h3>
            <div class="seg">${lens.map(l => `<button data-len="${l}" aria-pressed="${S.quiz.len === l}">${l === n ? `Alle (${n})` : l}</button>`).join("")}</div>
          </div>
          <button class="btn primary" id="start" style="min-height:54px;font-size:1.05rem">Quiz starten</button>
        </div>
      </div>`;
    $$(".opt").forEach(o => o.addEventListener("click", () => { S.quiz.mode = o.dataset.mode; save(); renderQuizSetup(); }));
    $$(".seg button").forEach(o => o.addEventListener("click", () => { S.quiz.len = +o.dataset.len; save(); renderQuizSetup(); }));
    $("#start").addEventListener("click", startQuiz);
  }

  function startQuiz() {
    const list = pool();
    const len = S.quiz.len;
    // Bei „Alle“: jeder Vogel genau einmal; sonst gewichtet, ohne direkte Wiederholung
    let birds;
    if (len >= list.length) birds = shuffle(list);
    else {
      birds = []; const used = [];
      for (let i = 0; i < len; i++) {
        const avoid = list.length > len ? used : used.slice(-Math.min(4, list.length - 1));
        const b = pickWeighted(list, avoid); birds.push(b); used.push(b.id);
      }
    }
    const types = ["img2name", "name2img", "type"];
    const qs = birds.map(b => makeQuestion(b, S.quiz.mode === "mix" ? types[Math.floor(Math.random() * types.length)] : S.quiz.mode));
    quizState = { qs, i: 0, right: 0, answered: false, mistakes: [] };
    renderQuiz();
  }

  function makeQuestion(b, type) {
    if (type === "img2name" || type === "name2img") {
      return { type, b, options: shuffle([b, ...distractors(b, 3)]) };
    }
    return { type, b };
  }

  function renderQuestion() {
    const q = quizState.qs[quizState.i];
    const total = quizState.qs.length;
    const head = `
      <div class="qbar"><i style="width:${(quizState.i / total) * 100}%"></i></div>
      <div class="qhead"><span>Frage ${quizState.i + 1} von ${total}</span><span>${quizState.right} richtig</span>
        <button class="btn small ghost" id="quit">Beenden</button></div>`;
    let body = "";
    if (q.type === "img2name") {
      body = `<div class="pic">${img(q.b, { size: "l", alt: "Gesuchter Vogel", eager: true })}</div>
        <div class="prompt">Welcher Vogel ist das?</div>
        <div class="answers">${q.options.map(o => `<button class="ans" data-id="${o.id}">${esc(o.name)}</button>`).join("")}</div>`;
    } else if (q.type === "name2img") {
      body = `<div class="prompt">Welches Bild zeigt: <span style="color:var(--accent)">${esc(q.b.name)}</span>?${q.b.alt ? `<small>auch: ${esc(q.b.alt)}</small>` : ""}</div>
        <div class="answers img-answers">${q.options.map((o, i) => `
          <button class="ans img-ans" data-id="${o.id}" aria-label="Bild ${i + 1}"><div class="p">${img(o, { alt: `Bild ${i + 1}` })}</div><span class="cap"></span></button>`).join("")}</div>`;
    } else if (q.type === "type") {
      body = `<div class="pic">${img(q.b, { size: "l", alt: "Gesuchter Vogel", eager: true })}</div>
        <div class="prompt">Wie heißt dieser Vogel?<small>Groß-/Kleinschreibung egal. ae/oe/ue statt ä/ö/ü geht auch.</small></div>
        <form class="type-row" id="tform" autocomplete="off">
          <input id="tin" type="text" inputmode="text" autocapitalize="words" autocorrect="off" spellcheck="false" placeholder="Name des Vogels" aria-label="Name des Vogels">
          <button class="btn primary" type="submit">Prüfen</button>
        </form>
        <div class="umlauts" aria-label="Sonderzeichen">${["ä", "ö", "ü", "ß"].map(c => `<button type="button" data-ch="${c}">${c}</button>`).join("")}</div>
        <div style="height:12px"></div>`;
    }
    app.innerHTML = `<div class="quiz">${head}<div class="card qcard">${body}<div id="fb"></div></div></div>`;
    confirmTap($("#quit"), "Wirklich beenden?", () => {
      const done = quizState.i + (quizState.answered ? 1 : 0);
      if (done === 0) { quizState = null; renderQuiz(); return; }
      quizState.qs = quizState.qs.slice(0, done); quizState.i = done; renderQuiz();
    });
    quizState.answered = false;

    if (q.type === "img2name" || q.type === "name2img") {
      $$(".ans").forEach(btn => btn.addEventListener("click", () => {
        if (quizState.answered) return;
        const ok = btn.dataset.id === q.b.id;
        $$(".ans").forEach(x => {
          x.disabled = true;
          if (x.dataset.id === q.b.id) x.classList.add("correct");
          if (q.type === "name2img") $(".cap", x).textContent = BY_ID[x.dataset.id].name;
        });
        if (!ok) btn.classList.add("wrong");
        const chosen = BY_ID[btn.dataset.id];
        finish(ok, ok ? "Richtig!" : `Falsch – richtig ist: ${q.b.name}`,
          ok ? "" : `Du hast ${q.type === "img2name" ? "„" + chosen.name + "“" : "das Bild von „" + chosen.name + "“"} gewählt.`);
      }));
    } else if (q.type === "type") {
      const inp = $("#tin");
      setTimeout(() => inp.focus({ preventScroll: true }), 50);
      $$(".umlauts button").forEach(bt => bt.addEventListener("click", () => {
        const p = inp.selectionStart ?? inp.value.length;
        inp.value = inp.value.slice(0, p) + bt.dataset.ch + inp.value.slice(inp.selectionEnd ?? p);
        inp.focus(); inp.setSelectionRange(p + 1, p + 1);
      }));
      $("#tform").addEventListener("submit", e => {
        e.preventDefault();
        if (quizState.answered) { next(); return; }
        if (!inp.value.trim()) { inp.focus(); return; }
        const r = checkTyped(inp.value, q.b);
        inp.readOnly = true;
        inp.classList.add(r === "wrong" ? "wrong" : "correct");
        $(".umlauts").remove();
        const names = q.b.name + (q.b.alt ? ` (auch: ${q.b.alt})` : "");
        if (r === "exact") finish(true, "Richtig!", "");
        else if (r === "typo") finish(true, "Fast richtig – zählt als richtig.", `Richtige Schreibweise: ${names}`);
        else finish(false, `Falsch – richtig ist: ${names}`, "");
      });
    }
  }

  function finish(ok, msg, more) {
    const q = quizState.qs[quizState.i];
    quizState.answered = true;
    if (ok) quizState.right++;
    else quizState.mistakes.push(q);
    record(q.b.id, ok);
    $("#fb").innerHTML = `
      <div class="feedback ${ok ? "ok" : "no"}" role="status">${esc(msg)}${more ? `<div class="more">${esc(more)}</div>` : ""}</div>
      <div class="next-row"><button class="btn primary" id="next">${quizState.i + 1 < quizState.qs.length ? "Weiter →" : "Ergebnis anzeigen"}</button></div>`;
    const nb = $("#next");
    nb.addEventListener("click", next);
    if (q.type !== "type") nb.focus({ preventScroll: true });
    nb.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function next() { quizState.i++; renderQuiz(); }

  function renderQuizSummary() {
    const { right, qs, mistakes } = quizState;
    const total = qs.length;
    if (total && !quizState.saved) {
      S.history = [...S.history, { t: Date.now(), mode: S.quiz.mode, right, total }].slice(-50); save(); quizState.saved = true;
    }
    const pct = total ? Math.round(right / total * 100) : 0;
    app.innerHTML = `
      <div class="quiz">
        <div class="card summary">
          <div class="sub">Ergebnis</div>
          <div class="score">${right} / ${total}</div>
          <p style="font-weight:700;margin:8px 0 0">${total === 0 ? "Keine Fragen beantwortet." : pct === 100 ? "Perfekt! 🎉" : pct >= 80 ? "Sehr gut! 👍" : pct >= 50 ? "Gut, weiter üben! 💪" : "Dranbleiben – Wiederholung hilft! 🌱"}</p>
          ${mistakes.length ? `<h3 style="margin:18px 0 0;text-align:left;font-size:1rem">Das solltest du wiederholen:</h3>
            <div class="mistakes">${mistakes.map(q => `
              <button class="mistake" data-id="${q.b.id}" style="border:1px solid var(--line);text-align:left">
                <div class="p">${img(q.b)}</div>
                <div class="t"><b>${esc(q.b.name)}</b>${q.b.alt ? `auch: ${esc(q.b.alt)}` : ""}</div>
              </button>`).join("")}</div>` : ""}
          <div style="display:grid;gap:10px;margin-top:18px">
            ${mistakes.length ? `<button class="btn primary" id="retry">Nur Fehler wiederholen (${mistakes.length})</button>` : ""}
            <button class="btn ${mistakes.length ? "" : "primary"}" id="again">Neues Quiz</button>
          </div>
        </div>
      </div>`;
    $$(".mistake").forEach(m => m.addEventListener("click", () => openDetail(m.dataset.id, mistakes.map(q => q.b.id).filter((v, i, a) => a.indexOf(v) === i))));
    $("#again").addEventListener("click", () => { quizState = null; renderQuiz(); });
    $("#retry")?.addEventListener("click", () => {
      const qs2 = shuffle(mistakes).map(q => makeQuestion(q.b, q.type));
      quizState = { qs: qs2, i: 0, right: 0, answered: false, mistakes: [] };
      renderQuiz();
    });
  }

  // ---------- Fortschritt ----------
  function renderProgress() {
    const list = pool();
    const counts = [0, 0, 0]; // neu, am Lernen, gelernt
    list.forEach(b => { const x = st(b.id).box; counts[x === 0 ? 0 : x >= MASTER_BOX ? 2 : 1]++; });
    const tot = list.reduce((a, b) => { const s = st(b.id); a.r += s.right; a.w += s.wrong; return a; }, { r: 0, w: 0 });
    const acc = tot.r + tot.w ? Math.round(tot.r / (tot.r + tot.w) * 100) : null;
    const sorted = [...list].sort((a, b) => st(a.id).box - st(b.id).box || (st(b.id).wrong - st(a.id).wrong) || a.name.localeCompare(b.name, "de"));
    const lastQ = S.history[S.history.length - 1];
    const w = n => list.length ? (n / list.length * 100) : 0;
    app.innerHTML = `
      <div class="view-head"><div><h2>Fortschritt</h2><p class="sub">${S.set === "marked" ? "Markierte Vögel" : "Alle Vögel"} · gespeichert auf diesem Gerät</p></div></div>
      <div class="stats">
        <div class="card stat"><b>${counts[2]} / ${list.length}</b><span>gelernt (Stufe ${MASTER_BOX}+)</span></div>
        <div class="card stat"><b>${counts[1]}</b><span>am Lernen</span></div>
        <div class="card stat"><b>${counts[0]}</b><span>noch neu</span></div>
        <div class="card stat"><b>${acc == null ? "–" : acc + " %"}</b><span>Trefferquote${lastQ ? ` · letztes Quiz ${lastQ.right}/${lastQ.total}` : ""}</span></div>
      </div>
      <div class="card" style="padding:14px;margin-bottom:16px">
        <div class="bigbar" role="img" aria-label="${counts[2]} gelernt, ${counts[1]} am Lernen, ${counts[0]} neu">
          <i style="width:${w(counts[2])}%;background:var(--gold)"></i>
          <i style="width:${w(counts[1])}%;background:var(--accent-2)"></i>
        </div>
        <div class="legend"><span style="--c:var(--gold)">gelernt</span><span style="--c:var(--accent-2)">am Lernen</span><span style="--c:#d6d8c4">neu</span></div>
      </div>
      <h3 style="margin:0 0 8px;font-size:1rem">Schwächste zuerst</h3>
      <div class="plist">${sorted.map(b => { const s = st(b.id); return `
        <button class="prow" data-id="${b.id}">
          <div class="p">${img(b)}</div>
          <div><div class="n">${esc(b.name)} ${isMarked(b.id) ? '<span style="color:var(--bad)">✓</span>' : ""}</div>
            <div class="s">${s.right} × richtig · ${s.wrong} × falsch</div></div>
          ${dots(s.box)}
        </button>`; }).join("")}</div>
      <div class="danger-zone">
        <button class="btn" id="practice-weak">Schwächste als Karten üben</button>
        <button class="btn bad" id="reset">Fortschritt zurücksetzen</button>
        <button class="btn ghost" id="reset-marks">Markierungen wie im Faltblatt</button>
      </div>`;
    $$(".prow").forEach(r => r.addEventListener("click", () => openDetail(r.dataset.id, sorted.map(b => b.id))));
    $("#practice-weak").addEventListener("click", () => go("cards"));
    confirmTap($("#reset"), "Nochmal tippen zum Löschen", () => {
      S.stats = {}; S.history = []; save(); renderProgress(); toast("Fortschritt zurückgesetzt");
    });
    $("#reset-marks").addEventListener("click", () => {
      S.marked = [...window.FLYER_MARKED]; save(); updateHeader(); renderProgress(); toast("Markierungen wiederhergestellt (11 Vögel)");
    });
  }

  // ---------- Start ----------
  updateHeader();
  window.addEventListener("hashchange", () => { const v = location.hash.slice(1); if (v !== view && views[v]) go(v); });
  go(location.hash.slice(1) || "gallery");
})();
