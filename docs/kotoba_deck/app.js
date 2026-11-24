const KEY = "kotoba-mock-v1";
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ico = (name, cls = "ic") => `<svg class="${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;
const STATE_LABEL = { new: "mới", learning: "đang học", review: "ôn tập", relearning: "học lại" };

let db = load();
let state = { view: "decks", deck: db.decks[0]?.id, q: "", session: null, flashDir: "front", clozeMode: "type" };

function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.decks) return d; } catch {}
  return structuredClone(window.SEED);
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} }
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), 1600); }

function askConfirm({ title, message = "", confirm = "Xoá" } = {}) {
  return new Promise(resolve => {
    const dlg = $("#confirm");
    if (!dlg) return resolve(window.confirm(message || title));
    $("#confirmTitle").textContent = title;
    $("#confirmMsg").textContent = message;
    const yes = $("#confirmYes"), no = $("#confirmNo");
    yes.textContent = confirm;
    let done = false;
    const finish = ok => {
      if (done) return;
      done = true;
      if (dlg.open) dlg.close(ok ? "yes" : "no");
      resolve(ok);
    };
    yes.onclick = () => finish(true);
    no.onclick = () => finish(false);
    dlg.onclose = () => finish(false);
    dlg.onclick = e => { if (e.target === dlg) finish(false); };
    dlg.showModal();
    no.focus();
  });
}

const deckOf = id => db.decks.find(d => d.id === id);
const notesOf = id => db.notes.filter(n => n.deck === id);
const nextId = arr => Math.max(0, ...arr.map(x => x.id)) + 1;

// 漢字[かんじ] → <ruby>
function furi(text) {
  return esc(text).replace(/([一-龯々]+)\[([^\]]+)\]/g, "<ruby>$1<rt>$2</rt></ruby>");
}
const norm = s => String(s || "").toLowerCase().replace(/[\s。、．.,!?！？「」'"’]/g, "");
const clozeAnswer = c => (c.match(/\{\{c1::(.+?)\}\}/) || [])[1] || "";
function clozeHTML(c, show) {
  return esc(c).replace(/\{\{c1::(.+?)\}\}/, (_, a) => `<span class="blank ${show ? "show" : ""}">${show ? a : "＿".repeat(Math.max(2, a.length))}</span>`);
}
function speak(text, lang) {
  if (!("speechSynthesis" in window)) return toast("Trình duyệt không hỗ trợ đọc");
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = lang === "ja" ? "ja-JP" : "en-US"; u.rate = .9;
  speechSynthesis.speak(u);
}
function stats(id) {
  const ns = notesOf(id), now = Date.now();
  return { total: ns.length, nw: ns.filter(n => n.state === "new").length, due: ns.filter(n => n.state !== "new" && n.due <= now).length };
}

/* ---------- routing ---------- */
const TITLES = { decks: ["Thư viện", "Bộ thẻ"], notes: ["Quản lý", "Ghi chú"], flash: ["Ôn tập", "Thẻ lật"], type: ["Luyện viết", "Gõ từ"], cloze: ["Điền chỗ trống", "Cloze"] };
function go(view) {
  state.view = view; state.session = null;
  document.querySelectorAll("#nav button").forEach(b => {
    const on = b.dataset.view === view;
    b.classList.toggle("on", on);
    if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  const change = () => { render(); window.scrollTo(0, 0); };
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.startViewTransition(change);
  } else change();
}
function render() {
  const [crumb, title] = TITLES[state.view];
  const d = deckOf(state.deck);
  $("#crumb").textContent = state.view === "decks" ? crumb : `${crumb} · ${d?.name || ""}`;
  $("#title").textContent = title;
  document.title = `${title} · Kotoba Deck Studio`;
  $("#deckSelect").innerHTML = db.decks.map(x => `<option value="${x.id}" ${x.id === state.deck ? "selected" : ""}>${esc(x.name)}</option>`).join("");
  const today = $("#today");
  if (today) today.hidden = state.view !== "decks" || db.notes.length === 0;
  ({ decks: viewDecks, notes: viewNotes, flash: viewFlash, type: viewType, cloze: viewCloze })[state.view]();
  window.Koto?.view(state.view);
}

/* ---------- decks ---------- */
function viewDecks() {
  $("#view").innerHTML = `<div class="decks">${db.decks.map((d, i) => {
    const s = stats(d.id);
    return `<article class="deck" data-id="${d.id}" style="animation-delay:${i * 45}ms">
      <div class="lang" aria-hidden="true">${esc(d.glyph)}</div>
      <h3><button type="button" class="deck-title" data-act="notes" aria-label="Mở ghi chú: ${esc(d.name)}">${esc(d.name)}</button></h3><p>${esc(d.desc || "")}</p>
      <div class="stats"><span class="stat s-new">${s.nw} mới</span><span class="stat s-due">${s.due} đến hạn</span><span class="stat s-tot">${s.total} ghi chú</span></div>
      <div class="acts">
        <button type="button" data-act="flash">Thẻ lật</button>
        <button type="button" data-act="type">Gõ từ</button>
        <button type="button" data-act="cloze">Cloze</button>
        <button type="button" data-act="del" aria-label="Xoá bộ ${esc(d.name)}" title="Xoá bộ thẻ">${ico("close")}</button>
      </div></article>`;
  }).join("")}<article class="deck add" id="addDeck" role="button" tabindex="0">
    <div><div class="big">${ico("plus")}</div>Tạo bộ thẻ mới</div></article></div>`;
  document.querySelectorAll(".deck[data-id]").forEach(el => el.onclick = async e => {
    const id = +el.dataset.id, act = e.target.closest("[data-act]")?.dataset.act;
    const deck = deckOf(id);
    state.deck = id;
    if (act === "del") {
      const ok = await askConfirm({
        title: "Xoá bộ thẻ?",
        message: `“${deck?.name || "Bộ thẻ này"}” và toàn bộ ghi chú bên trong sẽ bị xoá. Không hoàn tác được.`,
        confirm: "Xoá bộ thẻ"
      });
      if (ok) {
        db.decks = db.decks.filter(d => d.id !== id);
        db.notes = db.notes.filter(n => n.deck !== id);
        state.deck = db.decks[0]?.id;
        save(); render();
      }
      return;
    }
    go(act || "notes");
  });
  $("#addDeck").onclick = deckDialog;
  $("#addDeck").onkeydown = e => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); deckDialog(); }
  };
}
function deckDialog() {
  const f = $("#dlgForm");
  f.innerHTML = `<h2 id="dlgTitle">Bộ thẻ mới</h2>
    <label>Tên bộ thẻ<input name="name" required placeholder="Nhật · Du lịch"></label>
    <div class="grid2"><label>Ngôn ngữ<select name="lang"><option value="ja">Tiếng Nhật</option><option value="en">Tiếng Anh</option></select></label>
    <label>Ký hiệu<input name="glyph" maxlength="2" value="旅"></label></div>
    <label>Mô tả<input name="desc" placeholder="Hỏi đường, đặt phòng…"></label>
    <div class="row"><button class="btn alt" value="cancel" formnovalidate>Huỷ</button><button class="btn" value="ok">Tạo bộ thẻ</button></div>`;
  $("#dlg").showModal();
  $("#dlg").onclose = () => {
    if ($("#dlg").returnValue !== "ok") return;
    const fd = Object.fromEntries(new FormData(f));
    const d = { id: nextId(db.decks), ...fd };
    db.decks.push(d); state.deck = d.id; save(); toast("Đã tạo bộ thẻ"); render();
  };
}

/* ---------- notes ---------- */
function viewNotes() {
  const d = deckOf(state.deck); if (!d) return ($("#view").innerHTML = `<p class="empty">Chưa có bộ thẻ.</p>`);
  const q = norm(state.q);
  const ns = notesOf(d.id).filter(n => !q || [n.expr, n.reading, n.meaning, ...(n.tags || [])].some(v => norm(v).includes(q)));
  const badge = { new: "s-new", learning: "s-due", review: "s-tot" };
  const emptyNote = state.q ? "Không có ghi chú nào khớp." : "Bộ thẻ này chưa có ghi chú. Thêm một thẻ mới.";
  $("#view").innerHTML = `<div class="toolbar">
    <input id="search" placeholder="Tìm theo từ, cách đọc, nghĩa, tag…" value="${esc(state.q)}" aria-label="Tìm ghi chú">
    <button class="btn" id="addNote" type="button">${ico("plus")} Thêm ghi chú</button></div>
    <div class="table-wrap"><table><thead><tr><th>Biểu thức</th><th>Nghĩa</th><th>Ví dụ</th><th>Tag</th><th>Trạng thái</th><th><span class="sr-only">Thao tác</span></th></tr></thead><tbody>
    ${ns.map(n => `<tr data-id="${n.id}">
      <td><div class="expr">${d.lang === "ja" ? furi(n.furi || n.expr) : esc(n.expr)}</div><div class="reading">${esc(n.reading)}</div></td>
      <td>${esc(n.meaning)}</td>
      <td><div>${esc(n.ex)}</div><div class="reading">${esc(n.exVi)}</div></td>
      <td>${(n.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join("")}</td>
      <td><span class="stat ${badge[n.state] || "s-tot"}">${STATE_LABEL[n.state] || esc(n.state)}</span></td>
      <td>
        <button type="button" class="icon" data-act="say" aria-label="Nghe ${esc(n.expr)}" title="Nghe phát âm">${ico("sound")}</button>
        <button type="button" class="icon" data-act="edit" aria-label="Sửa ${esc(n.expr)}">Sửa</button>
        <button type="button" class="icon" data-act="del" aria-label="Xoá ${esc(n.expr)}">Xoá</button>
      </td></tr>`).join("")
      || `<tr><td colspan="6" class="empty">${emptyNote}</td></tr>`}
    </tbody></table></div>`;
  const s = $("#search");
  s.oninput = () => { state.q = s.value; viewNotes(); const n = $("#search"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
  $("#addNote").onclick = () => noteDialog();
  document.querySelectorAll("tbody tr[data-id]").forEach(tr => tr.onclick = async e => {
    const n = db.notes.find(x => x.id === +tr.dataset.id), act = e.target.closest("[data-act]")?.dataset.act;
    if (!n) return;
    if (act === "say") speak(n.expr, d.lang);
    if (act === "edit") noteDialog(n);
    if (act === "del") {
      const ok = await askConfirm({
        title: "Xoá ghi chú?",
        message: `“${n.expr}” sẽ bị xoá khỏi bộ thẻ. Không hoàn tác được.`,
        confirm: "Xoá ghi chú"
      });
      if (ok) { db.notes = db.notes.filter(x => x !== n); save(); viewNotes(); }
    }
  });
}
function noteDialog(n) {
  const d = deckOf(state.deck), ja = d.lang === "ja", v = n || {};
  const f = $("#dlgForm");
  f.innerHTML = `<h2 id="dlgTitle">${n ? "Sửa ghi chú" : "Ghi chú mới"}</h2>
    <div class="grid2"><label>${ja ? "Biểu thức (漢字)" : "Cụm từ"}<input name="expr" required value="${esc(v.expr)}"></label>
    <label>${ja ? "Cách đọc (かな)" : "IPA"}<input name="reading" value="${esc(v.reading)}"></label></div>
    ${ja ? `<label>Furigana<input name="furi" placeholder="準備[じゅんび]" value="${esc(v.furi)}"></label><p class="note-hint">Viết 漢字[よみ] để hiện furigana phía trên chữ.</p>` : ""}
    <label>Nghĩa (VI)<input name="meaning" required value="${esc(v.meaning)}"></label>
    <div class="grid2"><label>Ví dụ<input name="ex" value="${esc(v.ex)}"></label><label>Dịch ví dụ<input name="exVi" value="${esc(v.exVi)}"></label></div>
    <label>Câu cloze<input name="cloze" placeholder="旅行の{{c1::準備}}をします。" value="${esc(v.cloze)}"></label>
    <p class="note-hint">Bọc phần cần ẩn bằng {{c1::...}}. Bỏ trống thì app tự đục lỗ từ chính trong câu ví dụ.</p>
    <label>Tag (cách nhau bằng dấu phẩy)<input name="tags" value="${esc((v.tags || []).join(", "))}"></label>
    <div class="row"><button class="btn alt" value="cancel" formnovalidate>Huỷ</button><button class="btn" value="ok">Lưu ghi chú</button></div>`;
  $("#dlg").showModal();
  $("#dlg").onclose = () => {
    if ($("#dlg").returnValue !== "ok") return;
    const fd = Object.fromEntries(new FormData(f));
    fd.tags = fd.tags.split(",").map(s => s.trim()).filter(Boolean);
    if (!fd.cloze && fd.ex && fd.ex.includes(fd.expr)) fd.cloze = fd.ex.replace(fd.expr, `{{c1::${fd.expr}}}`);
    if (n) Object.assign(n, fd); else db.notes.push({ id: nextId(db.notes), deck: d.id, state: "new", due: 0, furi: "", ...fd });
    save(); toast(n ? "Đã lưu thay đổi" : "Đã thêm ghi chú"); viewNotes();
  };
}

/* ---------- study session helpers ---------- */
function session(filter) {
  if (state.session?.view === state.view && state.session.deck === state.deck) return state.session;
  let q = notesOf(state.deck).filter(filter || (() => true));
  q = q.sort(() => Math.random() - .5);
  return (state.session = { view: state.view, deck: state.deck, queue: q, i: 0, right: 0, phase: "ask" });
}
function head(s) {
  const pct = s.queue.length ? (s.i / s.queue.length) * 100 : 0;
  return `<div class="meta"><span>Thẻ ${Math.min(s.i + 1, s.queue.length)} / ${s.queue.length}</span><span>Đúng ${s.right}</span></div><div class="progress"><i style="width:${pct}%"></i></div>`;
}
function doneScreen(s, label) {
  $("#view").innerHTML = `<div class="stage done"><div class="big">お疲れ様</div>
    <p class="sub">Xong phiên ${label}. ${s.right} câu đúng.</p>
    <div class="row" style="justify-content:center;margin-top:22px"><button class="btn shu" id="again" type="button">Học lại</button><button class="btn alt" id="back" type="button">Về Bộ thẻ</button></div></div>`;
  $("#again").onclick = () => { state.session = null; render(); };
  $("#back").onclick = () => go("decks");
  window.Koto?.say("xong một lượt. nghỉ tay.");
}
function emptyScreen() { $("#view").innerHTML = `<p class="empty">Bộ thẻ này chưa có ghi chú phù hợp. Thêm ở tab Ghi chú.</p>`; }
