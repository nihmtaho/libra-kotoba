/* ============================================================
   KOTOBA — chrome layer
   Koto the kotodama, command palette, boot, telemetry.
   The study logic in app.js / typing.js / study.js stays untouched.
   ============================================================ */
(() => {
  "use strict";
  const $  = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase();
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  /* ---------------- koto the pixel spirit ---------------- */
  const W = 18, H = 16, S = 12;
  const PAL = {
    o: "#241a13", // outline
    c: "#f2e3c8", // cream
    s: "#d9c29e", // shade
    r: "#d97757", // clay
    k: "#120d09", // ink
    w: "#fffdf4", // highlight
  };
  const EYES = {
    idle: [[5,6],[6,6],[5,7],[6,7],[11,6],[12,6],[11,7],[12,7]],
    blink: [[5,7],[6,7],[11,7],[12,7]],
    happy: [[5,7],[6,6],[7,7],[10,7],[11,6],[12,7]],
    sad: [[5,7],[6,8],[11,8],[12,7]],
  };

  function bodyGrid() {
    const g = Array.from({ length: H }, () => Array(W).fill("."));
    const band = (y, a, b) => { for (let x = a; x <= b; x++) g[y][x] = (x === a || x === b) ? "o" : "c"; };
    band(1, 5, 12);
    band(2, 3, 14);
    band(3, 2, 15);
    band(4, 1, 16);
    for (let y = 5; y <= 11; y++) band(y, 0, 17);
    band(12, 1, 16);
    band(13, 2, 15);
    band(14, 1, 16);
    // skirt lobes
    [[2,4],[7,9],[12,14]].forEach(([a,b]) => {
      for (let x = a; x <= b; x++) g[15][x] = (x === a || x === b) ? "o" : "c";
    });
    // warm shade at the base
    [[3,13],[4,14],[13,14],[14,13]].forEach(([x,y]) => { g[y][x] = "s"; });
    // spirit spark above the head
    g[0][10] = "r";
    // clay scarf + a small tail
    for (let x = 4; x <= 13; x++) g[12][x] = "r";
    g[13][13] = "r"; g[14][13] = "r"; g[14][14] = "r";
    return g;
  }
  const BODY = bodyGrid();
  const canvases = [$("#kotoRail"), $("#kotoMobile")].filter(Boolean);

  let mood = "idle";
  let blinking = false;
  let talking = false;
  let mouthOpen = false;
  let blinkTimer = 0;
  let moodTimer = 0;
  let talkTimer = 0;
  let typeTimer = 0;
  let sayTimer = 0;

  function paintPixels(ctx, grid) {
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = PAL[grid[y][x]];
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(x * S, y * S, S, S);
      }
    }
  }
  function paintFace(ctx) {
    const eyes = blinking && mood === "idle" ? EYES.blink : (EYES[mood] || EYES.idle);
    for (const [x, y] of eyes) {
      ctx.fillStyle = PAL.k;
      ctx.fillRect(x * S, y * S, S, S);
    }
    if (mood === "idle" && !blinking) {
      ctx.fillStyle = PAL.w;
      [[5,6],[11,6]].forEach(([x,y]) => ctx.fillRect(x * S, y * S, S, S));
    }
    // blush
    ctx.fillStyle = PAL.r;
    [[3,9],[14,9]].forEach(([x,y]) => ctx.fillRect(x * S, y * S, S, S));

    ctx.fillStyle = PAL.k;
    if (mouthOpen) {
      [[8,10],[9,10],[8,11],[9,11]].forEach(([x,y]) => ctx.fillRect(x * S, y * S, S, S));
      ctx.fillStyle = PAL.r;
      ctx.fillRect(8 * S, 11 * S, 2 * S, S);
    } else if (mood === "happy") {
      ctx.fillRect(8 * S, 10 * S, 2 * S, S);
      ctx.fillStyle = PAL.r;
      ctx.fillRect(8 * S, 11 * S, 2 * S, S);
    } else if (mood === "sad") {
      ctx.fillRect(8 * S, 11 * S, 2 * S, S);
    } else {
      ctx.fillRect(8 * S, 10 * S, 2 * S, S);
    }
  }
  function paint() {
    for (const c of canvases) {
      const ctx = c.getContext("2d");
      if (!ctx) continue;
      ctx.clearRect(0, 0, c.width, c.height);
      paintPixels(ctx, BODY);
      paintFace(ctx);
    }
  }
  function markMood(m) {
    for (const c of canvases) {
      c.dataset.mood = "";
      void c.offsetWidth;
      c.dataset.mood = m;
    }
  }
  function setMood(m, ms) {
    clearTimeout(moodTimer);
    mood = m;
    markMood(m);
    paint();
    if (ms) moodTimer = setTimeout(() => { mood = "idle"; markMood("idle"); paint(); }, ms);
  }
  function scheduleBlink() {
    clearTimeout(blinkTimer);
    blinkTimer = setTimeout(() => {
      if (mood === "idle" && !talking && !reduce.matches && document.visibilityState === "visible") {
        blinking = true;
        paint();
        setTimeout(() => { blinking = false; paint(); }, 115);
      }
      scheduleBlink();
    }, 2600 + Math.random() * 3600);
  }

  /* ---------------- speech bubble ---------------- */
  const sayEl = $("#kotoSay");
  function typeSay(text) {
    if (!sayEl) return;
    clearTimeout(sayTimer);
    clearInterval(talkTimer);
    clearInterval(typeTimer);
    talking = false;
    mouthOpen = false;
    sayEl.textContent = "";
    if (reduce.matches) { sayEl.textContent = text; paint(); return; }
    let i = 0;
    talking = true;
    talkTimer = setInterval(() => { mouthOpen = !mouthOpen; paint(); }, 150);
    typeTimer = setInterval(() => {
      sayEl.textContent = text.slice(0, ++i);
      if (i >= text.length) {
        clearInterval(typeTimer);
        clearInterval(talkTimer);
        talking = false;
        mouthOpen = false;
        paint();
      }
    }, 22);
  }
  function say(text, hold = 0) {
    clearTimeout(sayTimer);
    typeSay(text);
    if (hold) sayTimer = setTimeout(() => typeSay(viewLine()), hold);
  }

  const CORRECT = ["đúng. giữ nhịp.", "sạch.", "tốt. thêm một thẻ.", "nhớ rồi."];
  const WRONG = ["sai thì nhớ lâu hơn.", "xem đáp án đã.", "chậm một nhịp.", "lần sau nhớ."];
  function react(kind) {
    if (kind === "correct") { setMood("happy", 1500); say(pick(CORRECT), 5200); }
    else if (kind === "wrong") { setMood("sad", 1200); say(pick(WRONG), 5200); }
  }

  /* ---------------- data telemetry ---------------- */
  const isDue = n => n.state !== "new" && n.due <= Date.now();
  const allDue = () => typeof db === "undefined" ? 0 : db.notes.filter(isDue).length;
  const allNew = () => typeof db === "undefined" ? 0 : db.notes.filter(n => n.state === "new").length;

  function sync() {
    if (typeof db === "undefined" || typeof state === "undefined") return;
    const notes = db.notes.length;
    const decks = db.decks.length;
    const due = allDue();
    const fresh = allNew();
    const active = db.decks.find(d => d.id === state.deck) || db.decks[0];
    const activeNotes = active ? db.notes.filter(n => n.deck === active.id) : [];
    const activeDue = activeNotes.filter(isDue).length;

    const set = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
    set("railDue", due);
    set("railDecks", `${decks} bộ thẻ`);
    set("railNotes", `${notes} ghi chú`);
    set("sbStats", `${decks} bộ · ${notes} ghi chú`);
    set("ringDue", due);
    set("ringOf", `/${notes}`);

    const lead = document.getElementById("todayLead");
    if (lead) lead.textContent = due > 0 ? `${due} thẻ đang chờ` : "hôm nay đã sạch";
    const sub = document.getElementById("todaySub");
    if (sub) sub.textContent = `${fresh} thẻ mới · ${decks} bộ thẻ · ${notes} ghi chú`;
    const ring = document.getElementById("todayRing");
    if (ring) ring.style.setProperty("--p", notes ? Math.round((due / notes) * 100) : 0);

    const today = document.getElementById("today");
    if (today) today.hidden = state.view !== "decks" || notes === 0;

    const start = document.getElementById("startToday");
    if (start) {
      start.disabled = notes === 0;
      const label = start.querySelector("span");
      if (label) label.textContent = due > 0 ? "Bắt đầu ôn" : "Học thẻ mới";
    }

    let meta = "";
    if (state.view === "decks") meta = `${decks} bộ thẻ · ${notes} ghi chú · ${due} đến hạn`;
    else if (state.view === "notes") meta = active ? `${active.name} · ${activeNotes.length} ghi chú` : "chưa có bộ thẻ";
    else meta = active ? `${active.name} · ${activeDue} đến hạn · ${activeNotes.length} ghi chú` : "";
    set("topMeta", meta);
    syncStudio();
  }

  /* ---------------- studio popover / sheet ---------------- */
  function fillStudio() {
    const tpl = $("#studioTpl");
    if (!tpl) return;
    $$("[data-studio-body]").forEach(el => el.replaceChildren(tpl.content.cloneNode(true)));
    syncStudio();
  }
  function syncStudio() {
    if (typeof db === "undefined") return;
    const vals = { decks: db.decks.length, notes: db.notes.length, due: allDue() };
    $$("[data-studio-count]").forEach(el => {
      const v = vals[el.dataset.studioCount];
      if (v !== undefined) el.textContent = v;
    });
  }
  const studioPop = $("#studioPop");
  const studioSheet = $("#studioSheet");
  const studioMobile = matchMedia("(max-width: 900px)");
  let lastStudioTrigger = null;

  function studioIsMobile() { return studioMobile.matches; }
  function studioPopOpen() { return !!studioPop?.matches(":popover-open"); }
  function positionStudioPop(trigger) {
    if (!studioPop || !studioPopOpen() || !trigger) return;
    const r = trigger.getBoundingClientRect();
    const w = studioPop.offsetWidth, h = studioPop.offsetHeight;
    let top = r.top - h - 10;
    if (top < 10) top = Math.min(r.bottom + 10, innerHeight - h - 10);
    const left = Math.min(Math.max(12, r.left), innerWidth - w - 12);
    studioPop.style.top = `${Math.max(10, top)}px`;
    studioPop.style.left = `${left}px`;
  }
  function openStudioPop(trigger) {
    if (!studioPop || studioPopOpen()) return;
    lastStudioTrigger = trigger;
    studioPop.style.visibility = "hidden";
    studioPop.showPopover();
    positionStudioPop(trigger);
    studioPop.style.visibility = "";
    $("#offline")?.setAttribute("aria-expanded", "true");
    studioPop.querySelector("[data-studio-close='pop']")?.focus({ preventScroll: true });
  }
  function closeStudioPop() {
    if (studioPopOpen()) studioPop.hidePopover();
  }
  function openStudioSheet() {
    if (!studioSheet || studioSheet.open) return;
    studioSheet.classList.remove("is-closing");
    studioSheet.showModal();
    $("#mobileStudio")?.setAttribute("aria-expanded", "true");
    studioSheet.querySelector("[data-studio-close='sheet']")?.focus({ preventScroll: true });
  }
  function closeStudioSheet() {
    if (!studioSheet?.open || studioSheet.classList.contains("is-closing")) return;
    studioSheet.classList.add("is-closing");
    setTimeout(() => {
      if (!studioSheet) return;
      studioSheet.classList.remove("is-closing");
      if (studioSheet.open) studioSheet.close();
    }, reduce.matches ? 20 : 220);
  }
  function toggleStudio(trigger) {
    if (studioIsMobile()) {
      if (studioSheet?.open) closeStudioSheet();
      else openStudioSheet();
    } else if (studioPopOpen()) closeStudioPop();
    else openStudioPop(trigger);
  }

  studioPop?.addEventListener("toggle", () => {
    const open = studioPopOpen();
    $("#offline")?.setAttribute("aria-expanded", String(open));
    if (!open && studioPop.contains(document.activeElement)) {
      $("#offline")?.focus({ preventScroll: true });
    }
  });
  studioSheet?.addEventListener("cancel", e => { e.preventDefault(); closeStudioSheet(); });
  studioSheet?.addEventListener("click", e => { if (e.target === studioSheet) closeStudioSheet(); });
  studioSheet?.addEventListener("close", () => {
    $("#mobileStudio")?.setAttribute("aria-expanded", "false");
    $("#mobileStudio")?.focus({ preventScroll: true });
  });
  document.addEventListener("pointerdown", e => {
    if (!studioPopOpen()) return;
    if (studioPop.contains(e.target)) return;
    if (e.target.closest("#offline")) return;
    closeStudioPop();
  });
  $("#offline")?.addEventListener("click", () => toggleStudio($("#offline")));
  $("#mobileStudio")?.addEventListener("click", () => toggleStudio($("#mobileStudio")));

  document.addEventListener("click", e => {
    const close = e.target.closest("[data-studio-close]");
    if (close) {
      if (close.dataset.studioClose === "pop") closeStudioPop();
      else closeStudioSheet();
      return;
    }
    const reset = e.target.closest("[data-studio-reset]");
    if (!reset) return;
    const wasSheet = !!studioSheet?.open;
    if (wasSheet) closeStudioSheet();
    else closeStudioPop();
    setTimeout(() => $("#reset")?.click(), wasSheet ? 260 : 80);
  });
  window.addEventListener("resize", () => {
    if (studioIsMobile() && studioPopOpen()) closeStudioPop();
    else if (studioPopOpen()) positionStudioPop(lastStudioTrigger);
  });
  document.addEventListener("scroll", () => {
    if (studioPopOpen()) closeStudioPop();
  }, true);

  /* ---------------- view narration ---------------- */
  let lastView = null;
  function viewLine(v) {
    if (v === "decks") {
      const due = allDue();
      return due > 0 ? `${due} thẻ đến hạn. bắt đầu nhẹ nhàng?` : "hôm nay sạch. thêm một bộ mới?";
    }
    if (v === "notes") return "gõ / để tìm trong bộ thẻ này.";
    if (v === "flash") return "space để lật. 1–4 để chấm.";
    if (v === "type") return "gõ romaji. mình chấm từng ô.";
    if (v === "cloze") return "điền phần bị che. nghe lại nếu cần.";
    return "chọn một bộ thẻ. mình đợi.";
  }
  function announce(v, force = false) {
    if (!force && v === lastView) return;
    lastView = v;
    say(viewLine(v));
  }

  /* ---------------- palette ---------------- */
  const palette = $("#palette");
  const palInput = $("#palInput");
  const palList = $("#palList");
  let actions = [];
  let filtered = [];
  let activeIdx = 0;

  function openNote() {
    if (!db.decks.length) { if (typeof toast === "function") toast("Tạo bộ thẻ trước đã."); deckDialog(); return; }
    if (state.view === "notes") { noteDialog(); return; }
    go("notes");
    setTimeout(() => { if (state.view === "notes") noteDialog(); }, reduce.matches ? 60 : 320);
  }

  function buildActions() {
    const list = [
      { label: "Bộ thẻ", meta: "01", hint: "thư viện", run: () => go("decks") },
      { label: "Ghi chú", meta: "02", hint: "quản lý", run: () => go("notes") },
      { label: "Thẻ lật", meta: "03", hint: "ôn tập", run: () => go("flash") },
      { label: "Gõ từ", meta: "04", hint: "luyện viết", run: () => go("type") },
      { label: "Cloze", meta: "05", hint: "điền chỗ trống", run: () => go("cloze") },
      { label: "Thêm ghi chú", meta: "note", hint: "mới", run: openNote },
      { label: "Tạo bộ thẻ mới", meta: "deck", hint: "mới", run: () => deckDialog() },
    ];
    for (const d of db.decks) {
      list.push({
        label: `Học bộ ${d.name}`,
        meta: d.glyph || "deck",
        hint: `${notesOf(d.id).length} ghi chú`,
        run: () => { state.deck = d.id; state.session = null; go("flash"); if (typeof toast === "function") toast(`Đang học ${d.name}`); }
      });
    }
    list.push({ label: "Khôi phục dữ liệu mẫu", meta: "data", hint: "reset", run: () => $("#reset")?.click() });
    return list;
  }

  function renderPalette(q = "") {
    const nq = norm(q);
    filtered = actions.filter(a => norm(`${a.label} ${a.meta} ${a.hint}`).includes(nq));
    activeIdx = 0;
    palList.innerHTML = "";
    if (!filtered.length) {
      const p = document.createElement("p");
      p.className = "pal-empty";
      p.textContent = "không có lệnh nào khớp.";
      palList.append(p);
      return;
    }
    filtered.forEach((a, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pal-item" + (i === 0 ? " is-active" : "");
      b.dataset.i = i;
      const pm = document.createElement("span"); pm.className = "pm"; pm.textContent = a.meta;
      const pl = document.createElement("span"); pl.className = "pl"; pl.textContent = a.label;
      const pk = document.createElement("span"); pk.className = "pk"; pk.textContent = a.hint;
      b.append(pm, pl, pk);
      b.addEventListener("pointerenter", () => setActive(i));
      palList.append(b);
    });
  }
  function setActive(i) {
    if (!filtered.length) return;
    activeIdx = Math.max(0, Math.min(filtered.length - 1, i));
    $$(".pal-item", palList).forEach((el, k) => el.classList.toggle("is-active", k === activeIdx));
    $$(".pal-item", palList)[activeIdx]?.scrollIntoView({ block: "nearest" });
  }
  function runAction(i) {
    const a = filtered[i];
    if (!a) return;
    palette.close();
    setTimeout(a.run, 30);
  }
  function openPalette() {
    if (!palette || palette.open) return;
    if (studioPopOpen()) closeStudioPop();
    if (document.querySelector("dialog[open]")) return;
    actions = buildActions();
    palInput.value = "";
    renderPalette("");
    palette.showModal();
    requestAnimationFrame(() => palInput.focus());
  }
  $("#dlgClose")?.addEventListener("click", () => {
    const dlg = $("#dlg");
    if (dlg?.open) dlg.close("cancel");
  });
  $("#openPalette")?.addEventListener("click", openPalette);
  $("#statusPalette")?.addEventListener("click", openPalette);
  palInput?.addEventListener("input", e => renderPalette(e.target.value));
  palette?.addEventListener("keydown", e => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(activeIdx + 1); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive(activeIdx - 1); }
    if (e.key === "Enter" && document.activeElement === palInput) { e.preventDefault(); runAction(activeIdx); }
  });
  palette?.addEventListener("click", e => {
    if (e.target === palette) { palette.close(); return; }
    const item = e.target.closest(".pal-item");
    if (item) runAction(Number(item.dataset.i));
  });

  document.addEventListener("keydown", e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (palette?.open) palette.close();
      else openPalette();
      return;
    }
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "");
    if (!typing && e.key === "/" && typeof state !== "undefined" && state.view === "notes") {
      const search = $("#search");
      if (search) { e.preventDefault(); search.focus(); }
    }
  });

  /* ---------------- daily panel ---------------- */
  function startToday() {
    if (!db.notes.length) { if (typeof toast === "function") toast("Chưa có ghi chú. Thêm một thẻ trước đã."); return; }
    const ranked = db.decks
      .map(d => ({ id: d.id, due: db.notes.filter(n => n.deck === d.id && isDue(n)).length }))
      .sort((a, b) => b.due - a.due);
    state.deck = ranked[0]?.id ?? db.decks[0].id;
    state.session = null;
    go("flash");
  }
  $("#startToday")?.addEventListener("click", startToday);
  $("#todayNotes")?.addEventListener("click", () => go("notes"));

  /* ---------------- clock + date ---------------- */
  function tickClock() {
    const clock = $("#clock");
    if (clock) clock.textContent = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" }).format(new Date());
    const date = $("#todayDate");
    if (date) date.textContent = new Intl.DateTimeFormat("vi-VN", { weekday: "long", day: "numeric", month: "long" }).format(new Date()).toLowerCase();
  }
  tickClock();
  setInterval(tickClock, 20000);

  /* ---------------- speech feedback ---------------- */
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-say], .speak, #sayBtn");
    if (!b) return;
    b.classList.add("is-speaking");
    setTimeout(() => b.classList.remove("is-speaking"), 1400);
  });

  /* ---------------- boot ---------------- */
  const boot = $("#boot");
  let bootTimer = 0;
  let bootEnded = false;
  function removeBoot() {
    if (!boot || bootEnded) return;
    bootEnded = true;
    clearTimeout(bootTimer);
    document.removeEventListener("keydown", bootKey);
    document.documentElement.classList.remove("is-booting");
    boot.classList.add("is-out");
    setTimeout(() => boot.remove(), 380);
    setTimeout(() => { if (typeof state !== "undefined") announce(state.view, true); }, 420);
  }
  function bootKey(e) {
    if (e.key === "Escape" || e.key === "Enter") { e.preventDefault(); removeBoot(); }
  }
  function runBoot() {
    if (!boot) return;
    let skip = false;
    try { skip = sessionStorage.getItem("kotoba-boot") === "1"; } catch {}
    if (new URLSearchParams(location.search).has("noboot") || reduce.matches || skip) {
      boot.remove();
      announce(typeof state !== "undefined" ? state.view : "decks", true);
      return;
    }
    document.documentElement.classList.add("is-booting");
    try { sessionStorage.setItem("kotoba-boot", "1"); } catch {}
    const lines = [
      "KOTOBA // deck studio",
      "> nạp dữ liệu cục bộ .......... ok",
      "> sqlite wasm · opfs .......... mock",
      `> ${db.decks.length} bộ thẻ · ${db.notes.length} ghi chú`,
      "> chào. mình là koto.",
    ];
    let i = 0;
    const step = () => {
      const log = $("#bootLog");
      if (!log) return;
      log.textContent = lines.slice(0, ++i).join("\n");
      if (i < lines.length) bootTimer = setTimeout(step, 170);
      else bootTimer = setTimeout(removeBoot, 620);
    };
    bootTimer = setTimeout(step, 90);
    boot.addEventListener("click", removeBoot);
    document.addEventListener("keydown", bootKey);
  }

  /* ---------------- wire up ---------------- */
  function init() {
    paint();
    scheduleBlink();
    fillStudio();
    sync();
    tickClock();
    runBoot();

    const view = $("#view");
    if (view) {
      let syncTimer = 0;
      new MutationObserver(() => {
        clearTimeout(syncTimer);
        syncTimer = setTimeout(sync, 80);
      }).observe(view, { childList: true, subtree: true });
    }
    window.Koto = {
      view: v => announce(v),
      say,
      react,
      sync,
      startToday,
    };
    if (lastView === null && typeof state !== "undefined") lastView = state.view;
    if (reduce.matches) {
      reduce.addEventListener?.("change", e => { if (e.matches) { clearTimeout(bootTimer); } });
    }
  }
  init();
})();
