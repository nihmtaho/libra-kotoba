/* ============================================================
   Kotoba OS — styleguide interactions
   No app state. Demonstrates the component contracts.
   ============================================================ */
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase();

  /* ---------------- clock ---------------- */
  function tick() {
    const clock = $("#sgClock");
    if (clock) clock.textContent = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" }).format(new Date());
  }
  tick();
  setInterval(tick, 20000);

  /* ---------------- toast ---------------- */
  let toastTimer = 0;
  function toast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("on"), 1600);
  }

  /* ---------------- nav ---------------- */
  const nav = $("#nav");
  const navBtns = $$("[data-target]", nav);
  const sections = navBtns.map(b => document.getElementById(b.dataset.target)).filter(Boolean);
  function setNav(id) {
    navBtns.forEach(b => {
      const on = b.dataset.target === id;
      b.classList.toggle("on", on);
      if (on) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
  }
  navBtns.forEach(b => b.addEventListener("click", () => {
    const sec = document.getElementById(b.dataset.target);
    if (!sec) return;
    sec.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "start" });
    setNav(b.dataset.target);
  }));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(entries => {
      const visible = entries
        .filter(e => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setNav(visible[0].target.id);
    }, { rootMargin: "-24% 0px -62% 0px", threshold: 0 });
    sections.forEach(s => io.observe(s));
  }

  /* ---------------- demo clicks ---------------- */
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-sg-demo]");
    if (!el) return;
    toast(`Demo · ${el.dataset.sgDemo}`);
  });

  /* ---------------- segmented ---------------- */
  $$("[data-sg-seg]").forEach(group => {
    const btns = $$("button", group);
    btns.forEach(b => b.addEventListener("click", () => {
      btns.forEach(x => {
        const on = x === b;
        x.classList.toggle("on", on);
        x.setAttribute("aria-pressed", String(on));
      });
    }));
  });

  /* ---------------- dialog ---------------- */
  const dlg = $("#dlg");
  $("#sgDialogBtn")?.addEventListener("click", () => dlg?.showModal());
  $("#dlgClose")?.addEventListener("click", () => dlg?.close("cancel"));
  dlg?.addEventListener("close", () => {
    if (dlg.returnValue === "ok") toast("Dialog · đã lưu (demo)");
  });

  /* ---------------- toast demo ---------------- */
  $("#sgToastBtn")?.addEventListener("click", () => toast("Toast · trạng thái nhẹ"));

  /* ---------------- confirm ---------------- */
  const confirmDlg = $("#confirm");
  $("#sgConfirmBtn")?.addEventListener("click", () => {
    confirmDlg?.showModal();
    $("#confirmNo")?.focus({ preventScroll: true });
  });
  $("#confirmNo")?.addEventListener("click", () => confirmDlg?.close("cancel"));
  $("#confirmYes")?.addEventListener("click", () => {
    confirmDlg?.close("yes");
    toast("Confirm · đã xoá (demo)");
  });

  /* ---------------- popover ---------------- */
  const pop = $("#sgPop");
  const popBtn = $("#sgPopBtn");
  function placePop() {
    if (!pop || !popBtn || !pop.matches(":popover-open")) return;
    const r = popBtn.getBoundingClientRect();
    const w = pop.offsetWidth, h = pop.offsetHeight;
    let top = r.top - h - 10;
    if (top < 12) top = Math.min(r.bottom + 10, innerHeight - h - 12);
    const left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), innerWidth - w - 12);
    pop.style.top = `${Math.max(12, top)}px`;
    pop.style.left = `${left}px`;
  }
  function openPop() {
    if (!pop || pop.matches(":popover-open")) return;
    pop.style.visibility = "hidden";
    pop.showPopover();
    placePop();
    pop.style.visibility = "";
    popBtn?.setAttribute("aria-expanded", "true");
    $("#sgPopClose")?.focus({ preventScroll: true });
  }
  function closePop() {
    if (pop?.matches(":popover-open")) pop.hidePopover();
  }
  document.addEventListener("pointerdown", e => {
    if (!pop?.matches(":popover-open")) return;
    if (pop.contains(e.target) || e.target.closest("#sgPopBtn")) return;
    closePop();
  });
  popBtn?.addEventListener("click", () => {
    if (pop?.matches(":popover-open")) closePop();
    else openPop();
  });
  pop?.addEventListener("toggle", () => {
    const open = !!pop.matches(":popover-open");
    popBtn?.setAttribute("aria-expanded", String(open));
    if (!open && pop.contains(document.activeElement)) popBtn?.focus({ preventScroll: true });
  });
  $("#sgPopClose")?.addEventListener("click", closePop);
  window.addEventListener("resize", placePop);
  document.addEventListener("scroll", () => { if (pop?.matches(":popover-open")) closePop(); }, true);

  /* ---------------- sheet ---------------- */
  const sheet = $("#sgSheet");
  const sheetBtn = $("#sgSheetBtn");
  function openSheet() {
    if (!sheet || sheet.open) return;
    sheet.classList.remove("is-closing");
    sheet.showModal();
    $("#sgSheetClose")?.focus({ preventScroll: true });
  }
  function closeSheet() {
    if (!sheet?.open || sheet.classList.contains("is-closing")) return;
    sheet.classList.add("is-closing");
    setTimeout(() => {
      sheet.classList.remove("is-closing");
      if (sheet.open) sheet.close();
    }, reduce.matches ? 20 : 220);
  }
  sheetBtn?.addEventListener("click", openSheet);
  $("#sgSheetClose")?.addEventListener("click", closeSheet);
  $("#sgSheetBtnClose")?.addEventListener("click", closeSheet);
  sheet?.addEventListener("cancel", e => { e.preventDefault(); closeSheet(); });
  sheet?.addEventListener("click", e => { if (e.target === sheet) closeSheet(); });
  sheet?.addEventListener("close", () => sheetBtn?.focus({ preventScroll: true }));

  /* ---------------- palette ---------------- */
  const palette = $("#palette");
  const palInput = $("#palInput");
  const palList = $("#palList");
  const palActions = [
    { label: "Nền tảng", meta: "01", hint: "màu · chữ · space", run: () => goSection("foundations") },
    { label: "Nút & nhập liệu", meta: "02", hint: "button · field", run: () => goSection("actions") },
    { label: "Thẻ & dữ liệu", meta: "03", hint: "card · note · today", run: () => goSection("cards") },
    { label: "Lớp & điều hướng", meta: "04", hint: "sidebar · dialog · sheet", run: () => goSection("layers") },
    { label: "Luật chơi", meta: "05", hint: "motion · a11y · voice", run: () => goSection("rules") },
    { label: "Mở mockup", meta: "app", hint: "kotoba_deck", run: () => { location.href = "../kotoba_deck/index.html"; } },
    { label: "DESIGN.md", meta: "doc", hint: "rules", run: () => { location.href = "DESIGN.md"; } },
    { label: "COMPONENTS.md", meta: "doc", hint: "contracts", run: () => { location.href = "COMPONENTS.md"; } }
  ];
  let filtered = [], active = 0;
  function goSection(id) {
    const sec = document.getElementById(id);
    sec?.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "start" });
    setNav(id);
  }
  function renderPalette(q = "") {
    if (!palList) return;
    const nq = norm(q);
    filtered = palActions.filter(a => norm(`${a.label} ${a.meta} ${a.hint}`).includes(nq));
    active = 0;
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
    active = Math.max(0, Math.min(filtered.length - 1, i));
    $$(".pal-item", palList).forEach((el, k) => el.classList.toggle("is-active", k === active));
    $$(".pal-item", palList)[active]?.scrollIntoView({ block: "nearest" });
  }
  function runPalette(i) {
    const a = filtered[i];
    if (!a) return;
    palette?.close();
    setTimeout(a.run, 40);
  }
  function openPalette() {
    if (!palette || palette.open) return;
    if (document.querySelector("dialog[open]")) return;
    if (pop?.matches(":popover-open")) closePop();
    palInput.value = "";
    renderPalette("");
    palette.showModal();
    requestAnimationFrame(() => palInput.focus());
  }
  ["#sgPaletteBtn", "#sgPaletteBtn2", "#sgPaletteBtn3"].forEach(sel => $(sel)?.addEventListener("click", openPalette));
  palInput?.addEventListener("input", e => renderPalette(e.target.value));
  palette?.addEventListener("keydown", e => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
    else if (e.key === "Enter" && document.activeElement === palInput) { e.preventDefault(); runPalette(active); }
  });
  palette?.addEventListener("click", e => {
    if (e.target === palette) { palette.close(); return; }
    const item = e.target.closest(".pal-item");
    if (item) runPalette(Number(item.dataset.i));
  });
  document.addEventListener("keydown", e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (palette?.open) palette.close();
      else openPalette();
    }
  });

  /* ---------------- koto ---------------- */
  const W = 18, H = 16, S = 12;
  const PAL = { o: "#241a13", c: "#f2e3c8", s: "#d9c29e", r: "#d97757", k: "#120d09", w: "#fffdf4" };
  const EYES = {
    idle: [[5,6],[6,6],[5,7],[6,7],[11,6],[12,6],[11,7],[12,7]],
    blink: [[5,7],[6,7],[11,7],[12,7]],
    happy: [[5,7],[6,6],[7,7],[10,7],[11,6],[12,7]],
    sad: [[5,7],[6,8],[11,8],[12,7]],
  };
  const BODY = (() => {
    const g = Array.from({ length: H }, () => Array(W).fill("."));
    const band = (y, a, b) => { for (let x = a; x <= b; x++) g[y][x] = (x === a || x === b) ? "o" : "c"; };
    band(1, 5, 12); band(2, 3, 14); band(3, 2, 15); band(4, 1, 16);
    for (let y = 5; y <= 11; y++) band(y, 0, 17);
    band(12, 1, 16); band(13, 2, 15); band(14, 1, 16);
    [[2,4],[7,9],[12,14]].forEach(([a,b]) => { for (let x = a; x <= b; x++) g[15][x] = (x === a || x === b) ? "o" : "c"; });
    [[3,13],[4,14],[13,14],[14,13]].forEach(([x,y]) => { g[y][x] = "s"; });
    g[0][10] = "r";
    for (let x = 4; x <= 13; x++) g[12][x] = "r";
    g[13][13] = "r"; g[14][13] = "r"; g[14][14] = "r";
    return g;
  })();
  const canvases = [$("#sgKoto"), $("#sgKotoMobile")].filter(Boolean);
  let mood = "idle", blinking = false, blinkTimer = 0, moodTimer = 0;

  function paintFace(ctx) {
    const eyes = blinking && mood === "idle" ? EYES.blink : (EYES[mood] || EYES.idle);
    ctx.fillStyle = PAL.k;
    for (const [x, y] of eyes) ctx.fillRect(x * S, y * S, S, S);
    if (mood === "idle" && !blinking) {
      ctx.fillStyle = PAL.w;
      [[5,6],[11,6]].forEach(([x,y]) => ctx.fillRect(x * S, y * S, S, S));
    }
    ctx.fillStyle = PAL.r;
    [[3,9],[14,9]].forEach(([x,y]) => ctx.fillRect(x * S, y * S, S, S));
    ctx.fillStyle = PAL.k;
    if (mood === "happy") {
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
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const color = PAL[BODY[y][x]];
          if (!color) continue;
          ctx.fillStyle = color;
          ctx.fillRect(x * S, y * S, S, S);
        }
      }
      paintFace(ctx);
    }
  }
  function setMoodButtons(m) {
    $$("[data-sg-mood]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.sgMood === m)));
  }
  function setMood(m, ms = 0) {
    clearTimeout(moodTimer);
    mood = m;
    setMoodButtons(m);
    for (const c of canvases) {
      c.dataset.mood = "";
      void c.offsetWidth;
      c.dataset.mood = m;
    }
    paint();
    if (ms) moodTimer = setTimeout(() => setMood("idle"), ms);
  }
  function scheduleBlink() {
    clearTimeout(blinkTimer);
    blinkTimer = setTimeout(() => {
      if (mood === "idle" && !reduce.matches && document.visibilityState === "visible") {
        blinking = true;
        paint();
        setTimeout(() => { blinking = false; paint(); }, 115);
      }
      scheduleBlink();
    }, 2800 + Math.random() * 3400);
  }
  $$("[data-sg-mood]").forEach(b => b.addEventListener("click", () => {
    const m = b.dataset.sgMood;
    setMood(m, m === "idle" ? 0 : 1600);
    if (m !== "idle") toast(`Koto · ${m} 1.6s`);
  }));
  paint();
  setMoodButtons("idle");
  scheduleBlink();
})();
