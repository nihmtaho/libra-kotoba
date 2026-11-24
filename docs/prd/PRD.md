# PRD: Kotoba Deck Studio

| | |
|---|---|
| **Sản phẩm** | Kotoba: web app quản lý deck học ngôn ngữ giao tiếp |
| **Nền tảng** | PWA local-only (cài được trên desktop và mobile), có bản desktop qua Tauri |
| **Ngôn ngữ học** | Tiếng Nhật, tiếng Anh (mở rộng được) |
| **Ngôn ngữ giao diện** | Tiếng Việt |
| **Trạng thái** | Draft v1.1 · 23/11/2026 (thêm hệ thống component và quản lý state) |
| **Tham chiếu** | Mockup `kotoba_deck/index.html` |

---

## 1. Tổng quan

### 1.1 Vấn đề
Các app flashcard hiện có (Anki, Quizlet) mạnh về ghi nhớ từ đơn lẻ nhưng yếu ở **giao tiếp**: ít ngữ cảnh, không phân biệt sắc thái lịch sự hay thân mật, luyện gõ tiếng Nhật bất tiện, và phần lớn cần tài khoản hoặc cloud.

### 1.2 Giải pháp
Một app học thẻ lấy **câu và tình huống giao tiếp** làm trung tâm, có nhiều chế độ luyện (lật thẻ, gõ theo ô ký tự, cloze), lịch ôn FSRS, và **toàn bộ dữ liệu nằm trên máy người dùng**.

### 1.3 Mục tiêu
- Người dùng tạo và quản lý deck, note cho tiếng Nhật và tiếng Anh mà không cần tài khoản hay mạng.
- Luyện cả bốn kỹ năng nhớ: nhận diện, nhớ lại, viết (gõ), dùng trong câu (cloze).
- Dữ liệu bền vững: không mất khi trình duyệt dọn dẹp, backup và khôi phục dễ dàng.

### 1.4 Chỉ số thành công
| Chỉ số | Mục tiêu |
|---|---|
| Thời gian từ mở app đến thẻ đầu tiên | < 2 giây (đã cache) |
| Chạy offline hoàn toàn sau lần tải đầu | 100% tính năng học và quản lý |
| Tỉ lệ nhớ (retention) đo bằng FSRS | ≥ 85% với cấu hình mặc định |
| Mất dữ liệu ngoài ý muốn | 0 trường hợp |

### 1.5 Người dùng mục tiêu
- **Người tự học** tiếng Nhật (N5–N2) hoặc tiếng Anh giao tiếp, muốn tự soạn deck.
- **Người đi làm** cần câu giao tiếp công sở (họp, email).
- Người coi trọng quyền riêng tư, không muốn dữ liệu học lên cloud.

---

## 2. Phạm vi tính năng

Tất cả tính năng dưới đây thuộc phạm vi sản phẩm. Mỗi yêu cầu có mã để tham chiếu khi code và test.

### 2.1 Quản lý Deck (DECK)

| Mã | Yêu cầu |
|---|---|
| DECK-1 | Tạo deck với tên, ngôn ngữ (`ja` / `en`), ký hiệu (1–2 ký tự), mô tả. |
| DECK-2 | Sửa và xoá deck. Xoá deck phải xác nhận và xoá kèm toàn bộ notes, cards, review logs, media không còn dùng. |
| DECK-3 | Danh sách deck hiển thị: số thẻ **mới**, số thẻ **đến hạn hôm nay**, **tổng notes**. |
| DECK-4 | Mỗi deck có nút vào học nhanh: Flashcard, Gõ từ, Cloze. |
| DECK-5 | Deck con: một deck có thể nằm trong deck cha (`parent_id`). Số liệu của deck cha gồm cả deck con. Học deck cha thì học gộp các deck con. |

**Tiêu chí chấp nhận**
- Số liệu ở DECK-3 cập nhật ngay sau mỗi lượt ôn, không cần tải lại trang.
- Xoá deck cha thì hỏi: xoá luôn deck con, hay chuyển deck con lên cấp trên.

### 2.2 Quản lý Notes (NOTE)

| Mã | Yêu cầu |
|---|---|
| NOTE-1 | Thêm, sửa, xoá note trong deck. |
| NOTE-2 | Tìm kiếm theo biểu thức, cách đọc, nghĩa, tag (không phân biệt hoa thường, bỏ qua dấu câu). |
| NOTE-3 | Lọc theo tag và theo trạng thái (new / learning / review / relearning). |
| NOTE-4 | Furigana theo cú pháp Anki `漢字[よみ]`, hiển thị dạng `<ruby>`. |
| NOTE-5 | Tự sinh câu cloze: nếu trường Cloze trống và câu ví dụ chứa biểu thức, tự bọc biểu thức bằng `{{c1::...}}`. |
| NOTE-6 | **Note type** theo ngôn ngữ: mỗi note type định nghĩa danh sách field và các template thẻ. Fields lưu dạng JSON để thêm ngôn ngữ mới không cần đổi schema. |
| NOTE-7 | Một note sinh ra nhiều card theo template (ví dụ: Nhật→Việt, Việt→Nhật, Nghe→Hiểu, Tình huống→Phản hồi). |
| NOTE-8 | Furigana tự động: gợi ý cách đọc kana cho kanji bằng kuromoji/kuroshiro (offline), người dùng sửa được. |
| NOTE-9 | Đính kèm audio và hình ảnh cho note (ghi âm trực tiếp hoặc chọn file). |

**Fields mặc định: tiếng Nhật**

| Field | Bắt buộc | Ghi chú |
|---|---|---|
| Expression | ✅ | 漢字 / かな |
| Reading | ✅ | Hiragana, dùng cho chế độ gõ |
| Furigana | | `準備[じゅんび]` |
| Meaning (VI) | ✅ | Nghĩa tự nhiên, không dịch từng chữ |
| Example (JP) | | |
| Example (VI) | | |
| Cloze | | `{{c1::...}}` |
| Audio | | Opus |
| Pitch accent | | Ví dụ: `0` (heiban), `1` (atamadaka) |
| JLPT level | | N5–N1 |
| Politeness | | 丁寧語 / 普通 / タメ口 |
| Tags | | |

**Fields mặc định: tiếng Anh**

| Field | Bắt buộc | Ghi chú |
|---|---|---|
| Phrase | ✅ | |
| IPA | | |
| Meaning (VI) | ✅ | |
| Context | | Dùng khi nào, với ai |
| Register | | formal / neutral / casual / slang |
| Example | | |
| Example (VI) | | |
| Example dialogue | | 2–3 lượt thoại |
| Alternatives | | Cách nói tương đương |
| Cloze | | |
| Audio | | |
| CEFR level | | A1–C2 |
| Tags | | |

### 2.3 Chế độ học (STUDY)

#### Flashcard
| Mã | Yêu cầu |
|---|---|
| STUDY-1 | Thẻ lật (animation 3D), chạm hoặc nhấn Space để lật. |
| STUDY-2 | Hai chiều: Ngôn ngữ đích → Việt, Việt → Ngôn ngữ đích. |
| STUDY-3 | Chấm 4 mức Again / Hard / Good / Easy (phím 1–4). Mỗi nút hiện khoảng thời gian đến lần ôn tiếp theo do FSRS tính. |
| STUDY-4 | Mặt sau hiện câu ví dụ, bản dịch, nút nghe phát âm. |

#### Gõ từ: chế độ Ô ký tự
| Mã | Yêu cầu |
|---|---|
| STUDY-5 | Hiện nghĩa và câu ví dụ tiếng Việt; số ô bằng số ký tự trong cách đọc (ví dụ じゅんび có 4 ô). |
| STUDY-6 | Người dùng gõ romaji; app chuyển sang hiragana theo thời gian thực (wanakana) và điền vào từng ô. |
| STUDY-7 | Mỗi ô hiển thị: **khớp** (xanh), **không khớp** (đỏ, rung), **đang gõ** (hiện romaji dở dang), **trống**. |
| STUDY-8 | Quy tắc IME: âm ghép (`kya`, `sha`), phụ âm đôi thành っ, `nn` / `n'` / `n` cuối từ thành ん, `-` thành ー. Gõ kana trực tiếp bằng IME cũng được chấm. |
| STUDY-9 | Tự hoàn thành khi mọi ô đều khớp. Nhấn Enter khi còn sai thì hiện đáp án đúng dưới từng ô sai. |
| STUDY-10 | Gợi ý: mỗi lần nhấn mở mờ một ô tiếp theo. Dùng gợi ý thì lượt đó tối đa được tính là Hard. |
| STUDY-11 | Tiếng Anh: mỗi chữ cái là một ô, dấu cách và dấu câu điền sẵn, so sánh không phân biệt hoa thường. |

#### Gõ từ: chế độ Tự do
| Mã | Yêu cầu |
|---|---|
| STUDY-12 | Gõ cả biểu thức vào một ô; chấp nhận kana hoặc kanji; sau khi kiểm tra, tô màu từng ký tự đúng và sai. |
| STUDY-13 | Không làm gián đoạn bộ gõ IME: Enter khi đang chọn chữ (`isComposing`) không được tính là nộp bài. |

#### Cloze
| Mã | Yêu cầu |
|---|---|
| STUDY-14 | Hiện câu có chỗ trống `{{c1::...}}` cùng bản dịch tiếng Việt. |
| STUDY-15 | Chế độ **Tự gõ**: chấp nhận đáp án dạng kanji hoặc kana. |
| STUDY-16 | Chế độ **Trắc nghiệm**: 4 lựa chọn, phương án nhiễu lấy từ đáp án cloze của các note khác trong cùng deck. |
| STUDY-17 | Nút nghe cả câu hoàn chỉnh. |

#### Tình huống → Phản hồi
| Mã | Yêu cầu |
|---|---|
| STUDY-18 | Hiện đoạn hội thoại (Example dialogue) bị khuyết một lượt; người dùng nói hoặc gõ lượt còn thiếu rồi tự chấm. |

#### Chung
| Mã | Yêu cầu |
|---|---|
| STUDY-19 | Thanh tiến độ, đếm số câu đúng, màn hình tổng kết khi hết phiên. |
| STUDY-20 | Phát âm bằng Web Speech API (`ja-JP`, `en-US`); ưu tiên audio của note nếu có. |
| STUDY-21 | Kết quả ở mọi chế độ đều ghi vào lịch ôn FSRS và `review_logs`. |

### 2.4 Lịch ôn tập (SRS)

| Mã | Yêu cầu |
|---|---|
| SRS-1 | Dùng thuật toán FSRS (thư viện `ts-fsrs`). |
| SRS-2 | Mỗi card lưu: `due`, `stability`, `difficulty`, `reps`, `lapses`, `state`, `last_review`. |
| SRS-3 | Giới hạn số thẻ mới và số lượt ôn mỗi ngày, cấu hình theo từng deck. |
| SRS-4 | Cấu hình retention mong muốn (mặc định 0.9). |
| SRS-5 | Quy đổi kết quả từ chế độ Gõ và Cloze sang mức chấm: đúng ngay = Good; đúng sau gợi ý = Hard; sai = Again. |

### 2.5 Dữ liệu và offline (DATA)

| Mã | Yêu cầu |
|---|---|
| DATA-1 | Database: **SQLite WASM** (`@sqlite.org/sqlite-wasm`) lưu trên **OPFS**, chạy trong Web Worker (VFS `opfs-sahpool` để không cần header COOP/COEP). |
| DATA-2 | Gọi `navigator.storage.persist()` khi khởi động; nếu bị từ chối thì cảnh báo người dùng và nhắc backup. |
| DATA-3 | Backup: xuất file `.db` hoặc JSON, nén bằng `CompressionStream("gzip")`. |
| DATA-4 | Restore: nhập file backup, xác nhận trước khi ghi đè. |
| DATA-5 | Import CSV (ánh xạ cột vào field), JSON, và `.apkg` của Anki. |
| DATA-6 | Export một deck ra CSV hoặc JSON để chia sẻ. |
| DATA-7 | Nhắc backup định kỳ (mặc định 7 ngày). |
| DATA-8 | Migration schema có đánh số phiên bản. |

### 2.6 PWA (PWA)

| Mã | Yêu cầu |
|---|---|
| PWA-1 | Có Web App Manifest (tên, icon, theme color, `display: standalone`). |
| PWA-2 | Service worker (vite-plugin-pwa / Workbox) cache toàn bộ app shell và chạy offline 100%. |
| PWA-3 | Báo khi có bản cập nhật mới, người dùng bấm để tải lại. |
| PWA-4 | Cài được trên Chrome, Edge, Safari (macOS/iOS), Android. |

### 2.7 Media (MEDIA)

| Mã | Yêu cầu |
|---|---|
| MEDIA-1 | Audio lưu dạng **Opus** (24–32 kbps, mono); tự chuyển đổi khi ghi âm hoặc import. |
| MEDIA-2 | Hình ảnh chuyển sang **WebP/AVIF**, giới hạn cạnh dài 1024 px. |
| MEDIA-3 | Lưu trong bảng `media`; dọn media không còn note nào dùng. |
| MEDIA-4 | Từ điển kuromoji nén sẵn bằng Brotli, chỉ tải khi người dùng dùng furigana tự động lần đầu. |

### 2.8 Thống kê (STATS)

| Mã | Yêu cầu |
|---|---|
| STATS-1 | Heatmap số lượt ôn theo ngày (12 tháng gần nhất). |
| STATS-2 | Tỉ lệ nhớ thực tế theo deck và theo khoảng thời gian. |
| STATS-3 | Dự báo số thẻ đến hạn trong 30 ngày tới. |
| STATS-4 | Chuỗi ngày học liên tiếp (streak). |

### 2.9 Đồng bộ (SYNC)

| Mã | Yêu cầu |
|---|---|
| SYNC-1 | Server sync tự host, viết bằng **Go**, build thành một file binary (chạy được trên NAS hoặc Raspberry Pi). |
| SYNC-2 | App vẫn là local-first: sync là tuỳ chọn, tắt mặc định. |
| SYNC-3 | Đồng bộ theo thay đổi (change log), giải quyết xung đột bằng `updated_at` (last-write-wins) cho note và gộp `review_logs`. |
| SYNC-4 | Phương án không cần server: sync qua file backup đặt trong iCloud Drive hoặc Google Drive. |

### 2.10 Bản desktop (DESKTOP)

| Mã | Yêu cầu |
|---|---|
| DESK-1 | Đóng gói bằng **Tauri** dùng lại toàn bộ code React. |
| DESK-2 | Trên desktop dùng file SQLite thật trên ổ đĩa thay cho OPFS. |
| DESK-3 | Lớp truy cập dữ liệu (repository) dùng chung interface cho cả hai môi trường. |

### 2.11 Từ điển tích hợp (DICT)

| Mã | Yêu cầu |
|---|---|
| DICT-1 | Tra từ JMdict offline khi tạo note (tự điền Reading, Meaning gợi ý). |
| DICT-2 | Đóng gói JMdict nén bằng **Zstandard kèm dictionary** để giảm dung lượng, giải nén bằng WASM. |
| DICT-3 | Từ điển là gói tải thêm, không nằm trong bản cài mặc định. |

---

## 3. Mô hình dữ liệu

```sql
CREATE TABLE decks (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  language TEXT NOT NULL,                 -- 'ja' | 'en'
  glyph TEXT,
  description TEXT,
  parent_id INTEGER REFERENCES decks(id),
  config_json TEXT,                       -- giới hạn thẻ mới/ngày, retention...
  created_at INTEGER, updated_at INTEGER
);

CREATE TABLE note_types (
  id INTEGER PRIMARY KEY,
  name TEXT,                              -- 'Japanese Phrase', 'English Phrase'
  language TEXT,
  fields_json TEXT,                       -- định nghĩa field
  templates_json TEXT                     -- các template thẻ
);

CREATE TABLE notes (
  id INTEGER PRIMARY KEY,
  deck_id INTEGER REFERENCES decks(id) ON DELETE CASCADE,
  note_type_id INTEGER REFERENCES note_types(id),
  fields_json TEXT NOT NULL,
  tags TEXT,
  created_at INTEGER, updated_at INTEGER
);

CREATE TABLE cards (
  id INTEGER PRIMARY KEY,
  note_id INTEGER REFERENCES notes(id) ON DELETE CASCADE,
  template_idx INTEGER,
  due INTEGER, stability REAL, difficulty REAL,
  reps INTEGER, lapses INTEGER,
  state INTEGER,                          -- 0 new, 1 learning, 2 review, 3 relearning
  last_review INTEGER
);
CREATE INDEX idx_cards_due ON cards(due);

CREATE TABLE review_logs (
  id INTEGER PRIMARY KEY,
  card_id INTEGER REFERENCES cards(id) ON DELETE CASCADE,
  mode TEXT,                              -- flash | type_cells | type_free | cloze | dialogue
  rating INTEGER,                         -- 1 Again … 4 Easy
  reviewed_at INTEGER, elapsed_ms INTEGER
);

CREATE TABLE media (
  id INTEGER PRIMARY KEY,
  filename TEXT, mime TEXT, data BLOB
);

CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT);   -- schema_version, last_backup_at...
```

---

## 4. Yêu cầu phi chức năng

| Hạng mục | Yêu cầu |
|---|---|
| Hiệu năng | Mở app (đã cache) < 2 giây; chuyển thẻ < 100 ms; tìm kiếm 10.000 notes < 200 ms. |
| Dung lượng | App shell < 1 MB (gzip); text 10.000 notes khoảng 3 MB. |
| Quyền riêng tư | Không gửi dữ liệu ra ngoài trừ khi người dùng bật sync. Không có analytics bên thứ ba. |
| Truy cập | Dùng được hoàn toàn bằng bàn phím; tương phản đạt WCAG AA. |
| Responsive | Desktop, tablet, mobile (≥ 360 px). |
| Trình duyệt | Chrome/Edge, Safari 17+, Firefox (bản mới nhất). |
| Độ bền dữ liệu | Ghi theo transaction; không mất dữ liệu khi tắt tab giữa chừng. |

---

## 5. Công nghệ

| Phần | Lựa chọn |
|---|---|
| Frontend | React + TypeScript + Vite |
| Styling và component | **styled-components** (tự xây component, không dùng thư viện UI bên thứ ba) |
| Quản lý state | **Jotai** |
| PWA | vite-plugin-pwa (Workbox) |
| Database | @sqlite.org/sqlite-wasm + OPFS (Web Worker) |
| SRS | ts-fsrs |
| Romaji → kana | wanakana |
| Furigana tự động | kuromoji + kuroshiro |
| Nén | Opus (audio), WebP/AVIF (hình), Brotli (file tĩnh), gzip (backup), Zstandard + dictionary (JMdict) |
| Sync server | Go |
| Desktop | Tauri |

### 5.1 Hệ thống component (UI)

App **tự xây toàn bộ component bằng styled-components**. Không dùng thư viện UI bên thứ ba (MUI, Chakra, Ant Design, shadcn/ui, Radix...).

| Mã | Yêu cầu |
|---|---|
| UI-1 | Dùng `styled-components` v6 với TypeScript; mọi style nằm cùng file với component. |
| UI-2 | **Design tokens** định nghĩa một lần trong `theme.ts` và cấp qua `ThemeProvider`: màu (`paper`, `card`, `ink`, `shu` (đỏ son), `ai` (xanh chàm), `matcha`, `line`...), font (serif cho chữ Nhật và tiêu đề, sans cho UI, mono cho ô gõ), bo góc, bóng, khoảng cách. Lấy từ biến CSS của mockup. |
| UI-3 | `createGlobalStyle` cho reset, nền giấy và font hệ thống. Không tải font từ bên ngoài, để app chạy offline. |
| UI-4 | Biến thể component dùng **transient props** (`$variant`, `$size`, `$state`) để prop không bị đẩy xuống DOM. |
| UI-5 | Component kế thừa bằng `styled(Base)` (ví dụ `PrimaryButton = styled(Button)`), không sao chép style. |
| UI-6 | Animation dùng `keyframes` của styled-components (lật thẻ, rung khi sai, pop khi đúng) và tôn trọng `prefers-reduced-motion`. |
| UI-7 | Component tương tác (Dialog, Select, Tabs, Toast) tự xử lý accessibility: focus trap, `aria-*`, điều hướng bằng bàn phím. Ưu tiên phần tử HTML gốc (`<dialog>`, `<select>`, `<button>`). |
| UI-8 | Thư mục `src/ui/` chứa component dùng chung; component riêng cho từng tính năng nằm trong thư mục tính năng đó. |

**Danh sách component dùng chung**

| Nhóm | Component |
|---|---|
| Cơ bản | `Button` (primary / outline / ghost / danger), `IconButton`, `Input`, `TextArea`, `Select`, `Tag`, `Badge`, `Pill` |
| Bố cục | `AppShell`, `Rail` (thanh điều hướng), `PageHeader`, `Stack`, `Grid`, `Card` |
| Phản hồi | `Dialog`, `ConfirmDialog`, `Toast`, `ProgressBar`, `EmptyState` |
| Học | `DeckCard`, `FlipCard`, `GradeBar` (4 nút chấm), `CharCells` (ô ký tự), `ClozeLine`, `ChoiceGrid`, `ModeToggle`, `Ruby` (furigana), `SpeakButton` |
| Dữ liệu | `NotesTable`, `SearchBar`, `TagFilter`, `Heatmap` |

### 5.2 Quản lý state

Dùng **Jotai** (state dạng atom). **SQLite là nguồn dữ liệu gốc**; atom chỉ giữ state giao diện, phiên học và bản cache của kết quả truy vấn.

| Mã | Yêu cầu |
|---|---|
| STATE-1 | Chia atom theo tính năng: `src/state/decks.ts`, `notes.ts`, `study.ts`, `settings.ts`. |
| STATE-2 | **State giao diện**: `currentDeckIdAtom`, `viewAtom`, `searchQueryAtom`, `tagFilterAtom`, `flashDirectionAtom`, `typeModeAtom` (`cells` / `free`), `clozeModeAtom` (`type` / `choice`). |
| STATE-3 | **Dữ liệu từ DB**: async atom gọi repository (Web Worker chứa SQLite). Ví dụ `decksAtom`, `deckStatsAtomFamily(deckId)`, `notesAtomFamily(deckId)`. Dùng `loadable` hoặc `<Suspense>` để hiện trạng thái đang tải. |
| STATE-4 | **Làm mới sau khi ghi**: mỗi thao tác ghi (thêm/sửa/xoá note, chấm thẻ) là một write atom; sau khi ghi thì tăng `dbVersionAtom` để các atom đọc liên quan tự truy vấn lại. |
| STATE-5 | **Phiên học**: `sessionAtom` giữ hàng đợi thẻ, vị trí hiện tại, số câu đúng, phase (`ask` / `show`), số gợi ý đã dùng. Atom dẫn xuất: `currentCardAtom`, `progressAtom`. |
| STATE-6 | **Cài đặt người dùng** (retention, giới hạn thẻ/ngày, giọng đọc, lần backup cuối) dùng `atomWithStorage`, đồng thời ghi vào bảng `meta` để được backup cùng dữ liệu. |
| STATE-7 | Không đặt dữ liệu lớn (blob audio/hình) vào atom; atom chỉ giữ `mediaId`, component tự tạo object URL khi cần và thu hồi khi unmount. |
| STATE-8 | Bật Jotai DevTools ở môi trường dev. |

---

## 6. Câu hỏi còn mở

1. Thứ tự ưu tiên khi làm: PRD này chưa chia giai đoạn. Nên chốt thứ tự trước khi bắt đầu code.
2. Có cần ghi âm giọng người dùng để so sánh phát âm không?
3. Import `.apkg`: hỗ trợ đầy đủ note type của Anki, hay chỉ các field cơ bản?
4. Sync: chọn server Go tự host hay sync qua file trên iCloud/Drive làm phương án chính?
5. Giới hạn kích thước media mỗi deck?
