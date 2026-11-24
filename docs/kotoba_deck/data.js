// Dữ liệu mẫu. Furigana dùng cú pháp kiểu Anki: 漢字[かんじ]
// Cloze dùng cú pháp {{c1::đáp án}}
window.SEED = {
  decks: [
    { id: 1, name: "Nhật · Giao tiếp hằng ngày", lang: "ja", glyph: "日", desc: "Câu chào, nhờ vả, xin lỗi" },
    { id: 2, name: "Nhật · JLPT N4 từ vựng", lang: "ja", glyph: "語", desc: "Từ vựng N4 kèm ví dụ" },
    { id: 3, name: "English · Small talk", lang: "en", glyph: "En", desc: "Mở đầu và duy trì hội thoại" },
    { id: 4, name: "English · Workplace", lang: "en", glyph: "✉", desc: "Họp, email, phản hồi" }
  ],
  notes: [
    { id: 1, deck: 1, expr: "お願いします", furi: "お願[ねが]いします", reading: "おねがいします", meaning: "Làm ơn / Nhờ bạn", ex: "コーヒーを一つお願いします。", exVi: "Cho tôi một ly cà phê.", cloze: "コーヒーを一つ{{c1::お願いします}}。", tags: ["lịch sự", "nhà hàng"], state: "review", due: 0 },
    { id: 2, deck: 1, expr: "すみません", furi: "すみません", reading: "すみません", meaning: "Xin lỗi / Cho hỏi", ex: "すみません、駅はどこですか。", exVi: "Xin lỗi, nhà ga ở đâu ạ?", cloze: "{{c1::すみません}}、駅はどこですか。", tags: ["lịch sự"], state: "new", due: 0 },
    { id: 3, deck: 1, expr: "大丈夫", furi: "大丈夫[だいじょうぶ]", reading: "だいじょうぶ", meaning: "Không sao / Ổn", ex: "大丈夫ですか。", exVi: "Bạn có sao không?", cloze: "{{c1::大丈夫}}ですか。", tags: ["thân mật"], state: "review", due: 0 },
    { id: 4, deck: 1, expr: "よろしく", furi: "よろしく", reading: "よろしく", meaning: "Rất mong được giúp đỡ", ex: "これからよろしくお願いします。", exVi: "Từ giờ mong được bạn giúp đỡ.", cloze: "これから{{c1::よろしく}}お願いします。", tags: ["chào hỏi"], state: "new", due: 0 },
    { id: 5, deck: 1, expr: "いただきます", furi: "いただきます", reading: "いただきます", meaning: "Mời mọi người (trước khi ăn)", ex: "では、いただきます。", exVi: "Vậy thì, mời cả nhà.", cloze: "では、{{c1::いただきます}}。", tags: ["bữa ăn"], state: "learning", due: 0 },
    { id: 6, deck: 2, expr: "準備", furi: "準備[じゅんび]", reading: "じゅんび", meaning: "Chuẩn bị", ex: "旅行の準備をします。", exVi: "Tôi chuẩn bị cho chuyến du lịch.", cloze: "旅行の{{c1::準備}}をします。", tags: ["N4", "danh từ"], state: "new", due: 0 },
    { id: 7, deck: 2, expr: "経験", furi: "経験[けいけん]", reading: "けいけん", meaning: "Kinh nghiệm", ex: "日本で働いた経験があります。", exVi: "Tôi có kinh nghiệm làm việc ở Nhật.", cloze: "日本で働いた{{c1::経験}}があります。", tags: ["N4", "danh từ"], state: "review", due: 0 },
    { id: 8, deck: 2, expr: "急ぐ", furi: "急[いそ]ぐ", reading: "いそぐ", meaning: "Vội, gấp", ex: "時間がないから急ぎましょう。", exVi: "Không còn thời gian, nhanh lên nào.", cloze: "時間がないから{{c1::急ぎ}}ましょう。", tags: ["N4", "động từ"], state: "new", due: 0 },
    { id: 9, deck: 3, expr: "How's it going?", furi: "", reading: "/haʊz ɪt ˈɡoʊɪŋ/", meaning: "Dạo này sao rồi?", ex: "Hey Sam, how's it going?", exVi: "Chào Sam, dạo này sao rồi?", cloze: "Hey Sam, how's it {{c1::going}}?", tags: ["thân mật", "chào hỏi"], state: "review", due: 0 },
    { id: 10, deck: 3, expr: "I didn't catch that", furi: "", reading: "/aɪ ˈdɪdnt kætʃ ðæt/", meaning: "Tôi nghe chưa rõ", ex: "Sorry, I didn't catch that. Could you repeat?", exVi: "Xin lỗi, tôi nghe chưa rõ. Bạn nhắc lại được không?", cloze: "Sorry, I didn't {{c1::catch}} that.", tags: ["hỏi lại"], state: "new", due: 0 },
    { id: 11, deck: 3, expr: "What do you do?", furi: "", reading: "/wʌt də ju duː/", meaning: "Bạn làm nghề gì?", ex: "So, what do you do for a living?", exVi: "Vậy bạn làm nghề gì?", cloze: "So, what do you do for a {{c1::living}}?", tags: ["small talk"], state: "learning", due: 0 },
    { id: 12, deck: 4, expr: "Let's circle back", furi: "", reading: "/lɛts ˈsɜːrkəl bæk/", meaning: "Mình bàn lại sau nhé", ex: "Let's circle back on this next week.", exVi: "Tuần sau mình bàn lại chuyện này nhé.", cloze: "Let's {{c1::circle back}} on this next week.", tags: ["họp"], state: "new", due: 0 },
    { id: 13, deck: 4, expr: "Just to clarify", furi: "", reading: "/dʒʌst tə ˈklærɪfaɪ/", meaning: "Để làm rõ một chút", ex: "Just to clarify, the deadline is Friday?", exVi: "Để làm rõ, hạn chót là thứ Sáu đúng không?", cloze: "Just to {{c1::clarify}}, the deadline is Friday?", tags: ["họp", "email"], state: "review", due: 0 }
  ]
};
