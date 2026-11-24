/* ---------- romaji → hiragana ---------- */
const ROMA = (() => {
  const t = { a: "あ", i: "い", u: "う", e: "え", o: "お", "-": "ー" }, V = "aiueo";
  const rows = { k: "かきくけこ", g: "がぎぐげご", s: "さしすせそ", z: "ざじずぜぞ", t: "たちつてと", d: "だぢづでど", n: "なにぬねの", h: "はひふへほ", b: "ばびぶべぼ", p: "ぱぴぷぺぽ", m: "まみむめも", r: "らりるれろ" };
  for (const [c, ks] of Object.entries(rows)) [...ks].forEach((k, i) => t[c + V[i]] = k);
  Object.assign(t, { ya: "や", yu: "ゆ", yo: "よ", wa: "わ", wo: "を", shi: "し", chi: "ち", tsu: "つ", fu: "ふ", ji: "じ", vu: "ゔ",
    fa: "ふぁ", fi: "ふぃ", fe: "ふぇ", fo: "ふぉ", she: "しぇ", che: "ちぇ", je: "じぇ", ti: "ち", tu: "つ", di: "ぢ", du: "づ" });
  const yo = { ya: "ゃ", yu: "ゅ", yo: "ょ" };
  for (const [c, ks] of Object.entries(rows)) for (const [y, s] of Object.entries(yo)) t[c + y] = ks[1] + s;
  for (const [y, s] of Object.entries(yo)) { const v = y[1]; t["sh" + v] = "し" + s; t["ch" + v] = "ち" + s; t["j" + v] = "じ" + s; t["jy" + v] = "じ" + s; t["cy" + v] = "ち" + s; }
  ["a", "i", "u", "e", "o"].forEach((v, i) => { t["x" + v] = t["l" + v] = "ぁぃぅぇぉ"[i]; });
  Object.assign(t, { xtu: "っ", ltu: "っ", xya: "ゃ", xyu: "ゅ", xyo: "ょ", lya: "ゃ", lyu: "ゅ", lyo: "ょ" });
  return t;
})();
const ROMA_PREFIX = new Set(Object.keys(ROMA).flatMap(k => [...k].map((_, i) => k.slice(0, i + 1))));
const toHira = s => String(s || "").replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

// Trả về { kana, pending }. final=true thì "n" cuối thành ん.
function toKana(input, final) {
  const s = toHira(input).toLowerCase(); let out = "", i = 0;
  while (i < s.length) {
    const c = s[i], nx = s[i + 1];
    if (c === "n") {
      if (nx === "'") { out += "ん"; i += 2; continue; }
      if (nx === "n") { out += "ん"; i += /[aiueoy]/.test(s[i + 2] || "") ? 1 : 2; continue; }
      if (nx && !/[aiueoy]/.test(nx)) { out += "ん"; i++; continue; }
      if (!nx) { if (final) out += "ん"; else return { kana: out, pending: "n" }; i++; continue; }
    }
    if (/[bcdfghjklmpqrstvwxyz]/.test(c) && nx === c) { out += "っ"; i++; continue; }
    let hit = false;
    for (const L of [3, 2, 1]) { const k = s.slice(i, i + L); if (k.length === L && ROMA[k]) { out += ROMA[k]; i += L; hit = true; break; } }
    if (hit) continue;
    const rest = s.slice(i);
    if (!final && ROMA_PREFIX.has(rest)) return { kana: out, pending: rest };
    out += c; i++;
  }
  return { kana: out, pending: "" };
}

/* ---------- typing view: cells / free ---------- */
state.typeMode = "cells";
function typeModesBar() {
  const st = $("#view .stage"); if (!st) return;
  st.insertAdjacentHTML("afterbegin", `<div class="modes"><button type="button" data-tm="cells" aria-pressed="${state.typeMode === "cells"}" class="${state.typeMode === "cells" ? "on" : ""}">Ô ký tự</button><button type="button" data-tm="free" aria-pressed="${state.typeMode === "free"}" class="${state.typeMode === "free" ? "on" : ""}">Tự do</button></div>`);
  document.querySelectorAll("[data-tm]").forEach(b => b.onclick = () => {
    state.typeMode = b.dataset.tm; if (state.session) { state.session.phase = "ask"; state.session.hints = 0; } viewType();
  });
}
function viewType() {
  if (state.typeMode === "free") viewTypeFree(); else viewTypeCells();
  typeModesBar();
}

function viewTypeCells() {
  const s = session(); if (!s.queue.length) return emptyScreen();
  if (s.i >= s.queue.length) return doneScreen(s, "gõ từ");
  const d = deckOf(state.deck), n = s.queue[s.i], ja = d.lang === "ja";
  const target = ja ? toHira(n.reading || n.expr) : n.expr;
  const isSep = ja ? c => /[\s。、？！?!.,・]/.test(c) : c => /[^a-z0-9]/i.test(c);
  const cells = [...target].map(c => ({ c, fixed: isSep(c) }));
  const slots = cells.map((x, i) => x.fixed ? -1 : i).filter(i => i >= 0);
  s.hints = s.hints || 0;

  $("#view").innerHTML = `<div class="stage">${head(s)}<div class="prompt">
    <div class="mid">${esc(n.meaning)}</div><div class="sub">${esc(n.exVi)}</div>
    <div class="cells" id="cells">${cells.map((x, i) => x.fixed ? `<span class="cell fixed">${x.c === " " ? "" : esc(x.c)}</span>` : `<span class="cell" data-i="${i}"></span>`).join("")}</div>
    <input class="answer small" id="ans" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Gõ romaji" placeholder="${ja ? "Gõ romaji, ví dụ: junbi" : "Type each letter…"}">
    <div class="feedback" id="fb" role="status" aria-live="polite"></div>
    <div class="row" style="justify-content:center;margin-top:12px">
      <button type="button" class="btn alt" id="hintBtn">Gợi ý 1 ô</button><button type="button" class="btn alt" id="sayBtn" aria-label="Nghe phát âm">${ico("sound")}</button><button type="button" class="btn" id="checkBtn">Kiểm tra ↵</button></div>
    <p class="note-hint" style="margin-top:14px">${slots.length} ô · ${ja ? "n cuối từ: gõ nn hoặc n' · っ: gõ phụ âm đôi (kk, tt)" : "dấu cách và dấu câu được điền sẵn"}</p>
  </div></div>`;

  const ans = $("#ans"), cellEls = [...document.querySelectorAll(".cell[data-i]")];
  const same = (a, b) => ja ? toHira(a) === toHira(b) : a.toLowerCase() === b.toLowerCase();
  const read = final => {
    if (!ja) return { chars: [...ans.value.replace(/[^a-z0-9]/gi, "")], pending: "" };
    const r = toKana(ans.value, final);
    return { chars: [...r.kana].filter(c => !isSep(c)), pending: r.pending };
  };
  const paint = (reveal) => {
    const { chars, pending } = read(reveal);
    let allOk = chars.length === slots.length;
    cellEls.forEach((el, k) => {
      const want = target[slots[k]], got = chars[k];
      el.className = "cell";
      if (got) { el.textContent = got; const ok = same(got, want); el.classList.add(ok ? "ok" : "bad"); if (!ok) allOk = false; if (reveal && !ok) el.dataset.want = want; }
      else if (reveal) { el.textContent = want; el.classList.add("miss"); allOk = false; }
      else if (k === chars.length) { el.textContent = pending; el.classList.add("cur"); if (!pending && k < s.hints) { el.textContent = want; el.classList.add("hint"); } }
      else if (k < s.hints) { el.textContent = want; el.classList.add("hint"); }
      else el.textContent = "";
    });
    const extra = chars.length - slots.length;
    $("#fb").innerHTML = !reveal && extra > 0 ? `<span style="color:var(--shu)">Thừa ${extra} ký tự</span>` : "";
    return allOk;
  };
  const finish = ok => {
    s.phase = "show"; if (ok) s.right++;
    paint(true); ans.readOnly = true;
    $("#cells").classList.add(ok ? "win" : "lose");
    $("#fb").innerHTML = ok ? `<span style="color:var(--matcha)">Chính xác. ${ja ? esc(n.expr) + " · " + esc(n.reading) : ""}</span>`
      : `<span style="color:var(--shu)">Đáp án: ${esc(n.expr)}${ja ? " (" + esc(n.reading) + ")" : ""}</span>`;
    $("#checkBtn").textContent = "Tiếp theo ↵";
    window.Koto?.react(ok ? "correct" : "wrong");
  };
  const next = () => { s.i++; s.phase = "ask"; s.hints = 0; viewType(); };

  ans.oninput = () => {
    if (s.phase === "show") return;
    paint(false);
    const r = read(true); // tự hoàn thành khi mọi ô đã khớp
    if (r.chars.length === slots.length && r.chars.every((c, k) => same(c, target[slots[k]]))) finish(true);
  };
  ans.onkeydown = e => {
    if (e.key !== "Enter" || e.isComposing) return;
    e.preventDefault(); s.phase === "show" ? next() : finish(paint(true));
  };
  $("#checkBtn").onclick = () => s.phase === "show" ? next() : finish(paint(true));
  $("#hintBtn").onclick = () => { s.hints = Math.min(slots.length, s.hints + 1); paint(false); ans.focus(); };
  $("#sayBtn").onclick = () => speak(n.expr, d.lang);
  paint(false); ans.focus();
}
