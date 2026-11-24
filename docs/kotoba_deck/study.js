/* ---------- flashcard ---------- */
const GRADES = [["Lại", "1 phút", "learning", 6e4], ["Khó", "10 phút", "learning", 6e5], ["Được", "1 ngày", "review", 864e5], ["Dễ", "4 ngày", "review", 3456e5]];

function viewFlash() {
  const s = session(); if (!s.queue.length) return emptyScreen();
  if (s.i >= s.queue.length) return doneScreen(s, "thẻ lật");
  const d = deckOf(state.deck), n = s.queue[s.i], ja = d.lang === "ja";
  const target = `<div class="big">${ja ? furi(n.furi || n.expr) : esc(n.expr)}</div><div class="sub">${esc(n.reading)}</div>`;
  const vi = `<div class="mid">${esc(n.meaning)}</div>`;
  const front = state.flashDir === "front" ? target : vi + `<div class="sub">Nói câu này bằng ${ja ? "tiếng Nhật" : "tiếng Anh"}</div>`;
  const back = (state.flashDir === "front" ? vi : target) +
    `<div class="ex"><b>${esc(n.ex)}</b>${esc(n.exVi)}</div><button type="button" class="speak" data-say>${ico("sound")} Nghe phát âm</button>`;
  $("#view").innerHTML = `<div class="stage">
    <div class="modes"><button type="button" data-dir="front" aria-pressed="${state.flashDir === "front"}" class="${state.flashDir === "front" ? "on" : ""}">${ja ? "日本語" : "English"} → Việt</button><button type="button" data-dir="vi" aria-pressed="${state.flashDir === "vi"}" class="${state.flashDir === "vi" ? "on" : ""}">Việt → ${ja ? "日本語" : "English"}</button></div>
    ${head(s)}
    <div class="fc ${s.phase === "show" ? "flip" : ""}" id="fc" role="button" tabindex="0" aria-label="Lật thẻ"><div class="fc-in">
      <div class="face">${front}<div class="hint">Chạm hoặc Space để lật</div></div>
      <div class="face back">${back}</div></div></div>
    <div class="grades" style="visibility:${s.phase === "show" ? "visible" : "hidden"}">
      ${GRADES.map((g, i) => `<button type="button" class="g${i + 1}" data-g="${i}">${g[0]}<small>${i + 1} · ${g[1]}</small></button>`).join("")}</div></div>`;
  const fc = $("#fc");
  fc.onclick = e => { if (e.target.closest("[data-say]")) return speak(n.expr, d.lang); flip(); };
  fc.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); flip(); } };
  document.querySelectorAll("[data-dir]").forEach(b => b.onclick = () => { state.flashDir = b.dataset.dir; s.phase = "ask"; viewFlash(); });
  document.querySelectorAll("[data-g]").forEach(b => b.onclick = () => grade(+b.dataset.g));
}
function flip() {
  const s = state.session; s.phase = s.phase === "show" ? "ask" : "show";
  $("#fc").classList.toggle("flip", s.phase === "show");
  $(".grades").style.visibility = s.phase === "show" ? "visible" : "hidden";
}
function grade(g) {
  const s = state.session, n = s.queue[s.i], [, , st, ms] = GRADES[g];
  n.state = st; n.due = Date.now() + ms; if (g > 0) s.right++;
  save(); s.i++; s.phase = "ask"; viewFlash();
  if (s.i < s.queue.length) window.Koto?.react(g > 0 ? "correct" : "wrong");
}

/* ---------- typing ---------- */
function viewTypeFree() {
  const s = session(); if (!s.queue.length) return emptyScreen();
  if (s.i >= s.queue.length) return doneScreen(s, "gõ từ");
  const d = deckOf(state.deck), n = s.queue[s.i], ja = d.lang === "ja";
  $("#view").innerHTML = `<div class="stage">${head(s)}<div class="prompt">
    <div class="mid">${esc(n.meaning)}</div>
    <div class="sub">${esc(n.exVi)}</div>
    <input class="answer" id="ans" autocomplete="off" aria-label="Gõ đáp án" placeholder="${ja ? "Gõ kana hoặc kanji…" : "Type the phrase…"}" lang="${d.lang}">
    <div class="diff" id="diff"></div><div class="feedback" id="fb" role="status" aria-live="polite"></div>
    <div class="row" style="justify-content:center;margin-top:12px">
      <button type="button" class="btn alt" id="hintBtn">Gợi ý</button><button type="button" class="btn alt" id="sayBtn" aria-label="Nghe phát âm">${ico("sound")}</button><button type="button" class="btn" id="checkBtn">Kiểm tra ↵</button></div>
  </div></div>`;
  const ans = $("#ans"); ans.focus();
  let hint = 0;
  $("#hintBtn").onclick = () => { const t = ja ? n.reading : n.expr; hint = Math.min(t.length, hint + 1); ans.placeholder = t.slice(0, hint) + "…"; ans.focus(); };
  $("#sayBtn").onclick = () => speak(n.expr, d.lang);
  const check = () => {
    if (s.phase === "show") { s.i++; s.phase = "ask"; return viewType(); }
    const v = norm(ans.value), ok = [n.expr, n.reading].some(t => norm(t) === v) && v;
    const target = ja && /[ぁ-ん]/.test(ans.value) && !/[一-龯]/.test(ans.value) ? n.reading : n.expr;
    ans.classList.add(ok ? "ok" : "bad");
    $("#diff").innerHTML = [...target].map((c, i) => `<span class="${(ans.value.trim()[i] || "") === c ? "y" : "n"}">${esc(c)}</span>`).join("");
    $("#fb").innerHTML = ok ? `<span style="color:var(--matcha)">Chính xác. ${ja ? esc(n.expr) + " · " + esc(n.reading) : ""}</span>` : `<span style="color:var(--shu)">Đáp án: ${esc(n.expr)}${ja ? " (" + esc(n.reading) + ")" : ""}</span>`;
    if (ok) s.right++;
    s.phase = "show"; $("#checkBtn").textContent = "Tiếp theo ↵"; ans.readOnly = true;
    window.Koto?.react(ok ? "correct" : "wrong");
  };
  $("#checkBtn").onclick = check;
  ans.onkeydown = e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); check(); } };
}

/* ---------- cloze ---------- */
function viewCloze() {
  const s = session(n => /\{\{c1::/.test(n.cloze || "")); if (!s.queue.length) return emptyScreen();
  if (s.i >= s.queue.length) return doneScreen(s, "cloze");
  const d = deckOf(state.deck), n = s.queue[s.i], ans = clozeAnswer(n.cloze), shown = s.phase === "show";
  let choices = "";
  if (state.clozeMode === "choice") {
    if (!s.opts || s.optsFor !== n.id) {
      const pool = [...new Set(notesOf(d.id).map(x => clozeAnswer(x.cloze || "")).filter(a => a && a !== ans))].sort(() => Math.random() - .5).slice(0, 3);
      s.opts = [ans, ...pool].sort(() => Math.random() - .5); s.optsFor = n.id;
    }
    choices = `<div class="choices">${s.opts.map(o => `<button type="button" data-o="${esc(o)}" class="${shown ? (o === ans ? "ok" : o === s.picked ? "bad" : "") : ""}">${esc(o)}</button>`).join("")}</div>`;
  }
  $("#view").innerHTML = `<div class="stage">
    <div class="modes"><button type="button" data-m="type" aria-pressed="${state.clozeMode === "type"}" class="${state.clozeMode === "type" ? "on" : ""}">Tự gõ</button><button type="button" data-m="choice" aria-pressed="${state.clozeMode === "choice"}" class="${state.clozeMode === "choice" ? "on" : ""}">Trắc nghiệm</button></div>
    ${head(s)}<div class="prompt">
    <div class="cloze-line">${clozeHTML(n.cloze, shown)}</div>
    <div class="sub">${esc(n.exVi)}</div>
    ${state.clozeMode === "type" ? `<input class="answer" id="ans" autocomplete="off" aria-label="Điền chỗ trống" placeholder="Điền vào chỗ trống" lang="${d.lang}" ${shown ? "readonly" : ""}>` : choices}
    <div class="feedback" id="fb" role="status" aria-live="polite">${shown ? (s.lastOk ? `<span style="color:var(--matcha)">Chính xác.</span>` : `<span style="color:var(--shu)">Đáp án: ${esc(ans)}</span>`) : ""}</div>
    <div class="row" style="justify-content:center;margin-top:12px"><button type="button" class="btn alt" id="sayBtn">${ico("sound")} Nghe cả câu</button>
      ${state.clozeMode === "type" || shown ? `<button type="button" class="btn" id="checkBtn">${shown ? "Tiếp theo ↵" : "Kiểm tra ↵"}</button>` : ""}</div>
  </div></div>`;
  document.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { state.clozeMode = b.dataset.m; s.phase = "ask"; viewCloze(); });
  $("#sayBtn").onclick = () => speak(n.cloze.replace(/\{\{c1::(.+?)\}\}/, "$1"), d.lang);
  const submit = v => {
    if (s.phase === "show") { s.i++; s.phase = "ask"; s.opts = null; return viewCloze(); }
    s.lastOk = norm(v) === norm(ans) || (n.reading && norm(v) === norm(n.reading) && n.expr === ans);
    if (s.lastOk) s.right++;
    s.phase = "show"; viewCloze();
    const a = $("#ans"); if (a) { a.value = v; a.classList.add(s.lastOk ? "ok" : "bad"); }
    window.Koto?.react(s.lastOk ? "correct" : "wrong");
    $("#checkBtn")?.focus();
  };
  const a = $("#ans");
  if (a && !shown) { a.focus(); a.onkeydown = e => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); submit(a.value); } }; }
  $("#checkBtn") && ($("#checkBtn").onclick = () => submit(a ? a.value : ""));
  document.querySelectorAll("[data-o]").forEach(b => b.onclick = () => { if (!shown) { s.picked = b.dataset.o; submit(b.dataset.o); } });
}

/* ---------- init ---------- */
document.querySelectorAll("#nav button").forEach(b => b.onclick = () => go(b.dataset.view));
$("#deckSelect").onchange = e => { state.deck = +e.target.value; state.session = null; render(); };
$("#reset").onclick = async () => {
  const ok = await askConfirm({
    title: "Khôi phục dữ liệu mẫu?",
    message: "Mọi thay đổi trên máy sẽ được thay bằng bộ dữ liệu mẫu ban đầu. Không hoàn tác được.",
    confirm: "Khôi phục"
  });
  if (ok) {
    db = structuredClone(window.SEED);
    state.deck = db.decks[0].id;
    save(); go("decks"); toast("Đã khôi phục");
  }
};
document.addEventListener("keydown", e => {
  if (state.view !== "flash" || $("#dlg").open || /INPUT|TEXTAREA|SELECT|BUTTON|A/.test(document.activeElement.tagName)) return;
  if (e.code === "Space") { e.preventDefault(); if (state.session?.i < state.session?.queue.length) flip(); }
  if (state.session?.phase === "show" && /^[1-4]$/.test(e.key)) grade(+e.key - 1);
});
render();
