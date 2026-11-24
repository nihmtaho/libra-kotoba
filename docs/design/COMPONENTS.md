# Kotoba OS — Component Contracts

**Phiên bản:** 1.0 · 25/11/2026  
**Luật nền:** [`DESIGN.md`](DESIGN.md)  
**Bản xem trực tiếp:** [`styleguide.html`](styleguide.html)  
**Mã nguồn chuẩn:** [`../kotoba_deck/index.html`](../kotoba_deck/index.html) + [`../kotoba_deck/style.css`](../kotoba_deck/style.css) + [`../kotoba_deck/chrome.js`](../kotoba_deck/chrome.js)

Mỗi component dưới đây có một hợp đồng: dùng khi nào, cấu trúc nào, trạng thái nào, bàn phím/ARIA ra sao. Nếu một biến thể không có trong tài liệu này, nó không thuộc hệ thống — hãy thêm vào đây và styleguide trước khi dùng.

---

## 0. Bảng tồn kho

| # | Component | Lớp / selector | Trạng thái | Ghi chú |
|---|---|---|---|---|
| 01 | Button | `.btn`, `.btn.alt`, `.btn.shu`, `.btn.danger` | Ổn định | 4 biến thể, 1 kích thước |
| 02 | Ghost action | `.ghost` | Ổn định | link hành động phụ, gạch chân |
| 03 | Icon button | `.icon`, `.dlg-close`, `.cmdbtn` | Ổn định | luôn có aria-label |
| 04 | Kbd / keycap | `kbd`, `.keys` | Ổn định | chỉ để chỉ phím, không phải nút |
| 05 | Pill / status | `.pill`, `.m-pill` | Ổn định | offline/local trigger |
| 06 | Badge / stat / tag | `.stat`, `.tag` | Ổn định | màu theo nghĩa |
| 07 | Input / select / search | `.answer`, `.toolbar input`, `.deck-pick select`, `#dlgForm` | Ổn định | label thật, focus rõ |
| 08 | Sidebar | `.rail`, `#nav` | Ổn định | desktop; mobile → dock |
| 09 | Mobile bar | `.mobilebar` | Ổn định | brand + Koto + local |
| 10 | Bottom dock | `.rail` @ ≤900 | Ổn định | 5 mục nav |
| 11 | Status bar | `.statusbar` | Ổn định | desktop, sticky |
| 12 | Page header | `.top`, `.top-tools` | Ổn định | tiêu đề + deck + lệnh |
| 13 | Today panel | `.today`, `.ring` | Ổn định | dashboard block |
| 14 | Deck card | `.deck`, `.deck-title` | Ổn định | card có thể mở ghi chú |
| 15 | Note table / card | `.table-wrap`, `tbody tr` | Ổn định | table → card ≤1120 |
| 16 | Segmented control | `.modes` | Ổn định | `aria-pressed` |
| 17 | Progress | `.progress` | Ổn định | determinate |
| 18 | Empty state | `.empty` | Ổn định | nói bước tiếp theo |
| 19 | Dialog — form | `#dlg`, `#dlgForm`, `.dlg-close` | Ổn định | thêm/sửa |
| 20 | Dialog — confirm | `#confirm`, `.confirm` | Ổn định | thay native confirm |
| 21 | Command palette | `#palette`, `.palette` | Ổn định | `⌘K` |
| 22 | Popover | `#studioPop`, `.popover` | Ổn định | status, non-modal |
| 23 | Sheet | `#studioSheet`, `.sheet` | Ổn định | mobile status |
| 24 | Toast | `#toast` | Ổn định | 1 dòng, 1.6s |
| 25 | Koto companion | `.companion`, `#kotoRail` | Ổn định | canvas, aria-hidden |
| 26 | Boot screen | `#boot`, `.boot` | Ổn định | 1 lần / session |
| 27 | Brand / hanko | `.brand`, `.hanko` | Ổn định | xoay -4deg |

**Reserved (không có trong mock, chỉ khi port bản thật):** tooltip tuỳ biến (dùng `title` trước), skeleton khi SQLite async, heatmap thống kê. Không tự thêm trước khi có spec tại đây.

---

## 1. Button

### Dùng khi
Một hành động rõ ràng, kết quả tức thì hoặc mở dialog/sheet. Không dùng button cho điều hướng cấp cao nếu có thể dùng nav.

### Anatomy
```html
<button class="btn" type="button">
  Bắt đầu ôn
  <svg class="ic" aria-hidden="true"><use href="#i-arrow"/></svg>
</button>
<button class="btn alt" type="button">Mở ghi chú</button>
```

### Biến thể
| Class | Vai trò | Nền | Chữ |
|---|---|---|---|
| `.btn` | primary | clay | tối `#180d08` |
| `.btn.alt` | secondary | trong suốt | `--ink` |
| `.btn.shu` | primary dạng cũ | clay | tối |
| `.btn.danger` | phá huỷ | `--shu` | tối |
| `.ghost` | link phụ | không | `--clay-hi`, gạch chân |

### Trạng thái
- Hover: nhấc 1px, sáng hơn; active: nhấn xuống, scale .99.
- Focus-visible: outline clay 2px, offset 2.
- Disabled: opacity .45, cursor not-allowed; không đổi màu accent.
- Không có loading state trong mock; khi thêm, giữ chiều rộng và thay label bằng spinner + `aria-busy="true"` (spec tương lai).

### Luật
- Mỗi vùng chỉ một primary.
- Label là động từ + đối tượng: `Tạo bộ thẻ`, `Lưu ghi chú`.
- Icon đi kèm phải `aria-hidden`; nếu icon-only, dùng `.icon` + `aria-label`.
- Không đặt button bên trong button; card có hành động thì dùng title button + action row (xem Deck card).
- Mobile: `min-height:44px`.

---

## 2. Ghost action

- Dùng cho hành động phụ có tính "văn bản": `Khôi phục dữ liệu mẫu`, `Đóng`.
- Luôn gạch chân; hover đổi sang `--ink`; không dùng cho CTA chính.
- Trong sheet/popover phải có `min-height:44px` trên mobile.

---

## 3. Icon button & command button

```html
<button class="icon" type="button" aria-label="Nghe phát âm">
  <svg class="ic" aria-hidden="true"><use href="#i-sound"/></svg>
</button>

<button class="cmdbtn" type="button" aria-haspopup="dialog" aria-controls="palette">
  <span class="keys" aria-hidden="true"><kbd>⌘</kbd><kbd>K</kbd></span>
  <span class="cmd-label">lệnh</span>
</button>
```

- `.icon`: 28–30px desktop, 44px mobile; viền trong suốt, hover hiện viền.
- `.cmdbtn`: keycaps + nhãn; hover clay; active nhấn.
- Mọi icon-only phải có `aria-label`; tooltip dùng `title` native, không tự vẽ tooltip.
- Không dùng icon-only cho hành động phá huỷ nếu không có confirm.

---

## 4. Kbd / keycap

```html
<span class="keys"><kbd>⌘</kbd><kbd>K</kbd></span>
```

- Chỉ để chỉ phím; không làm thành button trừ khi thật sự bấm được.
- Mỗi `kbd` là một phím; tổ hợp nhiều phím đặt cạnh nhau, không dùng dấu `+`.
- Trong hint, dùng chữ thường: `space để lật`.
- Không dùng keycap làm icon trang trí.

---

## 5. Pill, badge, stat, tag

| Component | Dùng cho | Màu |
|---|---|---|
| `.pill` | trạng thái offline/local; **trigger popover status** | mint |
| `.m-pill` | trigger sheet status trên mobile | mint |
| `.stat` | số mới/đến hạn/tổng; trạng thái note | blue/clay/muted |
| `.tag` | tag của note | muted, có `#` |

- Pill là button khi mở popover/sheet; phải có `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls`.
- `stat` có chấm 4px phía trước; số đứng trước nhãn (`3 đến hạn`).
- Tag không phải button; nếu lọc theo tag, tag phải trở thành button và có `aria-pressed`.
- Không lạm dụng màu: mỗi badge chỉ một nghĩa.

---

## 6. Input, select, search

### Dùng khi
Form trong dialog; search trong toolbar; ô trả lời trong study.

### Anatomy
```html
<label>
  Nghĩa (VI)
  <input name="meaning" required>
</label>

<label class="deck-pick">
  <span>Đang học</span>
  <select id="deckSelect" aria-label="Bộ thẻ đang học"></select>
</label>

<input id="search" aria-label="Tìm ghi chú" placeholder="Tìm theo từ, cách đọc, nghĩa, tag…">
```

### Trạng thái
- Default: nền `--bg-2`, viền `--line-2`.
- Hover: viền sáng hơn.
- Focus: viền clay (hoặc outline 2px nếu control không có border), caret clay.
- Error: viền `--shu`, message dưới field; chưa implement trong mock, nhưng khi thêm phải theo dạng này.
- Disabled: opacity, không đổi chiều cao.

### Luật
- Label hiển thị phía trên; placeholder chỉ là gợi ý, không thay label.
- `required` dùng validation native; lỗi phải ở dưới field, không chỉ toast.
- Select giữ native `<select>` + CSS chevron; không tự dựng dropdown nếu chưa cần.
- Search có icon kính lúp; `aria-label`; không có nút clear tuỳ biến.
- Mobile input `min-height:44px`.

---

## 7. Sidebar

### Dùng khi
Desktop ≥901px. Là nơi duy nhất chứa nav cấp cao, telemetry, shortcut, Koto và foot.

### Anatomy
```html
<aside class="rail">
  <div class="brand">…</div>
  <p class="brand-prompt">…</p>
  <p class="rail-label" id="navLabel">không gian</p>
  <nav id="nav" aria-labelledby="navLabel">
    <button data-view="decks" class="on" aria-current="page">…</button>
  </nav>
  <div class="due-panel" aria-hidden="true">…</div>
  <div class="keys-panel">…</div>
  <div class="companion" aria-hidden="true">…</div>
  <div class="rail-foot">…</div>
</aside>
```

### Kích thước & hành vi
- 272px; ≤1240: 250px; sticky `top:0`, `height:100vh`, overflow-y auto.
- Brand 40px hanko + wordmark + version.
- Nav item 40px; active có thanh clay 2px bên trái, nền clay 11%, chữ ink.
- Due panel: 2 dòng; số due lớn; tín hiệu pulse.
- Keys panel: 3–4 dòng; mini keycaps.
- Companion: Koto + bubble + label; `aria-hidden`.
- Foot: offline trigger, ghi chú mock, reset ghost.
- Short height (<820px desktop): ẩn keys + đoạn foot, giữ reset/mascot.
- Mobile ≤900: sidebar **biến mất**; nav thành dock đáy; status/chức năng phụ chuyển vào sheet/palette. Không render một sidebar hẹp thứ hai.

### Luật
- Không thêm mục nav thứ 6 nếu dock mobile không còn chỗ; nhóm vào palette/sheet.
- `aria-current="page"` trên mục đang mở; cập nhật trong `go()`.
- Không đặt CTA chính trong sidebar; rail là điều hướng/telemetry.
- Sidebar không che nội dung; layout grid chứa nó.
- Phiên bản 1.0 **không có collapse**. Nếu thêm: 72px icon-only, giữ tooltip/aria và trạng thái active; không tự thêm trước.

---

## 8. Mobile bar & bottom dock

### Mobile bar
```html
<header class="mobilebar">
  <div class="brand brand-m">…</div>
  <canvas id="kotoMobile" class="sprite sprite-m" aria-hidden="true"></canvas>
  <button class="m-pill" id="mobileStudio" aria-haspopup="dialog"
          aria-controls="studioSheet" aria-expanded="false">local</button>
</header>
```

- Cao 54px + safe-area-top; sticky; brand + Koto + status trigger.
- Chỉ hiện ≤900px.
- `m-pill` là button 44px; mở sheet status, không mở popover.

### Bottom dock
- `.rail` ở ≤900px trở thành fixed bottom, 64px + safe-area-bottom.
- 5 mục: Bộ thẻ, Ghi chú, Thẻ lật, Gõ từ, Cloze.
- Mỗi mục icon 18px + label 9.5–10px; active có thanh clay trên + nền clay.
- Target ≥44px; dock không che control cuối nhờ `padding-bottom` ở `.work`.
- Không đặt quá 5 mục; mục thứ 6 vào palette/sheet.

---

## 9. Status bar

```html
<footer class="statusbar">
  <div class="sb-l"><span class="sig"></span>cục bộ / localstorage · mock / 4 bộ · 13 ghi chú</div>
  <div class="sb-r"><button class="sb-cmd">⌘K lệnh</button> / 23:14</div>
</footer>
```

- Cao 34px; sticky bottom; mono 9px; uppercase; ẩn ≤900.
- Trạng thái lưu phải thật (`localstorage · mock` trong mock).
- Không đặt CTA; chỉ trạng thái + lệnh + giờ.
- Clock `aria-hidden`; thông tin quan trọng nằm ở nơi khác.

---

## 10. Page header

- `.top`: title block (eyebrow + h1 + meta) trái; `.top-tools` (deck pick + command) phải.
- H1 serif 46/36/32; dấu chấm clay; đổi theo view.
- Eyebrow mono 10px, có `›` clay; breadcrumb theo view.
- Meta mono 10px: số bộ/ghi chú/đến hạn hoặc tên deck.
- Mobile: tools xuống hàng, select full width, command 44px.
- Không thêm nút thứ ba vào header; hành động phụ nằm trong view.

---

## 11. Today panel

```html
<section class="today" aria-labelledby="todayTitle">
  <div class="today-copy">
    <p class="micro">THỨ TƯ, 25 THÁNG 11</p>
    <h2 id="todayTitle">7 thẻ đang chờ<span class="clay">.</span></h2>
    <p class="today-sub">6 thẻ mới · 4 bộ thẻ · 13 ghi chú</p>
    <div class="today-actions">
      <button class="btn">Bắt đầu ôn</button>
      <button class="btn alt">Mở ghi chú</button>
    </div>
  </div>
  <div class="today-meter" aria-hidden="true"><div class="ring">…</div></div>
</section>
```

- Chỉ hiện ở view Bộ thẻ và khi có ghi chú.
- H2 nói trạng thái thật (due > 0 / hôm nay đã sạch); nút primary đổi `Bắt đầu ôn` / `Học thẻ mới`.
- Ring `aria-hidden`; số liệu quan trọng nằm trong text.
- Một primary + một secondary; không thêm CTA thứ ba.
- Mobile ≤560: ring 80, copy hẹp, buttons full width; 320: giữ không tràn.
- Không bịa due; `sync()` cập nhật sau mọi write.

---

## 12. Deck card

### Anatomy
```html
<article class="deck" data-id="1">
  <div class="lang" aria-hidden="true">日</div>
  <h3><button class="deck-title" data-act="notes" aria-label="Mở ghi chú: …">Nhật · Giao tiếp</button></h3>
  <p>Mô tả ngắn…</p>
  <div class="stats">
    <span class="stat s-new">2 mới</span>
    <span class="stat s-due">3 đến hạn</span>
    <span class="stat s-tot">5 ghi chú</span>
  </div>
  <div class="acts">
    <button data-act="flash">Thẻ lật</button>
    <button data-act="type">Gõ từ</button>
    <button data-act="cloze">Cloze</button>
    <button data-act="del" aria-label="Xoá bộ thẻ">…</button>
  </div>
</article>
```

- Cả card click được (pointer), nhưng **title là button** để keyboard mở được; action row cho các mode.
- Delete là button icon ở góc phải dưới; luôn mở confirm, không xoá trực tiếp.
- Index `deck_01` bằng CSS counter; decorative, không cần đọc.
- Stats dùng đúng màu nghĩa; không fake.
- Hover: nhấc 2px, viền clay, sweep một lần.
- Empty add card `.deck.add` full width, role button, `tabindex=0`, Enter/Space mở dialog.

---

## 13. Note table / card

- Desktop >1120: table thật; header sticky; hàng hover nhẹ; action buttons 30px.
- ≤1120: mỗi hàng thành card 2 cột; label field bằng pseudo `NGHĨA / VÍ DỤ / TAG`; action row dưới.
- 390: 1 cột; action buttons 44px.
- Cột: biểu thức + reading, nghĩa, ví dụ + dịch, tag, trạng thái, thao tác.
- Row không phải control; chỉ các nút bên trong. Mọi icon có aria-label.
- Empty: câu riêng cho "chưa có ghi chú" và "không khớp tìm kiếm".
- Search input giữ focus sau khi filter; `viewNotes()` re-render và setSelectionRange.

---

## 14. Segmented control

```html
<div class="modes" role="group" aria-label="Chiều thẻ">
  <button type="button" aria-pressed="true" class="on">日本語 → Việt</button>
  <button type="button" aria-pressed="false">Việt → 日本語</button>
</div>
```

- Dùng cho 2–3 lựa chọn loại trừ nhau (chiều thẻ, chế độ gõ, cloze).
- `aria-pressed` trên từng nút; active có nền clay + viền trong.
- Mobile: min-height 44px; không biến thành tab ngang scroll.
- Không dùng cho điều hướng cấp cao (đó là nav).

---

## 15. Progress

```html
<div class="progress"><i style="width:42%"></i></div>
```

- Chỉ determinate; luôn có text meta kèm (`Thẻ 3 / 5`, `Đúng 4`).
- Track 4px; fill clay; shimmer chỉ khi có chuyển động; tắt reduced motion.
- Không dùng progress thay cho số liệu chính xác.

---

## 16. Empty state

```html
<p class="empty">Bộ thẻ này chưa có ghi chú. Thêm một thẻ mới.</p>
```

- Nêu lý do + bước tiếp theo; không chỉ "Không có dữ liệu".
- Khung dashed, chữ mono 12, center.
- Trong bảng: `td.empty` colspan; trong view: `p.empty`.

---

## 17. Dialog — form

### Dùng khi
Cần thu thập dữ liệu (thêm/sửa deck, note) hoặc một quyết định có ngữ cảnh.

### Anatomy
```html
<dialog id="dlg" aria-labelledby="dlgTitle">
  <form method="dialog" id="dlgForm">
    <h2 id="dlgTitle">Ghi chú mới</h2>
    <div class="grid2">…</div>
    <label>Nghĩa (VI)<input name="meaning" required></label>
    <div class="row">
      <button class="btn alt" value="cancel" formnovalidate>Huỷ</button>
      <button class="btn" value="ok">Lưu ghi chú</button>
    </div>
  </form>
  <button class="dlg-close" id="dlgClose" aria-label="Đóng hộp thoại">…</button>
</dialog>
```

### Kích thước & trạng thái
- Desktop 560px; mobile 94vw; max-height 90vh; form scroll bên trong.
- Close X 34px desktop / 44px mobile; nằm ngoài form để không bị cuộn mất.
- Backdrop: `rgba(4,5,4,.72)` + blur 4px.
- Title serif 26; field label mono 9; input 40/44.
- Nút phụ `alt`, primary clay; confirm nguy hiểm dùng `.btn.danger`.

### Hành vi
- `showModal()`; native focus trap; focus field đầu tiên.
- Esc / Huỷ / X đóng với `returnValue !== "ok"`; không lưu.
- Submit form → validate native → `ok` → handler đọc FormData, ghi, render.
- Trả focus về trigger sau khi đóng (native; nếu trigger bị re-render, focus body là chấp nhận nhưng tránh).
- Không mở dialog thứ hai từ trong dialog; dùng confirm thay thế hoặc đóng trước.
- Không native `confirm()`/`alert()`.

### Luật
- Mỗi dialog có một tiêu đề rõ; `aria-labelledby` trỏ tới h2.
- Không nhồi hơn 8 field; nếu dài, chia section hoặc dùng full-page route.
- Không đặt destructive action làm primary mặc định; confirm riêng.
- Trên mobile, form cuộn trong dialog; nút Lưu/Huỷ vẫn nằm cuối form, không fixed che field.

---

## 18. Dialog — confirm

```html
<dialog id="confirm" class="confirm" aria-labelledby="confirmTitle">
  <div class="confirm-body">
    <p class="micro">xác nhận</p>
    <h2 id="confirmTitle">Xoá bộ thẻ?</h2>
    <p class="confirm-msg">“Nhật · Giao tiếp” và toàn bộ ghi chú sẽ bị xoá. Không hoàn tác được.</p>
    <div class="confirm-actions">
      <button class="btn alt" data-no>Huỷ</button>
      <button class="btn danger" data-yes>Xoá bộ thẻ</button>
    </div>
  </div>
</dialog>
```

- Rộng 430px; backdrop như dialog.
- Focus mặc định vào **Huỷ**.
- Esc/backdrop = huỷ; chỉ nút phải xác nhận.
- Copy: title câu hỏi; body hậu quả + không hoàn tác; nút là động từ + đối tượng.
- Dùng class `.danger`, không dùng clay cho hành động xoá.
- Không dùng confirm cho hành động không phá huỷ; dùng toast hoặc thực hiện ngay.

---

## 19. Command palette

```html
<dialog id="palette" class="palette" aria-labelledby="palTitle">
  <div class="pal-head">
    <svg class="ic"><use href="#i-search"/></svg>
    <input id="palInput" placeholder="Đi đâu, làm gì?" aria-label="Tìm lệnh">
    <kbd>esc</kbd>
  </div>
  <p class="pal-title" id="palTitle">bảng lệnh</p>
  <div id="palList" aria-label="Kết quả lệnh">…</div>
  <div class="pal-foot">↑↓ chọn · ↵ chạy · esc đóng</div>
</dialog>
```

- Mở bằng `⌘K` / `Ctrl K` hoặc command button; đóng bằng `Esc`/backdrop/chọn.
- Input focus ngay; filter accent-insensitive; tối đa danh sách ngắn, scroll trong 52vh.
- Mỗi item là button thật; click hoặc Enter chạy; arrow cập nhật active.
- Không nhét form dài vào palette; action mở dialog sau khi đóng.
- Nếu một dialog khác đang mở hoặc sheet đang mở, không mở palette.
- Popover đang mở phải đóng trước khi mở palette.
- Không dùng palette làm nav duy nhất; nav vẫn phải có.

---

## 20. Popover — status

### Dùng khi
Một cụm thông tin/ngắn, không cần chặn luồng, neo vào trigger; ví dụ trạng thái studio từ pill offline.

### Anatomy
```html
<button class="pill" id="offline" aria-haspopup="dialog"
        aria-controls="studioPop" aria-expanded="false">offline-ready</button>

<div id="studioPop" class="popover" popover role="dialog" aria-label="Trạng thái studio">
  <div class="pop-head">
    <p class="micro">studio · trạng thái</p>
    <button class="icon" data-studio-close="pop" aria-label="Đóng">…</button>
  </div>
  <div data-studio-body>…</div>
</div>
```

- Dùng **Popover API** native: top layer, light dismiss, Esc, không cần focus trap.
- Rộng 340px; mở phía trên trigger nếu đủ chỗ, nếu không mở dưới; kẹp 12px mép màn hình.
- Nội dung: 2×2 stats (bộ/ghi chú/đến hạn/lưu trữ), phím tắt, reset data, version.
- Focus vào nút đóng khi mở; trả focus về trigger khi đóng.
- `aria-expanded` cập nhật ở trigger; `aria-haspopup="dialog"`.
- Đóng khi scroll (tránh trôi khỏi anchor), resize, mở palette; không mở hai popover.
- Chỉ desktop ≥901px; mobile dùng sheet cùng nội dung.
- Không dùng popover cho form, nội dung dài, hoặc hành động cần xác nhận ngay (dùng dialog).
- Không trap focus; không modal; không backdrop.

### Implementation notes
- `showPopover()` / `hidePopover()`; `:popover-open` cho animation.
- Position bằng JS (`getBoundingClientRect`) vì chưa dùng anchor positioning rộng rãi.
- Trigger nằm trong `.rail-foot`; popover có thể đè lên rail/nội dung — chấp nhận vì là lớp tạm.

---

## 21. Sheet — mobile status

### Dùng khi
Mobile ≤900px, cần một cụm nội dung cao hơn popover nhưng không phải form dài; ví dụ trạng thái studio, shortcut, reset.

### Anatomy
```html
<dialog id="studioSheet" class="sheet" aria-labelledby="studioSheetTitle">
  <div class="sheet-grab" aria-hidden="true"></div>
  <div class="sheet-head">
    <div>
      <p class="micro">studio · trạng thái</p>
      <h2 id="studioSheetTitle">Dữ liệu &amp; phím tắt</h2>
    </div>
    <button class="icon" data-studio-close="sheet" aria-label="Đóng">…</button>
  </div>
  <div class="sheet-body" data-studio-body>…</div>
</dialog>
```

- `<dialog>` native + `showModal()`: focus trap, backdrop, Esc, top layer.
- Bottom sheet full width; radius 16px trên; `max-height:86vh`; body scroll.
- Grab handle 36×4; head có title serif 24 + close 44px.
- Padding bottom có safe-area; reset ghost 44px.
- Mở: trượt lên 280ms; đóng: trượt xuống 200ms; Esc/backdrop/close đều animate rồi `close()`.
- Focus vào close; đóng trả focus về trigger.
- Dùng cùng nội dung với popover (template clone), nhưng không mở đồng thời.
- Không dùng sheet cho form thêm/sửa (dùng dialog) hoặc cho nav (nav đã ở dock).
- Không mở sheet thứ hai; không mở palette khi sheet đang mở.
- Mobile trigger `.m-pill` 44px; `aria-controls` trỏ sheet.

### Khác dialog
| | Dialog | Sheet |
|---|---|---|
| Nguồn gốc | giữa màn hình | đáy màn hình |
| Mobile | full-height scroll | bottom sheet |
| Nội dung | form, quyết định | thông tin/nhóm hành động ngắn |
| Animation | fade/scale nhẹ | trượt dọc |
| Kích thước | 560/430 | 100% × ≤86vh |

### Khác popover
| | Popover | Sheet |
|---|---|---|
| Chặn tương tác | không | có (modal) |
| Vị trí | neo trigger | đáy |
| Light dismiss | có | có + backdrop |
| Mobile | không dùng | dùng |
| Nội dung | ngắn | vừa |

---

## 22. Toast

```html
<div id="toast" role="status" aria-live="polite"></div>
```

- Một dòng, quá khứ, 1.6s; bottom 52px desktop / 76px mobile.
- Role status; không focus; không chặn click.
- Chỉ cho xác nhận nhẹ; lỗi phải ở field hoặc dialog.
- Không dùng toast cho hành động phá huỷ hoặc yêu cầu quyết định.

---

## 23. Koto companion

- Canvas 108×96 (216×192 backing); pixel 18×16, scale 12; CSS `image-rendering:pixelated`.
- Mood/hành vi theo `DESIGN.md` §7.4.
- Bubble mono 11px, typewriter 22ms/char; caret clay.
- Trigger reaction qua `Koto.react("correct"|"wrong")`; không tự gọi interval ngoài component.
- `aria-hidden="true"` cho toàn companion; thông tin sao chép ở UI thật.
- Reduced motion: không blink/talk/float; mood vẫn đổi màu/trạng thái tĩnh.
- Không dùng Koto làm logo chính hoặc icon chức năng.

---

## 24. Boot screen

- 1 lần / sessionStorage; ~1.5s; có thể bỏ qua bằng Esc/Enter/click.
- 5 dòng mono, không quá 2 dòng có dữ liệu; progress 1px clay.
- `aria-hidden="true"`; khóa scroll bằng `.is-booting`.
- Reduced motion: bỏ qua hoàn toàn.
- Không dùng boot để che tải chậm thật; nếu app cần tải, thêm skeleton sau boot (spec tương lai).

---

## 25. Code style cho component mới

1. HTML native trước: `<button>`, `<dialog>`, `<select>`, `<form>`.
2. Class theo vai trò, không theo màu: `.btn.alt`, `.stat.s-due`, `.sheet`, `.popover`.
3. State bằng class + ARIA: `.on` đi với `aria-current`; active segmented đi với `aria-pressed`; disabled thật.
4. Không ID trùng; nếu clone template, dùng `data-*` thay ID.
5. Mọi text do người dùng nhập phải escape khi render (`esc`).
6. Không đặt logic màu trong JS; JS chỉ đổi class/state.
7. Component overlay phải có: trigger aria, focus management, Esc, backdrop (nếu modal), trả focus.
8. Thêm vào `styleguide.html` + tài liệu này trước khi merge.

---

## 26. Liên kết nhanh trong styleguide

- Foundations / tokens: `styleguide.html#foundations`
- Buttons, fields, chips: `styleguide.html#actions`
- Cards, today, progress: `styleguide.html#cards`
- Sidebar, header, overlays: `styleguide.html#layers`
- Motion, keyboard, voice: `styleguide.html#rules`
