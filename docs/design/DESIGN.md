# Kotoba OS — Design Rules

**Phiên bản:** 1.0 · 25/11/2026  
**Phạm vi:** UI ứng dụng Kotoba Deck Studio (không phải landing page)  
**Nguồn token thật:** [`../kotoba_deck/style.css`](../kotoba_deck/style.css)  
**Bản tham chiếu sống:** [`styleguide.html`](styleguide.html)  
**Hợp đồng component:** [`COMPONENTS.md`](COMPONENTS.md)

---

## 0. Một câu định vị

> Một studio học từ vựng trông như terminal của người làm nghề, ấm như giấy cũ, và có một linh vật pixel biết lắng nghe.

Ba từ khoá: **rõ — ấm — sống**. Mọi quyết định dưới đây phục vụ ba từ đó.

Gốc tham chiếu: **OpenCode** (terminal-first, mật độ thông tin, bàn phím) + **Claude Code** (clay ấm, serif có gu, nhịp chậm) + một linh vật pixel do Kotoba tự vẽ. Không sao chép giao diện hay hiệu ứng đặc trưng của hai sản phẩm đó.

---

## 1. Năm nguyên tắc

### 1.1 Terminal-first, không phải terminal giả
Mono cho nhãn, số, phím tắt, metadata và trạng thái hệ thống. Nội dung học (tiếng Nhật, nghĩa, ví dụ) dùng serif/sans để đọc lâu không mỏi. Không giả lập CRT, scanline dày, tiếng gõ phím hay cửa sổ giả.

- Nền tối, viền 1px, không gradient trang trí dày.
- Mọi bề mặt là panel phẳng; chiều sâu đến từ viền và shadow, không từ blur/glass.
- Không dùng monospace cho đoạn văn dài.

### 1.2 Một tín hiệu ấm
Đất son (`--clay`) là **màu hành động duy nhất**: CTA, tab đang chọn, focus, dấu chấm, con trỏ, linh vật. Không dùng nó làm nền lớn, không dùng hai accent cạnh tranh.

- Ấm còn đến từ serif, màu giấy `--ink`, gân giấy/grid 2% và nhân vật Koto.
- Không tím, lavender, xanh neon, gradient cầu vồng.
- Xanh/mint/đỏ là màu **ngữ nghĩa**, không phải trang trí.

### 1.3 Mỗi màn một việc
Mỗi view có một tiêu đề, một hành động chính, và một lý do để tồn tại. Chrome (rail, status bar, footer) phải lùi lại sau nội dung.

- Header: breadcrumb → tiêu đề → metadata → một control ngữ cảnh.
- Không hai CTA chính cùng màn.
- Không thêm panel chỉ để lấp chỗ trống.

### 1.4 Trạng thái phải nhìn thấy được
Số bộ thẻ, số ghi chú, số đến hạn, tiến độ, trạng thái lưu cục bộ, phím tắt — hiển thị thật, cập nhật ngay sau thao tác. Không bịa streak, review, người dùng hay số liệu.

- Dữ liệu mock được nói rõ là mock.
- Số liệu luôn lấy từ `db`, không hard-code trong UI.
- Trạng thái rỗng/lỗi/đang tải phải có câu riêng, không dùng câu chung.

### 1.5 Chuyển động là phản hồi
Không animation để trang trí. Mỗi chuyển động trả lời một câu hỏi: cái gì vừa xảy ra, cái gì sắp xảy ra, tôi đang ở đâu.

- Hover: nhấc 2px, đổi viền, `:active` lún nhẹ.
- View đổi: crossfade + dịch 6px (View Transitions API).
- Lật thẻ: 3D 600ms; đúng: pop; sai: shake.
- Tôn trọng `prefers-reduced-motion`; không parallax, không scroll-jacking, không card trôi theo scroll.

---

## 2. Brand

### 2.1 Dấu và tên
- Hanko **言** trong khung 1.5px clay, bo 8px, xoay `-4deg`. Đây là dấu nhận diện, không phải icon UI.
- Wordmark **Kotoba** bằng serif, chữ thường "deck studio" bằng mono 9px, tracking `.19em`.
- Không đổi màu hanko, không thêm hiệu ứng 3D, không dùng nó làm spinner.
- Kích thước tối thiểu: 28px (mobilebar) — dưới mức đó dùng favicon.

### 2.2 Koto — linh vật từ ngữ
- Là một **kotodama** pixel 18×16, vẽ bằng canvas, màu kem + khăn clay, có đốm sáng trên đầu.
- Mood: `idle`, `blink`, `happy`, `sad`; miệng mở khi bubble đang gõ chữ.
- Chỉ xuất hiện ở rail/footer companion, không chen vào nội dung, không dùng làm icon chức năng.
- Toàn bộ cụm companion là `aria-hidden`; thông tin quan trọng không được chỉ nằm trong bubble.
- Koto nói câu ngắn, khô, hữu ích; không phải chatbot, không xưng "mình" quá nhiều, không dùng emoji.

### 2.3 Ảnh và texture
- Không ảnh stock, không ảnh sản phẩm giả, không illustration thay cho nội dung.
- Nền: `#0a0b0a` + grid 1px mờ 2.2% ở 32px; một quầng clay rất nhẹ ở góc trên.
- Texture chỉ ở mức cảm nhận: grid, dotted paper trong flashcard, clay glow của ring. Không noise ảnh, không scanline toàn trang.

---

## 3. Color

### 3.1 Token gốc

| Token | Hex / value | Vai trò | Được dùng ở |
|---|---|---|---|
| `--bg` | `#0a0b0a` | nền toàn app | body |
| `--bg-2` | `#0c0e0c` | nền sâu hơn | input, keycap, bảng |
| `--panel` | `#111310` | bề mặt chính | card, dialog, popover |
| `--panel-2` | `#151814` | bề mặt nổi | hover, header phụ |
| `--panel-3` | `#1a1e19` | bề mặt nhấn | toast, palette active |
| `--ink` | `#efe8db` | chữ chính | tiêu đề, nội dung |
| `--ink-2` | `#c4bdb1` | chữ phụ | body, mô tả |
| `--muted` | `#918b80` | metadata | nhãn, reading, caption |
| `--faint` | `#6b675e` | chỉ trang trí | index, hint, version |
| `--line` | `rgba(239,232,219,.12)` | viền thường | card, bảng, divider |
| `--line-2` | `rgba(239,232,219,.22)` | viền nhấn | input, nút phụ, khung |
| `--clay` | `#d97757` | hành động | CTA, active, focus, dấu |
| `--clay-hi` | `#ec9a7c` | hover/chữ accent | link hover, icon active |
| `--clay-bg` | `rgba(217,119,87,.11)` | nền accent | active, badge, focus nhẹ |
| `--clay-line` | `rgba(217,119,87,.46)` | viền accent | border hover/active |
| `--mint` | `#a9d18a` | thành công/local | đúng, offline, success |
| `--amber` | `#e6b36a` | cảnh báo | mức Khó, lưu ý |
| `--blue` | `#9ec1d9` | thông tin/mới | trạng thái mới |
| `--shu` | `#ef7a6b` | lỗi/phá huỷ | sai, nút xoá |
| `--matcha` | alias `--mint` | study layer cũ | feedback inline |

### 3.2 Luật dùng màu
1. **Clay không được vượt quá ~10% diện tích một màn.** Nó là tín hiệu, không phải nền.
2. Nền lớn luôn là `bg/panel`; chữ lớn là `ink`; phụ là `ink-2/muted`.
3. `--faint` không dùng cho câu cần đọc. Nó chỉ cho số thứ tự, version, hint trang trí.
4. Đúng = mint, sai = shu, mới = blue, đến hạn/CTA = clay. Không đảo nghĩa.
5. Không dùng clay cho text lỗi. Không dùng đỏ cho trạng thái "đang học".
6. Không dùng mint làm CTA; mint là phản hồi, không phải lời mời.
7. Mọi chữ cần đọc đạt tương phản AA trên nền thực tế. `--faint` trên `--panel` chỉ dùng trang trí; nếu là nội dung, nâng lên `--muted`.
8. Không bao giờ dùng violet/lavender. Nếu cần màu thứ ba, dùng blue hoặc amber đã có.

### 3.3 Nền và bề mặt
- Chỉ một cấp nền phụ (grid + quầng) sau toàn app; không xếp nhiều gradient.
- Card = `panel` + viền `line`; hover = `clay-line` + nhấc 2px; active = `clay-bg`.
- Modal/sheet dùng shadow đậm, không dùng viền clay toàn bộ.
- Không dùng glassmorphism trừ backdrop của dialog/sheet/palette.

---

## 4. Typography

### 4.1 Bốn giọng chữ

| Vai trò | Font stack | Dùng cho |
|---|---|---|
| Display serif | `"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif` | h1, h2, tên deck, câu kết |
| UI mono | `ui-monospace, "SFMono-Regular", "SF Mono", Menlo, Consolas, monospace` | nhãn, metadata, số, phím, status |
| Body sans | `"Avenir Next", "Segoe UI", "Helvetica Neue", Arial, "Hiragino Sans", sans-serif` | mô tả, nút, câu dài |
| Japanese serif | `"Hiragino Mincho ProN", "Yu Mincho", YuMincho, "Songti SC", "Noto Serif JP", serif` | chữ Nhật, furigana, cloze |

Không tải font ngoài. Hệ điều hành quyết định; thiết kế phải đẹp với fallback.

### 4.2 Thang chữ thực tế

| Vai trò | Desktop | Mobile | Ghi chú |
|---|---|---|---|
| H1 view | 46px / 1.0 | 36 → 32px | serif, `-.025em`, luôn có dấu chấm clay |
| H2 today | clamp 28–38px | 27 → 25px | serif, dấu chấm clay |
| H2 dialog | 26px | 26px | serif |
| H2 sheet | 24px | 24px | serif |
| H3 deck | 20px | 20px | serif, 1.2 |
| Nội dung | 14px / 1.55 | 14px | sans |
| Thẻ Nhật | 58px | 48 → 40px | JP serif |
| Nghĩa thẻ | 26px | 22px | serif |
| Cloze | 32px | 28 → 26px | JP serif |
| Cell gõ | 28px | 25 → 23px | JP serif |
| Micro | 9px / tracking .18em | 9px | mono uppercase |
| Meta | 10–11px | 9–10px | mono |
| Nút | 12px | 12px | sans 600 |
| Phím | 9px | 9px | mono |

### 4.3 Luật chữ
- H1/H2 dùng serif; không dùng mono cho câu dài.
- Nhãn nhỏ dùng mono, uppercase, tracking rộng; không uppercase cả đoạn văn.
- Số liệu, thời gian, keyboard dùng mono và `font-variant-numeric: tabular-nums`.
- Tiếng Nhật dùng font JP, không ép về sans Việt.
- Dấu chấm clay sau H1/H2 là chi tiết nhận diện; không thêm dấu câu trang trí khác.
- Tối đa 3 cấp heading trong một view. Không nhảy cấp.

---

## 5. Space, shape, elevation

### 5.1 Khoảng cách
- Đơn vị gốc: **2px**. Nhịp ưu tiên: `4 / 8 / 12 / 16 / 24 / 32`.
- Giá trị lẻ `5 / 7 / 9 / 13` chỉ dùng để cân quang học (icon so với chữ), không dùng làm layout.
- Padding panel: 14–18px; dialog 20–22px; page desktop 44px; mobile 16px.
- Khoảng giữa section: 26–34px; giữa field: 10–12px; giữa icon và label: 6–10px.
- Không có màn nào được tràn ngang ở 320px.

### 5.2 Bo góc

| Token | Giá trị | Dùng |
|---|---|---|
| `--r-sm` | 3px | keycap, tag, badge, nút nhỏ |
| `--r` | 6px | panel, popover, input |
| `.btn` | 4px | button |
| `8px` | 8px | card, dialog nhỏ, popover |
| `--r-lg` | 10px | today, flashcard, dialog |
| `12–16px` | 12–16px | done card, sheet |
| `99px` | pill | toast, progress, speak |

Quy tắc: **control = 4–6px, surface = 8–10px, sheet = 16px**. Không trộn 3 kiểu bo trong cùng một cụm.

### 5.3 Viền và shadow
- Viền mặc định 1px `--line`; nhấn 1px `--line-2`; active/focus dùng 2px ngoài (outline), không tăng border gây layout shift.
- Shadow chỉ cho lớp nổi: card hover, dialog, popover, sheet.
- Không shadow màu; không glow trừ ring today và linh vật.
- Không dùng border dày >2px trừ hanko (1.5px) và focus ring (2px).

### 5.4 Layer

| Lớp | Giá trị | Ví dụ |
|---|---|---|
| Ambient | 0 | quầng nền |
| App | 1 | rail, main |
| Status bar | 25 | footer desktop |
| Rail | 30 | sidebar sticky |
| Mobilebar | 40 | header dính |
| Dock | 60 | nav đáy mobile |
| Toast | 200 | thông báo |
| Boot | 1000 | màn khởi động |
| Top layer | native | dialog, sheet, palette, popover |

- Chỉ một dialog modal mở tại một thời điểm.
- Popover không modal; đóng khi mở palette hoặc khi scroll.
- Toast không bao giờ nằm trên dialog đang mở; nếu cần thông báo trong modal, dùng nội dung inline.

---

## 6. Layout

### 6.1 App shell
```
┌──────────────┬─────────────────────────────┐
│  sidebar     │  main                       │
│  272px       │  header                     │
│  brand       │  today                      │
│  nav         │  view                       │
│  due         │                             │
│  shortcuts   │                             │
│  koto        │  statusbar (sticky)         │
│  foot        │                             │
└──────────────┴─────────────────────────────┘
```

- Sidebar desktop: 272px → 250px ≤1240px. Sticky, `height:100vh`, tự scroll.
- Main: `max-width:1320px`, padding `30px 44px 56px`; ≤1240: 32px; mobile: 16px.
- Header: eyebrow + H1 + meta bên trái; deck select + command bên phải.
- Status bar: 34px, sticky bottom, mono 9px.
- Mobile: mobilebar 54px + safe top; dock 64px + safe bottom; main padding 16px; status bar ẩn.
- Sidebar v1 **không có collapse**: nav label là ưu tiên; mobile chuyển sang dock. Nếu cần icon rail 72px, spec ở `COMPONENTS.md` §7.

### 6.2 Breakpoints

| Breakpoint | Thay đổi |
|---|---|
| ≤1240 | rail 250, padding 32 |
| ≤1120 | bảng ghi chú → card grid |
| ≤900 | rail → dock đáy; mobilebar; status bar ẩn; dialog/sheet mobile |
| ≤560 | H1 32; today stack; decks 1 cột; grades giữ 4 cột (mỗi nút ~67px ở 320) |
| ≤380 | kiểm tra lại today: copy 1 cột, ring nhỏ; không tràn |

Ở 320px: mọi thứ vẫn dùng được; nếu một control không vừa, **bỏ nhãn chữ, giữ icon + aria-label**, không thu nhỏ target dưới 44px.

### 6.3 Quy tắc bố cục
- Mọi block nằm trên cùng một đường trái/phải của `.wrap`/main.
- Split stack: text trước, visual sau; không hàng nào nửa trống.
- Sidebar không đè nội dung; dock không che control cuối (padding bottom đủ).
- Dialog/sheet phải có lối đóng rõ: nút X, nút Huỷ, Esc, backdrop (sheet).
- Một màn không có quá 2 nút cùng hành động; nút phụ luôn `alt`.
- Không đặt CTA chính trong vùng scroll ngang.

---

## 7. Motion

### 7.1 Token thời gian
| Token | Giá trị | Dùng |
|---|---|---|
| micro | 120–160ms | hover, press, caret |
| base | 180–220ms | border, popover, toast |
| overlay | 280ms | sheet in |
| card | 400ms | deck rise |
| flip | 600ms | flashcard 3D |
| ambient | 2.4–7.5s | signal, aura, float, orbs |

Easing chính: `cubic-bezier(.2,.7,.2,1)` (`--ease`). Flip dùng `cubic-bezier(.2,.8,.2,1)`.

### 7.2 Bản đồ chuyển động
| Nơi | Chuyển động | Thời gian |
|---|---|---|
| Hover card | nhấc 2px, viền clay, sweep 1 lần | 200 + 650ms |
| Button hover/press | nhấc 1px / lún 1px | 120–180ms |
| Link/focus | outline clay xuất hiện tức thì | 0 |
| View change | crossfade + 6px | 260ms |
| Flashcard | rotateY 180° + đổi face ở 320ms | 600ms |
| Đúng | cell pop, Koto happy | 220–1500ms |
| Sai | shake 5px, Koto sad | 300–1200ms |
| Progress | width + shimmer | 500 + 2600ms |
| Today ring | `--p` transition | 950ms |
| Boot | 5 dòng + progress | ~1.5s |
| Popover | fade + 5px | 160ms |
| Sheet | trượt từ đáy | 280ms in / 200ms out |
| Toast | fade + 10px | 200ms |

### 7.3 Luật
- Không quá **một** hiệu ứng lớn mỗi màn (hero/today, flip, hoặc scene).
- Không scroll-linked animation cho card/text; chỉ chấp nhận nếu là một moment được thiết kế riêng.
- Không tilt, không carousel, không tab tự chạy.
- Hover chỉ đổi 1–2px; không scale quá 1.03; không làm layout nhảy.
- Mọi animation >5s lặp phải có cách dừng: hiện tại chỉ có ambient/linh vật; chúng bị tắt hoàn toàn bởi `prefers-reduced-motion`.
- `prefers-reduced-motion: reduce`: tắt boot, parallax, float, blink JS, shimmer; đặt transition/animation delay = 0; nội dung vẫn hiển thị đầy đủ, không ẩn.
- Không dùng animation để che layout shift. Nếu nội dung thay đổi, reserve chỗ (visibility/height) trước.

### 7.4 Koto motion
- Idle: float 4.6s, blink ngẫu nhiên 2.6–6.2s.
- Đúng: hop 420ms ×2, mood happy 1.5s.
- Sai: nope 400ms, mood sad 1.2s.
- Bubble: gõ 22ms/char; miệng mở 150ms; dừng khi hết câu.
- Talk chỉ khi bubble đang gõ; không loop vô hạn nếu không có nội dung.
- Tất cả nằm trong `aria-hidden`; không phải nguồn thông tin duy nhất.

---

## 8. Interaction & accessibility

### 8.1 Bàn phím
| Phím | Hành động |
|---|---|
| `⌘K` / `Ctrl K` | mở/đóng command palette |
| `/` | focus tìm ghi chú (khi ở view Ghi chú, không trong input) |
| `Space` | lật thẻ (khi không focus button/input) |
| `1–4` | chấm Again/Hard/Good/Easy |
| `Esc` | đóng popover/sheet/dialog/palette/boot |
| `Tab` | theo thứ tự thị giác; skip link đầu tiên |
| `↑ ↓ ↵` | điều hướng palette |

### 8.2 Focus
- Focus ring: 2px `--clay`, offset 2px. Không bao giờ `outline:none` mà không thay bằng dấu tương đương.
- Dialog/sheet: focus trap tự nhiên bằng `<dialog>.showModal`; focus vào control an toàn đầu tiên (Huỷ ở confirm; input đầu tiên ở form; close ở popover/sheet).
- Đóng: trả focus về trigger.
- Không để phần tử trong mặt sau flashcard nhận focus khi bị che (dùng `visibility`/`inert`).
- Popover không trap focus; đóng khi click ngoài/Esc; trả focus.
- Skip link luôn là tab stop đầu tiên; target `#main` có `tabindex="-1"`.

### 8.3 Nhãn và ARIA
- Mọi icon-only button có `aria-label`; SVG trang trí `aria-hidden`.
- Input/search/select có label thật hoặc `aria-label`; placeholder không thay label.
- Nhóm chọn dùng `aria-pressed` cho segmented; nav dùng `aria-current="page"`.
- Toast/feedback dùng `role="status"` + `aria-live="polite"`.
- Nội dung chỉ có trong linh vật/bubble phải có bản sao trong UI thật.
- Thứ tự heading: h1 → h2 → h3; không nhảy cấp.
- Ảnh (nếu thêm) phải có alt; hiện app không dùng ảnh.

### 8.4 Kích thước chạm
- Mobile: control ≥44×44px; khoảng cách giữa hai target ≥8px.
- Desktop: icon button tối thiểu 28–30px; button tối thiểu 40px.
- Không giảm target để vừa layout; đổi layout.

### 8.5 Reduced motion
- `prefers-reduced-motion: reduce` phải tắt: boot, float, blink, aurora, shimmer, view transitions, sheet/popover animation.
- Vẫn giữ phản hồi trạng thái bằng màu/border/text.
- Không ẩn nội dung chờ animation.

---

## 9. Voice & copy

### 9.1 Giọng
- Tiếng Việt, câu ngắn, cụ thể, không lên gân.
- Ưu tiên động từ + đối tượng: **Bắt đầu ôn**, **Mở ghi chú**, **Tạo bộ thẻ**.
- Microcopy lowercase có chủ đích (`bảng lệnh`, `đến hạn`, `lưu cục bộ`).
- Không dùng: "hành trình", "chinh phục", "bứt phá", "sức mạnh", "trải nghiệm tuyệt vời", dấu chấm than dày.
- Không hứa tính năng chưa có; nói rõ mock/local.

### 9.2 Ví dụ
| Tốt | Tránh |
|---|---|
| `7 thẻ đang chờ.` | `Bạn đã sẵn sàng chinh phục 7 thẻ mới chưa?` |
| `sai thì nhớ lâu hơn.` | `Ối! Sai mất rồi!` |
| `Chưa có ghi chú. Thêm một thẻ mới.` | `Không có dữ liệu.` |
| `Khôi phục dữ liệu mẫu?` | `Bạn có chắc chắn muốn reset?` |
| `Đáp án: 経験 (けいけん)` | `Sai. Thử lại nhé!` |

### 9.3 Copy trong component
- **Dialog title**: câu hỏi hoặc việc sẽ làm; body nêu hậu quả; nút xác nhận là động từ + đối tượng.
- **Confirm nguy hiểm**: title câu hỏi, body nói rõ không hoàn tác, nút `Xoá bộ thẻ` / `Xoá ghi chú` / `Khôi phục`.
- **Toast**: một dòng, quá khứ, không dấu chấm than: `Đã thêm ghi chú`, `Đã khôi phục`.
- **Empty**: nói vì sao trống và bước tiếp theo.
- **Error**: nói đáp án/khắc phục, không đổ lỗi.
- **Mascot**: câu ngắn, thấp giọng, không emoji; không thay thế feedback thật.

### 9.4 Dữ liệu và sự thật
- Nhãn "mock"/"local" phải xuất hiện ở nơi người dùng thấy.
- Số liệu thật từ dữ liệu; ngày giờ thật; không tạo heatmap/streak giả.
- Khi port sang SQLite/FSRS, nhãn `localstorage · mock` đổi thành trạng thái thật, không chỉ đổi màu.

---

## 10. Responsive

| Kích thước | Hành vi |
|---|---|
| 1440×900 | rail đầy đủ + status bar; today 2 cột; decks 4 cột; bảng ghi chú |
| 1024×768 | rail 250; today ring 124; decks 2 cột; bảng ghi chú thành card; keys ẩn nếu thấp |
| 820×1180 | mobilebar + dock; today ring 92; decks 2–3 cột; notes 2 cột |
| 768×1024 | mobilebar + dock; decks 2 cột; notes 2 cột |
| 390×844 | 1 cột; today 2 cột (copy + ring 80); dialog 759px scroll; sheet full width |
| 320×720 | 1 cột; today copy 1 cột hẹp + ring; mọi target 44; không tràn |

Quy tắc responsive bổ sung:
- Không ẩn chức năng chính ở mobile; chuyển vào dock/sheet/palette.
- Sidebar → dock; bảng → card; dialog → full-height scroll; popover → sheet.
- Nếu một hàng không vừa, stack; không bóp target.

---

## 11. Do / Don't

### Nên
- Dùng token, không hex tay trong component mới.
- Dùng mono cho metadata; serif cho điểm nhấn; sans cho câu đọc.
- Giữ một CTA clay mỗi màn.
- Dùng native `<dialog>`, `<button>`, `<select>` trước khi tự viết.
- Viết aria-label cho mọi icon-only; thêm focus state.
- Dùng 44px cho control trên mobile.
- Ghi rõ mock/local nếu dữ liệu chưa thật.
- Kiểm tra 320/390/768/1440 trước khi merge.

### Không
- Không thêm màu accent thứ hai; không tím.
- Không gradient lớn, glass, neon, glow toàn trang.
- Không animation vô cớ, scroll-jacking, tilt, parallax text.
- Không card fade-in hàng loạt; không loop vô hạn không có lý do.
- Không native `confirm()`/`alert()`; dùng dialog của hệ.
- Không bịa số liệu, review, người dùng, ảnh.
- Không dùng ảnh stock làm sản phẩm/địa điểm của client.
- Không dùng chữ xám `faint` cho nội dung cần đọc.
- Không xoá focus ring hoặc giảm target dưới 44px trên mobile.
- Không sửa file kit (nếu dùng skill) để qua check.

---

## 12. Hiện thực hoá

### 12.1 File map
| File | Vai trò |
|---|---|
| `docs/kotoba_deck/style.css` | token + component style gốc |
| `docs/kotoba_deck/index.html` | app shell, overlay markup |
| `docs/kotoba_deck/chrome.js` | palette, boot, Koto, popover/sheet, telemetry |
| `docs/kotoba_deck/app.js` | deck/note/dialog logic |
| `docs/kotoba_deck/study.js` | flashcard, typing, cloze, reset |
| `docs/design/DESIGN.md` | luật thiết kế (file này) |
| `docs/design/COMPONENTS.md` | hợp đồng component |
| `docs/design/styleguide.html` | bản tham chiếu sống |
| `docs/design/styleguide.css` | layout riêng của styleguide |
| `docs/design/styleguide.js` | demo nav, overlay, Koto |

### 12.2 Xem bản sống

Từ thư mục `docs/`, chạy:

```bash
python3 -m http.server 8778
# http://127.0.0.1:8778/design/styleguide.html
```

Styleguide dùng trực tiếp `../kotoba_deck/style.css`; không có build step.

### 12.3 Port sang React/styled-components
Khi làm bản thật theo PRD:
1. Chuyển token trong `:root` thành `theme.ts` với đúng tên (`paper`→`bg`, `shu`→`danger`, `matcha`→`success`; hoặc giữ tên gốc và map).
2. Giữ nguyên hình học: rail 272, today 2 cột, card 8px, dialog 560, sheet 16px.
3. Component dùng transient props (`$variant`, `$state`), không đẩy prop xuống DOM.
4. Dialog/Sheet dùng `<dialog>` native + styled wrapper; giữ focus trap native. Popover dùng Popover API; palette vẫn là dialog.
5. `prefers-reduced-motion` bằng `createGlobalStyle` + JS cho canvas.
6. Không dùng UI library bên thứ ba; icon tự vẽ hoặc SVG sprite.

### 12.4 Khi thêm component mới
- Có mặt trong `COMPONENTS.md` + `styleguide.html` trước khi dùng trong app.
- Dùng token, không hex tay.
- Có trạng thái: default / hover / focus / active / disabled / empty / error (nếu áp dụng).
- Có keyboard + aria.
- Kiểm tra 320px và reduced motion.
- Nếu là overlay: xác định rõ dialog / sheet / popover / palette; không tự tạo lớp thứ năm.

---

## 13. Checklist trước khi merge

- [ ] Chỉ dùng token màu; không hex mới.
- [ ] Không tím; clay ≤10%; mint/amber/blue/đỏ đúng nghĩa.
- [ ] H1/H2 serif; metadata mono; body sans; JP đúng font.
- [ ] Một CTA chính; nút phụ có `alt`; label là động từ + đối tượng.
- [ ] Mọi control có focus-visible; icon-only có aria-label.
- [ ] Mobile ≥44px; 320px không tràn; dock không che control cuối.
- [ ] Dialog/sheet/popover đóng được bằng Esc; focus trả về trigger.
- [ ] `prefers-reduced-motion` tắt animation; không ẩn nội dung.
- [ ] Số liệu lấy từ dữ liệu; mock/local được ghi rõ.
- [ ] Không native confirm/alert.
- [ ] Cập nhật `COMPONENTS.md` + styleguide nếu thêm biến thể.
