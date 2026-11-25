-- Migration 2: note types, note/card indexes and schema version 2.
-- Idempotent: safe to run again after the version row is already 2.

INSERT INTO note_types (id, name, language, fields_json, templates_json)
VALUES (
  1,
  'Japanese Phrase',
  'ja',
  '[{"key":"expression","label":"Biểu thức","kind":"text","required":true,"searchable":true,"role":"primary","hint":"漢字 hoặc kana"},{"key":"reading","label":"Cách đọc","kind":"text","required":true,"searchable":true,"role":"reading","hint":"Hiragana, dùng cho chế độ gõ"},{"key":"furigana","label":"Furigana","kind":"furigana","hint":"漢字[よみ]"},{"key":"meaning","label":"Nghĩa (VI)","kind":"textarea","required":true,"searchable":true,"role":"meaning"},{"key":"example","label":"Ví dụ (JP)","kind":"textarea","role":"example"},{"key":"exampleVi","label":"Dịch ví dụ","kind":"textarea","role":"exampleVi"},{"key":"cloze","label":"Câu cloze","kind":"text","hint":"Bọc phần cần ẩn bằng {{c1::...}}"},{"key":"audio","label":"Audio","kind":"media","media":"audio"},{"key":"image","label":"Hình ảnh","kind":"media","media":"image"},{"key":"pitch","label":"Pitch accent","kind":"text","hint":"Ví dụ: 0 (heiban), 1 (atamadaka)"},{"key":"jlpt","label":"JLPT","kind":"select","options":["N5","N4","N3","N2","N1"]},{"key":"politeness","label":"Phép lịch sự","kind":"select","options":["丁寧語","普通","タメ口"]}]',
  '[{"key":"ja-recognition","name":"Nhật → Việt","requires":["expression","meaning"],"front":"{{expression}}","back":"{{reading}}\n{{meaning}}\n{{example}}"},{"key":"ja-recall","name":"Việt → Nhật","requires":["expression","meaning"],"front":"{{meaning}}","back":"{{expression}}\n{{reading}}"},{"key":"ja-listening","name":"Nghe → Hiểu","requires":["audio","expression","meaning"],"front":"{{audio}}","back":"{{expression}}\n{{meaning}}"},{"key":"ja-cloze","name":"Cloze","requires":["cloze"],"front":"{{cloze}}","back":"{{expression}}"}]'
)
ON CONFLICT(id) DO NOTHING;

INSERT INTO note_types (id, name, language, fields_json, templates_json)
VALUES (
  2,
  'English Phrase',
  'en',
  '[{"key":"phrase","label":"Cụm từ","kind":"text","required":true,"searchable":true,"role":"primary"},{"key":"ipa","label":"IPA","kind":"text","searchable":true,"role":"reading"},{"key":"meaning","label":"Nghĩa (VI)","kind":"textarea","required":true,"searchable":true,"role":"meaning"},{"key":"context","label":"Ngữ cảnh","kind":"textarea","hint":"Dùng khi nào, với ai"},{"key":"register","label":"Register","kind":"select","options":["formal","neutral","casual","slang"]},{"key":"example","label":"Ví dụ","kind":"textarea","role":"example"},{"key":"exampleVi","label":"Dịch ví dụ","kind":"textarea","role":"exampleVi"},{"key":"dialogue","label":"Đoạn hội thoại","kind":"textarea","hint":"2–3 lượt thoại"},{"key":"alternatives","label":"Cách nói khác","kind":"textarea"},{"key":"cloze","label":"Câu cloze","kind":"text","hint":"Bọc phần cần ẩn bằng {{c1::...}}"},{"key":"audio","label":"Audio","kind":"media","media":"audio"},{"key":"image","label":"Hình ảnh","kind":"media","media":"image"},{"key":"cefr","label":"CEFR","kind":"select","options":["A1","A2","B1","B2","C1","C2"]}]',
  '[{"key":"en-recognition","name":"Anh → Việt","requires":["phrase","meaning"],"front":"{{phrase}}","back":"{{ipa}}\n{{meaning}}\n{{example}}"},{"key":"en-recall","name":"Việt → Anh","requires":["phrase","meaning"],"front":"{{meaning}}","back":"{{phrase}}\n{{context}}"},{"key":"en-listening","name":"Nghe → Hiểu","requires":["audio","phrase","meaning"],"front":"{{audio}}","back":"{{phrase}}\n{{meaning}}"},{"key":"en-dialogue","name":"Tình huống → Phản hồi","requires":["dialogue"],"front":"{{dialogue}}","back":"{{phrase}}\n{{alternatives}}"},{"key":"en-cloze","name":"Cloze","requires":["cloze"],"front":"{{cloze}}","back":"{{phrase}}"}]'
)
ON CONFLICT(id) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_notes_deck ON notes(deck_id);
CREATE INDEX IF NOT EXISTS idx_cards_note ON cards(note_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_cards_note_template ON cards(note_id, template_idx);

INSERT INTO meta (key, value) VALUES ('schema_version', '2')
  ON CONFLICT(key) DO UPDATE SET value = '2';
