---
title: Quản lý ghi chú, note type và media
updated: 2026-11-25
---
# Quản lý ghi chú, note type và media

## Problem
Bộ thẻ đã lưu được trên SQLite/OPFS nhưng chưa có nội dung: `notes`, `cards` và `media` mới chỉ là bảng rỗng trong schema. Người dùng không thêm được từ vựng, không tìm được ghi chú cũ, và số liệu `mới / đến hạn` của bộ thẻ luôn bằng 0 vì chưa có card nào được sinh ra. Đây là chặng chặn trước toàn bộ phần học (STUDY, SRS).

## Use cases
1. Trong một bộ thẻ, thêm ghi chú tiếng Nhật hoặc tiếng Anh với các field bắt buộc; sửa, xoá (có xác nhận), reload vẫn còn; số ghi chú của bộ thẻ cập nhật ngay.
2. Tìm ghi chú theo biểu thức, cách đọc, nghĩa hoặc tag mà không phân biệt hoa thường và bỏ qua dấu câu; lọc theo một tag và theo trạng thái `new / learning / review / relearning`.
3. Nhập furigana bằng `漢字[よみ]` và thấy chữ có ruby; bỏ trống câu cloze thì app tự bọc biểu thức trong câu ví dụ.
4. Chọn đúng note type theo ngôn ngữ của bộ thẻ; mỗi note sinh ra các card theo template đang thoả điều kiện.
5. Bấm `Gợi ý cách đọc` để lấy furigana kana từ kuromoji/kuroshiro, rồi sửa lại bằng tay.
6. Đính kèm audio (ghi âm hoặc chọn file) và hình ảnh; xem lại được sau reload.

## Decisions
- Note type là dữ liệu seed, không có UI sửa. Hai note type cố định: `Japanese Phrase` (`ja`, id 1) và `English Phrase` (`en`, id 2); thêm ngôn ngữ mới = thêm một row seed, không đổi schema (NOTE-6).
- `fields_json` chỉ chứa field; `tags` nằm ở cột `notes.tags` dạng JSON array chữ thường. Field không còn trong note type vẫn được giữ khi sửa để không mất dữ liệu.
- Giá trị field là `string` hoặc `{ mediaId: number }`; blob không bao giờ nằm trong `fields_json` hay atom (STATE-7).
- Một card ứng với một `template_idx`; `(note_id, template_idx)` là duy nhất. Sửa note chỉ thêm card còn thiếu và chỉ xoá card chưa từng ôn (`reps = 0`, `last_review IS NULL`); không reset lịch FSRS của card đã ôn (NOTE-7).
- Trạng thái note suy ra từ card: `relearning` nếu có card state 3, else `learning` nếu có 1, else `new` nếu có 0, else `review`. Filter dùng đúng trạng thái này.
- Tìm kiếm chuẩn hoá bằng `normalize('NFKC').toLowerCase()` rồi bỏ whitespace và `\p{P}`; lọc trên field có `searchable: true` và tags. Lọc ở client trên danh sách của deck; chỉ chuyển vào worker/FTS nếu đo 10.000 note vượt 200 ms.
- Tag được trim, gộp khoảng trắng, chữ thường, dedupe; nhập cách nhau bằng dấu phẩy.
- Đổi ngôn ngữ bộ thẻ bị chặn khi bộ thẻ đã có ghi chú, thay vì tự map field `expression ↔ phrase` (migration mất nghĩa). Xoá hết ghi chú rồi đổi. Lỗi inline: `Bộ thẻ đã có ghi chú. Xoá ghi chú trước khi đổi ngôn ngữ.`
- Media lưu blob trong bảng `media`; field chỉ giữ `mediaId`. Giới hạn tạm cho slice này: 60 giây audio, 8 MB mỗi file, 20 MB mỗi note; MEDIA-1/2 sẽ thay bằng Opus/WebP và chốt lại hạn mức.
- Ghi âm dùng codec trình duyệt hỗ trợ và lưu nguyên MIME; chưa chuyển Opus. Không ghi âm thì chọn file.
- Media thuộc một note: thay/xoá field, xoá note hoặc xoá deck đều xoá row media không còn được tham chiếu trong cùng transaction.
- Furigana chỉ hiển thị cho deck `ja`; field `furigana` (nếu có) thay cho `expression` khi render. Không dùng `dangerouslySetInnerHTML`.

## Structure
- `src/db/migrations.ts`, `src/db/notes.sql` — migration 2: seed hai note type, index `notes(deck_id)`, `cards(note_id)`, unique `cards(note_id, template_idx)`, đặt `schema_version = 2`. Fresh DB chạy migration 1 rồi 2; DB đang ở 1 chỉ chạy 2.
- `src/db/types.ts`, `src/db/repository.ts`, `src/db/memory.ts` — thêm `NoteType`, `Note`, `NoteStatus`, `CreateNoteInput`, `UpdateNoteInput`, `MediaRecord`; `Repository` thêm `listNoteTypes`, `listNotes`, `createNote`, `updateNote`, `deleteNote`, `putMedia`, `getMedia`. Memory adapter chỉ là test double, giữ đủ method.
- `src/db/sqlite/protocol.ts`, `worker.ts`, `client.ts` — RPC note CRUD và media; response giữ nguyên `{ id, ok, data | error }`; blob truyền bằng transferable `ArrayBuffer`.
- `src/lib/notes.ts` — pure logic dùng chung: `normalizeSearch`, `normalizeTags`, `autoCloze`, `applicableTemplates`, `noteStatus`, `mergeFields`; có test bằng `node --test`.
- `src/lib/reading.ts` — nạp lazy kuroshiro + kuromoji từ `/kuromoji/`, đổi output ruby sang cú pháp `漢字[よみ]`.
- `src/ui/Ruby.tsx` — render `RubyText` từ cú pháp Anki; dùng cho bảng và dialog.
- `src/state/notes.ts` — `notesAtom` (theo `currentDeckIdAtom` + `dbVersionAtom`), `noteTypesAtom`, `searchQueryAtom`, `tagFilterAtom`, `statusFilterAtom`, các write atom tăng `dbVersionAtom`.
- `src/features/notes/NotesView.tsx`, `NotesTable.tsx`, `NoteDialog.tsx`, `DeleteNoteDialog.tsx`, `MediaField.tsx` — view, bảng, form động theo note type, confirm, audio/image.
- `src/App.tsx` — route `notes` sang `NotesView`; `ComingSoon` chỉ còn cho `flash`, `type`, `cloze`.
- `e2e/notes.spec.ts`, `scripts/check-notes-schema.sh`, `scripts/copy-kuromoji.mjs`, `package.json` — e2e, fixture `sqlite3`, copy từ điển vào `public/kuromoji/` trước dev/build, script `test:unit`.

## Note types and cards
Field chung: `key`, `label`, `kind` (`text | textarea | select | furigana | media`), `required`, `searchable`, `role` (`primary | reading | meaning | example | exampleVi`), `options`, `hint`. `media` có thêm `media: 'audio' | 'image'`. Label hiển thị: `Biểu thức`, `Cách đọc`, `Furigana`, `Nghĩa (VI)`, `Ví dụ (JP)`, `Dịch ví dụ`, `Câu cloze`, `Cụm từ`, `IPA`, `Ngữ cảnh`, `Ví dụ`, `Đoạn hội thoại`, `Cách nói khác`, `Tag`; field chọn dùng label tiếng Việt/giữ nguyên tên kỹ thuật như `JLPT`, `CEFR`, `Register`.

| Note type | Field bắt buộc | Field tìm kiếm | Field khác |
|---|---|---|---|
| Japanese Phrase | `expression`, `reading`, `meaning` | `expression`, `reading`, `meaning` | `furigana`, `example`, `exampleVi`, `cloze`, `audio`, `image`, `pitch`, `jlpt`, `politeness` |
| English Phrase | `phrase`, `meaning` | `phrase`, `ipa`, `meaning` | `ipa`, `context`, `register`, `example`, `exampleVi`, `dialogue`, `alternatives`, `cloze`, `audio`, `image`, `cefr` |

Template seed (thứ tự này là `template_idx`; chỉ append, không reorder):

| Deck | Template | Điều kiện (`requires`) |
|---|---|---|
| ja | Nhật → Việt | `expression`, `meaning` |
| ja | Việt → Nhật | `expression`, `meaning` |
| ja | Nghe → Hiểu | `audio`, `expression`, `meaning` |
| ja | Cloze | `cloze` |
| en | Anh → Việt | `phrase`, `meaning` |
| en | Việt → Anh | `phrase`, `meaning` |
| en | Nghe → Hiểu | `audio`, `phrase`, `meaning` |
| en | Tình huống → Phản hồi | `dialogue` |
| en | Cloze | `cloze` |

`templates_json` giữ `key`, `name`, `requires`, `front`, `back` (chuỗi `{{field}}`) để slice STUDY dùng lại. Card mới có `state = 0`, `due = now`, `reps = 0`, `lapses = 0`, các cột FSRS để trống.

## UI rules
- `NotesView` cần một deck: nếu `currentDeckIdAtom` trống thì chọn deck đầu tiên; chưa có deck nào thì `EmptyState` dẫn về Bộ thẻ.
- Header: eyebrow `thư viện`, h1 `Ghi chú`, meta `{tên deck} · {n} ghi chú`; actions gồm select chọn deck và nút `Thêm ghi chú`.
- Toolbar: search `aria-label="Tìm ghi chú"`, select `Trạng thái` (`Tất cả`, `Mới`, `Đang học`, `Ôn tập`, `Học lại`), hàng tag là button `aria-pressed` (bấm lại để bỏ lọc), nút thêm.
- Bảng theo COMPONENTS §13: table thật >1120; ≤1120 hàng thành card 2 cột; 390 một cột, target 44px. Hàng không phải control; chỉ nút Sửa/Xoá bên trong, mỗi nút có `aria-label` kèm biểu thức.
- Empty: chưa có note → `Chưa có ghi chú.` + `Thêm một thẻ mới.`; có filter → `Không có ghi chú nào khớp.`.
- Copy/aria cố định để test ổn định: dialog `Ghi chú mới` / `Sửa ghi chú`; nút lưu `Thêm ghi chú` / `Lưu ghi chú`; select deck `Chọn bộ thẻ`; select lọc `Trạng thái`; tag filter có accessible name `Lọc theo tag {tag}`; hàng có `Sửa {biểu thức}` và `Xoá {biểu thức}`.
- `NoteDialog` mount mới mỗi lần mở, `<dialog>.showModal`, focus field đầu tiên, Esc đóng, lỗi required inline, nút `Huỷ` / `Thêm ghi chú` hoặc `Lưu ghi chú`. Field render đúng thứ tự note type; tag input ở cuối.
- Gợi ý furigana: nút `Gợi ý cách đọc` chỉ ở field `kind: furigana`, disabled khi field đã có nội dung hoặc đang tải. Lần đầu hiện `Đang tải từ điển…`; lỗi hiện hint, không xoá nội dung người dùng.
- Media: audio có `Ghi âm` / `Dừng`, `Chọn file`, `Nghe lại`, `Xoá`; ảnh có `Chọn ảnh` (input file), preview với alt `Minh hoạ cho {biểu thức}`. Từ chối quyền micro → lỗi inline, không fallback.
- Phím `/` focus search khi đang ở view Ghi chú và focus không nằm trong input/textarea/select.
- Copy tiếng Việt theo DESIGN §9; dùng token trong `theme.ts`, không hex; 390px không tràn.

## Code style
- Theo pattern deck: typed union RPC, lỗi trả object và hiện inline, transaction cho mọi write, transient props cho styled-components.
- Pure logic ở `src/lib/notes.ts`, không import React hay styled-components để `node --test` chạy được; import nội bộ dùng đuôi `.ts`.
- Không `any`; `unknown` chỉ ở biên JSON rồi validate thành kiểu field.
- Không đặt blob vào Jotai; component tạo object URL và revoke khi unmount/đổi media.

## Test plan
- `npm run build` — typecheck + bundle worker/client; `vite build` không kéo kuromoji vào chunk chính.
- `npm run test:unit` — `node --test src/lib/*.test.ts`: chuẩn hoá search (hoa thường, dấu câu, full-width), tag, `autoCloze`, template applicability, note status, merge field giữ key lạ, parse furigana.
- `bash scripts/check-notes-schema.sh` — chạy `schema.sql` + `notes.sql` hai lần trên `sqlite3`: version 2, đúng 9 template (4 ja + 5 en), unique index chặn card trùng, xoá note xoá card, xoá deck xoá note.
- `npm run test:e2e -- --grep "notes"`:
  - `notes: add and reload` — tạo deck ja, thêm note có ví dụ chứa biểu thức; thấy ruby, cloze tự sinh, card mới trong stats deck, reload còn.
  - `notes: search and filter` — hai note khác tag; tìm không phân biệt hoa thường/dấu câu, lọc tag, lọc trạng thái, empty theo filter.
  - `notes: edit and delete` — sửa nghĩa → reload; xoá có confirm; stats deck về 0.
  - `notes: language guard` — sửa deck ja có note sang en bị chặn, lỗi inline, ngôn ngữ không đổi.
  - `notes: reading suggestion` — bấm gợi ý, field khớp `/\[.+\]/`, sửa tay được; timeout đủ cho lần tải từ điển đầu.
  - `notes: media` — đính kèm một PNG nhỏ, preview hiện, reload còn; xoá note không còn media.
- Manual: ghi âm bằng micro thật (cho phép/quyền bị từ chối), 390×844 và 320×720, `/` focus, Esc trả focus, không console error ngoài case cố ý.
- `bash scripts/check-docs.sh docs/PROJECT.md docs/GIT.md docs/specs/notes-management.md docs/tasks/notes-management.md`.

## Risk
- Kuromoji kéo theo từ điển ~15–20 MB và đường dẫn asset trong Vite dễ vỡ. Giảm thiểu: copy vào `public/kuromoji/`, lazy import, e2e có timeout riêng, luôn còn nhập tay.
- `MediaRecorder` cho codec khác nhau giữa Chrome/Safari; slice này lưu nguyên MIME. Nếu Safari không phát lại bản ghi của Chrome thì MEDIA phải chuyển mã.
- Card sync là chỗ dễ mất lịch FSRS nhất. Giảm thiểu: unique index, chỉ xoá card chưa ôn, unit test cho tập template, và không đụng cột FSRS khi sửa note.
- Lọc client 10.000 note có thể vượt 200 ms trên máy yếu; đo trước khi tối ưu, chỉ chuyển vào worker khi cần.
- Ghi âm trong Playwright cần fake device; e2e chỉ phủ ảnh, ghi âm kiểm tra tay.

## Acceptance criteria
- [ ] `npm run build`, `npm run test:unit`, `npm run test:e2e` và `bash scripts/check-notes-schema.sh` xanh.
- [ ] NOTE-1: thêm, sửa, xoá note trong deck; xoá có confirm; reload giữ dữ liệu; danh sách và stats cập nhật ngay.
- [ ] NOTE-2: tìm theo biểu thức, cách đọc, nghĩa, tag; không phân biệt hoa thường; bỏ qua dấu câu và khoảng trắng.
- [ ] NOTE-3: lọc theo một tag và theo trạng thái; tag filter dùng `aria-pressed`; trạng thái suy ra từ card.
- [ ] NOTE-4: `漢字[よみ]` render `<ruby>` ở bảng và dialog; text thường không bị đổi.
- [ ] NOTE-5: cloze trống + câu ví dụ chứa biểu thức → tự sinh `{{c1::...}}`; cloze người dùng nhập hoặc không khớp thì giữ nguyên.
- [ ] NOTE-6: hai note type seed đúng field bắt buộc; field lưu JSON; thêm ngôn ngữ mới không cần đổi schema.
- [ ] NOTE-7: mỗi note sinh card theo template thoả `requires`; card trùng bị chặn; sửa note không reset card đã ôn.
- [ ] NOTE-8: gợi ý cách đọc chạy offline sau lần tải đầu, người dùng sửa được, lỗi không chặn nhập tay.
- [ ] NOTE-9: đính kèm audio/hình ảnh, xem lại sau reload, xoá note/deck dọn media; quá giới hạn hoặc từ chối quyền hiện lỗi rõ.
- [ ] Đổi ngôn ngữ deck đã có ghi chú bị chặn với lỗi inline.
- [ ] 390px và 320px không tràn; target ≥44px; bàn phím dùng được; `/` focus search; không console error ở luồng thường.

## Out of scope
- Phiên học, FSRS scheduling, chấm điểm, `review_logs`, phát âm Web Speech (STUDY, SRS). Slice này chỉ tạo card `new`.
- Chuyển Opus/WebP/AVIF, nén, đo dung lượng cuối, dọn media định kỳ (MEDIA-1/2/3) — chỉ có hạn mức tạm và dọn media của note/deck bị xoá.
- UI sửa note type/template, nhiều note type cho một deck, `c2`/nhiều cloze, HTML/rich text, furigana lồng nhau.
- Import CSV/`.apkg`/JSON, export, backup, sync, PWA, Tauri, JMdict (DATA, SYNC, PWA, DESK, DICT).
- Bulk edit/delete, sắp xếp cột, phân trang hoặc virtualization; chỉ thêm nếu đo 10.000 note vượt ngân sách.
- Ghi âm so sánh phát âm và câu hỏi media cap cuối cùng (PRD §6).
