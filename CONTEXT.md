# CONTEXT.md — English Study App

Quick reference for Claude. Do not repeat what's already in CLAUDE.md.

---

## Tech Stack

Next.js 15 App Router · React 19 · TypeScript · Tailwind CSS · Jest (jsdom) · localStorage + JSON backup · Firebase (hosting only) · PWA (service worker in `public/sw.js`)

---

## Pages & Routes

| Route | File | Purpose |
|---|---|---|
| `/` | `src/app/page.tsx` | Generate & study flashcards; serves unseen words from the local word bank before calling AI, plus a "Tạo trước" job panel. The cards on screen are kept in `currentCards` (restored when the languages match, flip progress restarts at 0); saving a card logs a `vocabulary` activity. English only: "Bậc CEFR" (`Segmented`: Mọi bậc / A1–C2, remembered in `wordLevel`). A chosen level is sent to `/api/generate-words`, tagged on the new bank words, and only words of that level are served from the bank (`getUnseen`/`takeUnseen` with `level`); the cards show "chủ đề · Bậc X"; while "Mọi bậc" is chosen and the grammar roadmap has progress, a hint "Bạn đang học ngữ pháp bậc X" + chip "Học từ bậc X" (`roadmapLevel()`) picks that level; the "Tạo trước" panel (`WordBankPanel level`) pre-generates and counts words of that level. Changing level clears the cards like changing topic |
| `/history` | `src/app/history/page.tsx` | Browse saved words, filter by topic/mastery; mỗi từ hiện phiên âm (`reading`) + câu ví dụ, nút 🔊 đọc từ (`speakCode`, giọng `LANG_INFO[lang].voice`); từ có `level` hiện nhãn bậc (B2) cạnh "Cần tưới"; bộ lọc "Bậc" (Mọi bậc + các bậc đang có từ, ẩn khi không từ nào có bậc; xoá hết từ của bậc đang lọc thì về Mọi bậc); từ chưa có `reading` thì lần nghe đầu gọi `/api/pronounce` rồi lưu lại qua `updateLearnedWord` (en: `UK /…/ · US /…/` khi khác nhau) |
| `/activity` | `src/app/activity/page.tsx` | Completed learning sessions grouped by local date, with type, duration, and accuracy, plus the study-day count for the last 30 days (`countStudyDays`); shows "Đang tải…" until localStorage is read (never the empty state from server HTML) |
| `/review` | `src/app/review/page.tsx` | "Tưới vườn": spaced-repetition review of due words (passes `learned` to `Flashcard`) and, below them, due grammar sentence cards (`getDueSentenceCards`, `SentenceReviewCard`, section "Câu cần ôn", not filtered by language chips; both count in the same session and summary "Tổng số thẻ"; the keyboard hint shows only when there are word cards); records a learning session and shows a quality-count summary after the last card |
| `/stats` | `src/app/stats/page.tsx` | Learning analytics — 4 stat tiles (words, study days in 30 days via `countStudyDays`, mastery, today's study minutes), words-per-day chart, study-time chart, topic distribution, streak calendar, exam accuracy chart (weekly), weakness radar (by question type). Shows "Đang tải thống kê…" until localStorage is read, so server HTML never shows 0 words |
| `/diary` | `src/app/diary/page.tsx` | Daily learning journal — interactive 26-week heatmap, click a day to see words learned and study time in a slide-in drawer |
| `/grammar` | `src/app/grammar/page.tsx` | Grammar study page — desktop sidebar/mobile selector, static grammar rules, AI examples/exercises, user-generated grammar topics |
| `/import` | `src/app/import/page.tsx` | Bulk import words |
| `/settings` | `src/app/settings/page.tsx` | 4 tabs (`Segmented`): Mô hình AI · Giọng đọc · Dữ liệu · Hồ sơ. Mô hình AI is a list (one row per provider: model id, `role=switch` toggle, Test, "Dùng mô hình này trước") that fits phones |
| `/exam` | `src/app/exam/page.tsx` | Exam dashboard — chọn TOEIC/IELTS, level, drill/mock; `SkillGrove` ("Rừng kỹ năng"): one tree per part, height = % correct over all attempts (coral <60, sun <80, green), grey stump when not practised |
| `/exam/drill/[part]` | `src/app/exam/drill/[part]/page.tsx` | Luyện 1 part (TOEIC RC5/RC6/RC7/LC2/LC3/LC4; IELTS READ_P1/READ_P2/READ_P3, LISTEN_S1–S4; prompt từng part trong `lib/exam/prompts.ts`); records an exam session with part metadata and result totals |
| `/exam/mock` | `src/app/exam/mock/page.tsx` | Full mock test rút gọn với countdown timer; records an exam session with mock metadata and result totals |
| `/exam/mistakes` | `src/app/exam/mistakes/page.tsx` | Sổ lỗi exam: `getExamMistakes()` (unified, `source` `exam:*`), filter, resolve dùng chung với `/mistakes`, badge "sai N lần", drill lại; chạy `runMistakeMigration()` khi tải |
| `/translate` | `src/app/translate/page.tsx` | "Dịch": chọn cặp nguồn (có Tự nhận)/đích, nút ⇄, giới hạn 1.000 ký tự; **tự dịch khi ngừng gõ 1,5 s** (`AUTO_TRANSLATE_MS`; gói Groq miễn phí chỉ có 100 lượt/ngày, 8.000 token/phút, hết thì rơi sang opencode chậm hơn ~3 lần) và 0,3 s sau khi đổi ngôn ngữ của câu đã dịch (`CHANGE_LANGUAGE_MS`): bản mới huỷ bản đang dịch, không gửi lại câu + cặp vừa gửi, không cuộn trang, câu gõ tiếp thay mục lịch sử của chính nó (cùng `id`), xoá hết chữ thì xoá kết quả; nút "Dịch" dịch ngay; ⇄ đưa bản dịch đang hiện vào ô nhập; dịch trước sắc thái **lịch sự** (~2 s), nút "Xem thêm sắc thái" gọi lại không `tone` để có đủ 3 thẻ (cũng hiện khi mở lại mục lịch sử chỉ có 1 thẻ), 🔊, ⧉, "Gieo vào vườn" (đích tiếng Việt: "Gieo từ gốc"), lịch sử 20 mục; gợi ý từ khi gõ (chip dưới ô nhập, `lib/word-suggest.ts`); 🎙 nói thay gõ (`MicButton`), 📷 dịch ảnh (`PhotoTranslate`, chỉ khi có Gemini), link "Hội thoại hai chiều". Mở từ menu Chia sẻ của điện thoại (`share_target` trong `manifest.ts`, GET `?title&text&url`): `sharedText` lấy `text` (bỏ link) hoặc `title`, điền ô nhập, tự dịch với cặp đã lưu rồi xoá query. Tự nhận ra câu đã là ngôn ngữ đích (server trả 400 kèm `detected`) → tự đổi đích sang `vi` (hoặc `en` nếu câu là tiếng Việt), lưu cặp mới và dịch lại |
| `/lookup` | `src/app/lookup/page.tsx` | "Tra từ" (menu, sau Dịch): chọn chế độ IELTS / TOEIC / Giao tiếp (`Segmented`, nhớ ở `lookupMode`), gõ từ (≤60 ký tự) → `/api/lookup`. Hiện từ, loại từ, CEFR, IPA 🇬🇧/🇺🇸 kèm 🔊 (giọng en-GB/en-US), nghĩa tiếng Việt, "Cách dùng" theo từng ngữ cảnh của chế độ (ghi chú + câu ví dụ có 🔊 + dịch), họ từ (TOEIC), cụm hay đi kèm, lỗi hay gặp, từ gần nghĩa (bấm để tra tiếp). "Gieo vào vườn" lưu `LearnedWord` (topic IELTS/TOEIC/Daily Communication, ví dụ đầu, IPA UK vào `reading`, bậc CEFR vào `level` khi `isCefrLevel`). Đổi chế độ khi đang xem → tra lại cùng từ. Kết quả lưu trong `lookupHistory`, tra lại không gọi AI; chip "Đã tra gần đây". `logActivity("vocabulary", "lookup")` |
| `/translate/phrases` | `src/app/translate/phrases/page.tsx` | "Sổ câu du lịch": 48 câu dựng sẵn (`lib/travel-phrases.ts`, 6 chủ đề × 8: Chào hỏi, Đi lại, Ăn uống, Khách sạn, Mua sắm, Khẩn cấp), không gọi AI nên dùng offline; `Segmented` chọn en/zh/ja/ko (mặc định là đích dịch lần cuối nếu thuộc 4 ngôn ngữ này), mỗi câu có tiếng Việt, câu đích, cách đọc (pinyin / romaji / romanization), 🔊 `speakCode`; chạm câu → phủ toàn màn hình chữ lớn để đưa người đối diện xem, chạm để đóng. Trang `/translate` có link tới đây |
| `/translate/conversation` | `src/app/translate/conversation/page.tsx` | Hội thoại hai chiều: nửa "Phía họ" (có nút "Xoay phía họ" xoay 180°, hiện câu mới nhất bằng tiếng của họ) và "Phía tôi" (cả dòng hội thoại); mỗi bên một `MicButton` + chọn ngôn ngữ (chọn trùng thì đổi chỗ, nhớ ở `conversationPair`); mỗi lượt dịch 1 sắc thái `polite` rồi tự đọc to; chỉ một bên ghi âm/xử lý một lúc; lượt không lưu |
| `/speak` | `src/app/speak/page.tsx` | Chọn scenario giao tiếp hoặc IELTS Speaking part |
| `/speak/roleplay/[id]` | `src/app/speak/roleplay/[id]/page.tsx` | Roleplay hội thoại đa lượt với AI; mic (`MicButton`) điền vào ô nhập, người học xem lại rồi gửi; câu AI có 🔊 và tự đọc khi lượt vừa gửi nói bằng mic; "Gợi ý" = `mustUse` (trước lượt đầu, tiếng Anh) rồi `suggestedReplies`; "Lưu để ôn" đưa câu sửa vào `sentenceCards`; lỗi gọi AI trả tin nhắn về ô nhập (không thêm lượt giả); "Thử lại" mở phiên mới tại chỗ; speaking session ends on user/end-of-turn completion |
| `/speak/ielts/[part]` | `src/app/speak/ielts/[part]/page.tsx` | IELTS Speaking P1/P2/P3 — mic hoặc nhập text; speaking session ends when grading returns, retry starts a new session |
| `/write` | `src/app/write/page.tsx` | Chọn dạng bài viết IELTS/TOEIC |
| `/admin` | `src/app/admin/page.tsx` | Trang giám sát (không có trong nav): nhập `ADMIN_SECRET` (giữ trong sessionStorage `adminSecret`), chọn 24h/7/30 ngày, đọc `/api/admin/stats`: tile thiết bị/lượt xem/lời gọi AI/lỗi, bảng p50/p95/lỗi/fallback/sửa JSON theo task và theo provider, theo ngày, trang mở nhiều nhất, bài hoàn thành. `UsagePanel.tsx` (đọc `/api/admin/usage`): người dùng dùng AI làm gì, nội dung dùng nhiều, từ AI đã tạo (tách "Ngẫu nhiên"), thời gian ở lại theo máy/trang, nhật ký AI (bấm máy để lọc). `ui.tsx` = `Bar`/`Card`/`Empty` |
| `/write/task/[id]` | `src/app/write/task/[id]/page.tsx` | Editor + wall-clock timer + word count + per-task local draft recovery (a draft past its deadline is still restored, shows "Đã hết giờ" and a "Làm lại từ đầu" button that discards it; submitting stays allowed); validates HTTP/feedback before saving; opens result by persisted record UUID; writing session ends after grading result is saved, cancels on early exit |
| `/write/result/[id]` | `src/app/write/result/[id]/page.tsx` | Kết quả chấm — annotated essay + model answer; reads saved record by UUID (survives PWA restart), with sessionStorage fallback for legacy task-ID URLs; title is derived from `kind` (IELTS Task 1 / IELTS Task 2 / TOEIC Writing – Business Email); lỗi `grammar`/`vocab`/`style` có nút "Lưu để ôn" (`SaveCorrection`), `cohesion`/`task` là lời khuyên nên không có |
| `/today` | `src/app/today/page.tsx` | Kế hoạch học tự động từ `generatePlan` (SRS debt, điểm yếu exam, lỗi chưa xử lý, grammar mastery, nhắc speaking/writing). Trang "Vườn hôm nay": `GardenBed` ở đầu, cột phải có chuỗi ngày tưới (`computeStreak`) và cây mục tiêu. Khung **mục tiêu** (`goalProgress` trong `lib/goal-progress.ts`) khi hồ sơ có goal TOEIC/IELTS: điểm mục tiêu, điểm thi thử gần nhất (chỉ tính bài `mock`; IELTS = trung bình band Listening/Reading làm tròn 0.5), còn thiếu bao nhiêu, còn bao nhiêu ngày tới `targetDate` |
| `/path` | `src/app/path/page.tsx` | Lộ trình: learning profile + mastery 6 kỹ năng (`recomputeMastery()`) + top nhóm lỗi; link tới quiz/mistakes |
| `/mistakes` | `src/app/mistakes/page.tsx` | Sổ lỗi hợp nhất (`unifiedMistakes`) — lọc theo skill/status, đổi status, resolve |
| `/library` | `src/app/library/page.tsx` | Tìm kiếm xuyên từ vựng / lỗi / speaking / writing |
| `/vocab/quiz` | `src/app/vocab/quiz/page.tsx` | "Đố nhanh": tối đa 10 câu từ từ đã lưu (`pickWords`: đến hạn trước, rồi difficulty cao / mastery thấp), xen kẽ chọn nghĩa / nghe rồi gõ / nghĩa Việt rồi gõ từ (`buildRound`, `isCorrect` trong `lib/vocab-quiz.ts`; máy không đọc được thì câu nghe thành câu gõ từ); cuối lượt có từ sai + "Làm lại N từ sai"; không gọi AI, không đổi lịch SRS; ghi session `vocabulary` (`source: quick-quiz`), bỏ dở thì huỷ. Vào từ `/today` ("Đố tôi") và `/path` |
| `/pronounce` | `src/app/pronounce/page.tsx` | "Phát âm": `Segmented` chọn ngôn ngữ (en/zh/ja/ko, mặc định en), nhập từ/cụm từ (≤200 ký tự, `lang` + placeholder theo ngôn ngữ). Mỗi giọng một thẻ — en: 🇬🇧 Anh Anh `en-GB` + 🇺🇸 Anh Mỹ `en-US`; zh: Phổ thông Đại lục `zh-CN` + Đài Loan `zh-TW` (không dùng zh-HK, là tiếng Quảng); ja `ja-JP`; ko `ko-KR` — nút 🔊 Nghe (tốc độ theo cài đặt) và 🐢 đọc chậm (0.6), ô chọn người đọc (mọi giọng của máy đúng mã đó, hiện khi có ≥2; mặc định giọng đầu tiên, lưu theo mã giọng ở `pronounceVoices`); Enter đọc giọng đầu của ngôn ngữ; lần nghe đầu của mỗi `lang:text` gọi `/api/pronounce` (cache trong state): en hiện IPA UK/US trên thẻ 🇬🇧/🇺🇸, zh/ja/ko hiện "Phiên âm: …" trên các thẻ; qua `speakCode` (Web Speech, không gọi AI, chạy offline); máy thiếu giọng nào thì thẻ đó báo. Link ở nhóm Học. 🎙 "Đọc thử" (`MicButton`, một nút cho cả ngôn ngữ) → Whisper → `checkPronunciation` (`lib/pronounce-check.ts`: bỏ hoa/thường, dấu câu; zh/ja so từng chữ, en/ko từng từ; khớp không theo thứ tự) đánh ✓/✗ từng phần và hiện "Máy nghe được: …"; chỉ biết máy nghe ra từ gì, không chấm âm hay trọng âm; đổi từ thì ẩn kết quả cũ |
| `/vocab/context` | `src/app/vocab/context/page.tsx` | Luyện từ trong ngữ cảnh (story/dialogue/email/workplace) qua `/api/vocab/context`; chọn từ đã lưu hoặc tự nhập từ (`parseWordInput`, tối đa 20, chỉ dùng cho lần tạo) |
| `/grammar/quiz` | `src/app/grammar/quiz/page.tsx` | Quiz ngữ pháp nhiều câu; ghi `grammarAttempts`, lỗi → `unifiedMistakes`, session; ưu tiên sub-rule yếu/bookmark. Câu `fill` (không có `options`) có ô nhập + "Kiểm tra" (so không phân biệt hoa/thường, bỏ khoảng trắng). Mở từ lộ trình (`parseRoadmap(location.search)`): bỏ màn chọn, `?lesson&d` = 10 câu xoay vòng các quy tắc của bài, gửi `level` + `difficulty`; `?level` = bài vượt cấp 15 câu, mỗi câu một bài của bậc. Đúng ≥80% (`passed`) → `awardStars` hoặc `markLevelPassed`; màn kết quả báo qua/chưa qua kèm Làm lại / Về bài học. Sau khi chọn: nút ghi "✓ Đáp án đúng"/"✗ Bạn chọn", vùng `aria-live` báo "Đúng!"/"Sai. Đáp án đúng: …" kèm `explanation` của sub-rule (quiz từ vựng cũng có chữ + `aria-live`) |
| `/grammar/roadmap` | `src/app/grammar/roadmap/page.tsx` | "Lộ trình ngữ pháp CEFR": thẻ "Học tiếp" (`nextLesson`), `Segmented` A1–C2 (mặc định `?level=` hoặc bậc của bài học tiếp), tên + mục tiêu bậc, số bài đã xong, nút "Làm bài vượt cấp" → `/grammar/quiz?level=X`, danh sách bài (`LinkList`, sao ★☆☆). Không khoá bài nào. Link từ `/grammar` |
| `/grammar/roadmap/[lesson]` | `src/app/grammar/roadmap/[lesson]/page.tsx` | Một bài: lý thuyết lấy từ `grammarRoadmapTheory`, chưa có thì gọi `/api/grammar-generate` với `theoryRequest(lesson)`, kiểm qua `toLessonTheory` rồi lưu (lỗi → nút Thử lại); hiển thị bằng `GrammarContent`. 3 link quiz Dễ/Vừa/Khó (`/grammar/quiz?lesson=<id>&d=1|2|3`), bài trước/sau trong bậc. Lý thuyết hiện trên màn hình đủ 60 giây (không tính lúc tab ẩn) thì ghi một phiên `grammar` với `metadata {source: "roadmap", lessonId}`; rời sớm hơn thì huỷ |
| `/speak/shadowing` | `src/app/speak/shadowing/page.tsx` | Nghe–nhắc lại: ghi âm → Whisper → lưu `SpeakingRecord` (mode `shadowing`); transcribe lỗi thì huỷ session, và session cũ luôn bị huỷ trước khi tạo session mới |
| `/speak/history` | `src/app/speak/history/page.tsx` | "Bài nói đã làm": lịch sử speaking + nghe lại audio (IndexedDB); bản ghi âm cũ hơn 90 ngày bị xoá |
| `/write/custom` | `src/app/write/custom/page.tsx` | "Chấm bài tự dán đề": `Segmented` IELTS Task 2/Task 1, ô đề (≤2.000 ký tự), Task 1 thêm ô "Số liệu biểu đồ" (≤4.000 ký tự, sửa được) và nút 📷 "Thêm ảnh biểu đồ" (chỉ khi có Gemini) → `/api/write/chart` điền ô đó; ô bài viết; không đồng hồ; nộp khi có đề và ≥20 từ. Nháp (dạng bài, đề, số liệu, bài) giữ ở `writingCustomDraft`, xoá khi chấm xong. Lưu `WritingRecord` với `taskId: "custom"`, `chartData` = chuỗi số liệu; "Viết lại" ở trang kết quả quay về đây. Link ở `/write` |
| `/write/history` | `src/app/write/history/page.tsx` | Lịch sử bài viết; mở rewrite |
| `/write/rewrite/[id]` | `src/app/write/rewrite/[id]/page.tsx` | Viết lại đoạn sai; chấm qua `/api/exam/grade-open`; lỗi → `unifiedMistakes` |

**Navigation** (`AppNavigation.tsx`, mounted in `layout.tsx`): desktop (`lg+`) = sticky left sidebar grouped Hôm nay/Dịch/Ôn tập · Học · Luyện · Tiến độ, with Cài đặt, `HeaderTimer` and `ProviderBadge` at the bottom; phones = top bar (brand + timer) and a fixed bottom tab bar (Hôm nay, Từ mới, Ôn tập, Dịch, Thêm). "Luyện thi" stays in the sidebar and moved under the "Thêm" sheet (nhóm Luyện). "Thêm" is a `<details>` sheet with every other link (≥44px targets, backdrop closes it, closes on route change). Active link uses `usePathname` + `aria-current`. `.app-content` reserves the tab bar height below `lg`. No footer.

---

## API Routes (POST, trừ `/api/providers` và `/api/admin/metrics` là GET)

| Route | Body | Response |
|---|---|---|
| `/api/generate-words` | `{ topic, exclude?: string[], count?: 1–30, knownCount?: number, level?: "A1"…"C2" (English only; unknown = any level), provider?, disabledProviders? }` | `{ word, meaning }[]` |
| `/api/generate-sentence` | `{ word, provider?, disabledProviders? }` | `{ sentence }` |
| `/api/generate-synonyms` | `{ word, provider?, disabledProviders? }` | `{ synonyms: string[], antonyms: string[] }` |
| `/api/generate-batch` | `{ words, provider?, disabledProviders? }` | batch sentences+synonyms |
| `/api/generate-fillblank` | `{ word, provider?, disabledProviders? }` | `{ sentence }` (with blank) |
| `/api/generate-reading` | `{ words, provider?, disabledProviders? }` | `{ passage, questions[] }` |
| `/api/grade-sentence` | `{ word, sentence, provider?, disabledProviders? }` | grading result |
| `/api/grammar-generate` | `{ request, provider?, disabledProviders? }` | `GrammarTopic` JSON for a user-requested grammar topic |
| `/api/grammar-examples` | `{ topic, subRule, provider?, disabledProviders? }` | `{ examples: string[] }` |
| `/api/grammar-exercise` | `{ topic, subRule, level?, difficulty?, provider?, disabledProviders? }` (`level` A1–C2, `difficulty` easy/medium/hard thêm chỉ dẫn vào prompt; giá trị lạ bị bỏ qua) | `{ type: "fill"|"mcq", question, options?, answer }` |
| `/api/providers` | GET | `{ id, name, model }[]` of configured providers; CDN cache `s-maxage=86400` (đổi khi deploy) |
| `/api/sync` | đọc `{ id, have?, get? }` / ghi `{ id, base, data }` | Đồng bộ giữa máy (xem **Device sync**). Đọc → `{ version, data, history:[{version,at}] }` (`data` null khi trùng `have`). Ghi → `{ version }`; `base` khác bản mới nhất → 409; tạo mới (`base` 0) giới hạn 5 lần/IP/15 phút (`countAttempt`) → 429, bảng >200 MB → 503; lỗi/không có DB → 503 |
| `/api/providers/test` | `{ providerId }` | `{ ok, latency, error? }`; 403 "Cần mật khẩu…" cho provider khoá khi chưa mở khoá |
| `/api/providers/unlock` | GET / POST `{ password }` / DELETE | `{ unlocked }` (`no-store`). POST đúng `OPENCODE_LOCK_PASSWORD` → set cookie httpOnly `provider_unlock` = HMAC của mật khẩu (30 ngày; đổi mật khẩu = mọi trình duyệt bị khoá lại); sai → 401 "Sai mật khẩu."; chưa set env → 503. DELETE xoá cookie. Giới hạn (`src/lib/unlock-limit.ts`, bảng Neon `unlock_attempts`): mỗi lần thử được đếm nguyên tử (`INSERT … ON CONFLICT … RETURNING`) **trước** khi kiểm mật khẩu, quá 5 lần/IP trong 15 phút → 429 + `Retry-After` (cả khi nhập đúng); IPv6 gộp theo /64; không có ngưỡng toàn cục (để người khác không khoá được chủ); nhập đúng xoá đếm của IP; lỗi DB → chặn (fail closed); không có `DATABASE_URL` → không giới hạn (dev) |
| `/api/exam/generate-item` | `{ kind, part, level, topic? }` | `ExamItem` (zod validated, 1 auto-repair); provider or schema failure → 502 `{ error }` |
| `/api/exam/grade-open` | `{ question, userAnswer, correctAnswer }` | `{ correct, feedback }` |
| `/api/exam/explain` | `{ question, userAnswer, correctAnswer, explanation? }` | `{ explanation }` |
| `/api/speech/transcribe` | FormData `audio` (WebM/MP4/M4A/Ogg; nonempty, max 25 MiB; `Content-Length` > 25 MiB + 64 KiB bị từ chối 413 trước khi đọc body) + `language` (`TranslateLang` → gửi Whisper; `"auto"` → để Whisper tự nhận; thiếu/lạ → `en`) | `{ text, language, lang: TranslateLang\|null, noSpeech, durationSec, segments[] }` (`noSpeech` = mọi segment có `no_speech_prob > 0.6`, Whisper bịa câu khi im lặng) via Groq Whisper (`lang` = `whisperLang(language)`) |
| `/api/speech/grade` | `{ task, transcript, durationSec }` | **NDJSON stream** (`gradeStream`): `{t:"field",k,v}` per finished top-level field, then `{t:"done",data:SpeakingFeedback}` or `{t:"error"}`; read with `readGradeStream` |
| `/api/speak/roleplay` | `{ scenario, history, userText }` | `{ reply, correction, goalAchieved, suggestedReplies }` |
| `/api/write/grade` | `{ kind, prompt, content, chartData? }` | NDJSON stream like `/api/speech/grade`; `done.data` = 4 bands + annotations + nextFocus (**no** model answer); có `chartData` (object hoặc chuỗi) thì prompt bắt đối chiếu từng số liệu/xu hướng và chú thích số sai với category `task`; chú thích `grammar`/`vocab`/`style`: `excerpt` = cả câu gốc, `suggestion` = cả câu đã sửa, mỗi câu một chú thích |
| `/api/write/chart` | `{ image }` (data URL jpeg/png/webp, ≤2,9 MB) | `{ chart }` — Gemini chép biểu đồ Task 1 thành văn bản (tiêu đề, trục, mọi giá trị, "~" khi ước lượng); 422 khi ảnh không có biểu đồ, 503 khi không có Gemini |
| `/api/write/model-answer` | `{ kind, prompt, chartData? }` | `{ modelAnswer }` — band 8 answer, fetched by the result page when the record has none (`setWritingModelAnswer`) |
| `/api/vocab/context` | `{ words: string[], format?: "mini_story"\|"dialogue"\|"email"\|"workplace" }` | `{ text }` (từ mục tiêu in **đậm**); 400 nếu `words` rỗng |
| `/api/translate` | `{ text, from: TranslateLang\|"auto", to: TranslateLang, tone?: Tone, provider?, disabledProviders? }` (`tone` → chỉ dịch sắc thái đó; lạ → 400 "Sắc thái không hợp lệ.") | `Translation` `{ detected, vietnamese, results: [{ tone, text, reading?, note, example?, exampleVi? }] }` (`reading` = IPA khi đích là en; đích `vi` thì `reading` và `example` là của **từ gốc**; `example`/`exampleVi` chỉ khi nguồn là từ đơn/cụm ngắn) + header `X-Provider-Used`; 400 "Nhập nội dung cần dịch." / "Tối đa 1.000 ký tự." / ngôn ngữ lạ / "Ngôn ngữ nguồn và đích giống nhau." (cả khi Tự nhận ra `detected === to`, lúc này body có thêm `detected`; nguồn chọn rõ thì không chặn); đích vi/en mà kết quả có kana/Hán/Hangul, hoặc đích ja/ko/zh mà kết quả thiếu chữ của ngôn ngữ đó (Cohere từng trả nguyên tiếng Việt) → hỏi lại 1 lần với provider khác (provider vừa sai bị loại), vẫn sai → 503; provider ưu tiên của task `translation` là `TRANSLATE_PROVIDER` (mặc định `groq`, nhanh hơn opencode ~40%), timeout 15 s; mẫu JSON trong lời nhắc ghi `"text": "<ngôn ngữ đích>"` (opencode hay viết lại bằng ngôn ngữ nguồn nếu để `"..."`); sai chữ viết → hỏi lại cùng provider 1 lần rồi mới đổi provider; gọi với `effort: "low"` (Groq gpt-oss `reasoning_effort`: ~2× nhanh, ~½ token, giữ dưới giới hạn 8.000 token/phút của Groq miễn phí); 503 khi AI lỗi; zod + `parseTranslation`, 1 lần repair |
| `/api/pronounce` | `{ text (≤200), lang: LearnLang, disabledProviders? }` | en → `{ uk, us }` (IPA), zh/ja/ko → `{ reading }` (pinyin / kana + romaji / romanization); task `translation`; 400 đầu vào sai, 503 AI lỗi hoặc trả rỗng |
| `/api/lookup` | `{ word (≤60), mode: "ielts"\|"toeic"\|"speaking", disabledProviders? }` | `LookupResult` (xem `word-lookup.ts`); task `vocab-context`, temperature 0.3, JSON repair 1 lần; prompt riêng mỗi chế độ (ngữ cảnh lấy từ `MODE_INFO[mode].contexts`); 400 đầu vào sai, 503 khi AI lỗi hoặc không có nghĩa / câu ví dụ |
| `/api/translate/image` | `{ image: data URL (image/jpeg\|png\|webp, base64), to: TranslateLang }` | `ImageTranslation` `{ detected: TranslateLang\|null, lines: [{ text, translation, reading? }] }` qua `getVisionProvider()` (chỉ Gemini); 415 "Ảnh không hợp lệ." / 400 ngôn ngữ lạ / 413 "Ảnh quá lớn." (> 2,9 MB sau giải mã) / 503 "Dịch ảnh cần khoá Gemini." / 422 "Không thấy chữ trong ảnh." / 503 AI lỗi; zod + `parseImageTranslation`, 1 lần repair |
| `/api/admin/metrics` | GET, header `x-admin-secret` = `ADMIN_SECRET` | Metrics AI tổng hợp theo task: `count`, `avg/p50/p95LatencyMs`, `successRate`, `fallbackRate`, `repairRate`, `avgOutChars`, `byProvider{p50,p95}`; 503 nếu chưa set `ADMIN_SECRET`, 401 nếu sai |
| `/api/admin/stats?days=N` | GET, cùng xác thực (`checkAdmin` trong `src/lib/admin-auth.ts`) | `Stats` từ Neon (`getStats`): `devices`, `tasks[]`, `providers[]`, `daily[]` (theo ngày giờ VN), `pages[]` (top 20), `done[]`; `days` kẹp 1..90, mặc định 7; 500 nếu DB lỗi/chưa có `DATABASE_URL` |
| `/api/admin/usage?days=N[&device=id]` | GET, cùng xác thực | `Usage` (`getUsage`): `features`, `top`, `words`, `recent` (100), `visits`, `devices`, `pageTime`; có `device` → `{ recent }` của máy đó (200). Mỗi lần mở (không `device`) xoá event `use` quá 90 ngày |
| `/api/track` | `{ kind: "page"\|"done"\|"use"\|"time", name ≤120, device: uuid, ms? (time, kẹp 2 giờ), ok?, input? ≤200, output? ≤600 (use) }` | 204, ghi 1 event ẩn danh; 400 nếu sai (client không gửi được `kind:"ai"`; `use` phải có tên trong `AI_USE_LABEL`); không xác thực; đếm giới hạn request riêng, không ăn vào hạn mức AI |

Mọi route gọi AI đều đi qua `callTask` (task router, có metrics) — kể cả lần gọi sửa JSON (truyền `repair: true`). Chúng set header `X-Provider-Used`. Mỗi lời gọi ghi 1 dòng JSON ra log (`evt:"ai_call"`, `task`, `provider`, `ms`, `ok`, `failed` = provider lỗi trước đó `id:status`, `outChars`, `promptChars`, `repair`) — lọc trên Vercel logs bằng `ai_call`. `callTask({ signal })` (hiện `/api/translate` truyền `req.signal`): request bị huỷ thì dừng lời gọi, không fallback, không ghi metric, route trả 499; trên Vercel cần `supportsCancellation` trong `vercel.json`. OpenAI SDK `maxRetries` = `AI_MAX_RETRIES` (mặc định 0 — chuỗi fallback là cơ chế retry duy nhất; Gemini chỉ tự retry 1 lần cho `generateWithImage`). Lời gọi AI thật nằm ở `src/lib/providers/`.

`/api/generate-words` nhận `exclude` (từ đã có, tối đa 200, khử trùng), `count` (1–30, mặc định 5) và `knownCount` (số từ đã biết của chủ đề, thêm vào prompt). Prompt yêu cầu model tránh các từ đó; kết quả bị lọc lại và gọi bổ sung một lần nếu model vẫn trả từ trùng.

**Vercel `maxDuration`**: mọi route gọi AI export `maxDuration = 300` (mức tối đa của gói Hobby khi bật Fluid compute; chuỗi fallback có thể tốn nhiều lần 25 s); `/api/speech/transcribe` giữ `60`. Nếu project tắt Fluid compute, Hobby chỉ cho tối đa 60 s và cần giảm số này.

**Giới hạn request** (`src/middleware.ts` + `src/lib/api-limits.ts`, áp cho mọi `POST /api/*` trước khi route đọc body): body tối đa theo `content-length` — mặc định 16 KB; `/api/write/grade` và `/api/speak/roleplay` 64 KB, `/api/write/model-answer` 16 KB, `/api/speech/grade` 32 KB, `/api/exam/generate-item` 8 KB, `/api/translate/image` và `/api/write/chart` 4 MB, `/api/sync` 1 MB; `/api/speech/transcribe` không giới hạn ở đây (route tự giới hạn 25 MiB) → 413; thiếu `Content-Length` (trừ transcribe) → 411. Mỗi IP (`x-vercel-forwarded-for` nếu có, nếu không thì phần tử **cuối** của `x-forwarded-for` do proxy thêm — phần tử đầu do client tự đặt nên không tin) tối đa `API_RATE_LIMIT` request/phút (mặc định 60; `0` = tắt) → 429 + `Retry-After`. Bộ đếm in-memory theo instance; khi quá 1000 IP chỉ xoá các IP không còn request trong cửa sổ. Vì serverless không chia sẻ bộ nhớ, sau bộ đếm này middleware còn đếm chung trong Neon (`src/lib/shared-rate-limit.ts`, dùng lại bảng `unlock_attempts` với key `api:<ip>`, IPv6 gộp theo /64 qua `ipBucket` — unlock cũng dùng; dòng `api:%` cũ hơn 1 giờ thỉnh thoảng bị xoá; mọi POST trừ `/api/track`); không có `DATABASE_URL`, DB lỗi hoặc chậm quá 1,5 s thì cho qua.

**Giải thích bằng tiếng Việt:** mọi lời nhắc có phần "vì sao đúng/sai" (`write/grade`, `speech/grade`, `speak/roleplay`, `exam/explain`, `exam/grade-open`, `exam/generate-item`, `grammar-generate`) chèn `EXPLAIN_VI` (`src/lib/explain-vi.ts`): lời giải thích tiếng Việt, câu sửa, ví dụ và trích dẫn giữ tiếng Anh; route mới kiểu này thêm vào `explain-vi.test.ts`. 28 quy tắc trong `grammar-data.ts` cũng giải thích bằng tiếng Việt. Nội dung đã sinh và lưu trước đó không được dịch lại.

**Đầu vào / lỗi:** mọi route đọc body qua `readJson` (`src/lib/read-json.ts`) → body không phải object JSON trả 400. `exam/generate-item` kiểm tra `kind`/`part`/`level`/`topic`, `exam/grade-open` và `exam/explain` bắt buộc 3 field chuỗi; `speak/roleplay` chỉ đưa 30 lượt cuối vào prompt. `speech/transcribe` và `providers/test` không trả lỗi thô của provider (log phía server). `gemini.ts` parse JSON qua `askJson` (bỏ fence, hỏi lại 1 lần); `grammar-exercise` validate schema + repair.

**SEO:** `src/app/robots.ts`, `sitemap.ts` (origin từ `src/lib/site-url.ts`); title từng trang nằm ở `layout.tsx` của mỗi thư mục route, theo template `%s · ThankZ English`. Cặp dịch mặc định: nguồn `auto` → `en`.

**Security headers** (`next.config.mjs`, mọi đường dẫn): CSP (`default-src 'self'`; script thêm `'unsafe-inline'` cho theme script/Next bootstrap, `'unsafe-eval'` chỉ ở dev, googletagmanager; connect tới `*.googleapis.com`, `*.google-analytics.com`, `*.analytics.google.com` cho Google/Firebase Analytics; `media-src blob:` cho ghi âm; `frame-ancestors 'none'`), `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy` (chỉ `microphone=(self)`), HSTS. Thêm domain mới phía client thì phải thêm vào CSP.
`GRADING_PROVIDER` env var pins a specific provider for band scoring (stability). `GROQ_API_KEY` + `GROQ_WHISPER_MODEL` env vars for STT.

---

## Data Models

### LearningSession (`src/lib/sessions.ts`)

`LearningSession` records an activity (`vocabulary`, `review`, `grammar`, `exam`, `speaking`, or `writing`) with an ID, ISO start/end times, duration in seconds, optional item totals, and optional metadata. `startSession`, `updateSession`, `finishSession`, and `cancelSession` manage records; `getSessions`, `getSessionsForDate`, and `getRecentSessions` read them. Records are stored newest-first, capped at 500; date filtering uses the local calendar date. `finishSession` is idempotent. `saveProgress(id, totals)` writes `finishedAt` and totals after each item and sets `inProgress` (cleared by `finishSession`), so closing the tab loses nothing; `/review` calls it on every graded card, and leaving `/review` cancels the session only when no card was graded. Types include `translation`. `logActivity(type, source)` records one item of work with no start/finish of its own (flashcard save, translation): within 30 minutes of the last one from the same `source` it extends that session (`totalItems + 1`), otherwise starts a finished one.

### LearnedWord (`src/lib/storage.ts`)
```ts
interface LearnedWord {
  word: string;
  meaning: string;
  example: string;
  topic: string;
  learnedAt: string;           // ISO, set once on first save
  updatedAt?: string;          // ISO, set on every user-initiated mutation (LWW key)
  nextReviewAt?: string;       // ISO, defaults to +1 day
  reviewInterval?: number;     // days until the next review
  mastery?: number;            // 0–5 stars (stabilityToMastery: <1, <3, <7, <21, <60 days, else 5)
  synonyms?: string[];
  antonyms?: string[];
  level?: CefrLevel;           // CEFR level, saved from a card generated for a level on "/" or from "Tra từ" (only a single valid level)
  stability?: number;          // FSRS: days until recall drops to 90%
  difficulty?: number;         // FSRS: 1–10
  lastReviewedAt?: string;     // FSRS: ISO
  easiness?: number;           // legacy SM-2, read once to convert
  repetitions?: number;        // legacy SM-2
}
```
SRS uses **FSRS-4.5** (`src/lib/srs.ts`, default weights, target retention 90%, max interval 365 days). Use `reviewWord(word, quality: 0|3|4|5)` (Quên/Khó/Được/Dễ → Again/Hard/Good/Easy).

### Word bank & generation job (`src/lib/word-bank.ts`, `src/lib/word-job.ts`, `src/lib/word-job-runner.ts`)

```ts
interface BankWord {
  word: string;
  meaning: string;
  topic: string;
  createdAt: string;   // ISO
  seenAt?: string;     // ISO, set when displayed on a card
  level?: CefrLevel;   // set when generated for a chosen CEFR level; filters getUnseen/takeUnseen/countBank
}

interface WordJob {
  id: string;
  topic: string;
  target: number;      // total words wanted for the topic in the bank
  status: "running" | "paused" | "done" | "error";
  createdAt: string;
  updatedAt: string;
  lastError?: string;
  lock?: { tabId: string; heartbeatAt: string };
  level?: CefrLevel;   // English only: bulk words for this CEFR level, tagged on the bank words
}
```

`word-bank.ts` chuẩn hoá `trim + gộp space + lowercase`; `addBankWords` lọc trùng với bank **và** `learnedWords`, trả `{ added, persisted }` (ghi lỗi → giữ batch trong overlay bộ nhớ, `persisted: false`). `getUnseen`/`countBank` bỏ từ đã học; `takeUnseen` lấy + đánh dấu `seenAt`; `pickExcludeSample` gửi tối đa 200 từ (120 mới nhất + ngẫu nhiên phần còn lại + learned).

`word-job-runner.ts`: một worker, lô 20, rate window 40 request/phút, backoff 2^n (≤30 s), 429 = cooldown (`Retry-After`, 5 lần liên tiếp → `error`), dừng khi đủ target / 3 lô rỗng / 3 lỗi / ghi bank lỗi. `WordJobContext` (mount trong `layout.tsx`) chạy job xuyên trang, giữ lock giữa các tab (heartbeat 5 s, cũ sau 30 s) và dừng khi đóng tab.

### DailyChallenge (`src/lib/daily-challenge.ts`)
```ts
interface DailyChallenge {
  date: string;   // YYYY-MM-DD
  words: string[];
  completed: boolean;
}
```

### VoiceSettings (`src/lib/voiceSettings.ts`)
```ts
interface VoiceSettings {
  voiceURI: string | null;
  rate: number;    // default 0.9
  pitch: number;   // default 1.0
  volume: number;  // default 1.0
}
```

### SpeakingRecord (`src/lib/speech/speaking-storage.ts`)
```ts
interface SpeakingRecord {
  id: string;
  mode: "ielts_p1" | "ielts_p2" | "ielts_p3" | "roleplay" | "shadowing";
  prompt: string;
  transcript: string;
  durationSec: number;
  feedback: SpeakingFeedback;  // { fluency, vocab, grammar, pronunciation, overall } — all 0–9 bands
  audioId?: string;             // idb-keyval key for IndexedDB audio blob replay
  createdAt: string;
  updatedAt?: string;
}
```

### WritingRecord (`src/lib/write/writing-storage.ts`)
```ts
interface WritingRecord {
  id: string;
  kind: "ielts_task1" | "ielts_task2" | "toeic_email";
  prompt: string;
  chartData?: unknown;
  content: string;
  wordCount: number;
  feedback: {
    bands: { task: number; coherence: number; lexical: number; grammar: number };
    overall: number;
    wordCount: number;
    annotations: { excerpt: string; issue: string; category: string; suggestion: string }[];
    modelAnswer: string;
    nextFocus: string;
  };
  createdAt: string;
  updatedAt?: string;
}
```

### GrammarTopic (`src/lib/grammar-data.ts`)
```ts
interface SubRule {
  id: string;
  name: string;
  formula: string;
  explanation: string;
  examples: string[];
}

interface GrammarTopic {
  id: string;
  name: string;
  rules: SubRule[];
  isUserGenerated?: boolean;
  createdAt?: string;
}
```

`STATIC_GRAMMAR_TOPICS` contains 8 built-in topics: Tenses, Modal Verbs, Conditionals, Passive Voice, Relative Clauses, Reported Speech, Articles, Prepositions.

### UnifiedMistake (`src/lib/mistakes.ts`)
```ts
type MistakeSkill = "vocabulary"|"grammar"|"reading"|"listening"|"speaking"|"writing";
type MistakeStatus = "new" | "reviewing" | "resolved";
interface UnifiedMistake {
  id: string; skill: MistakeSkill; category: string; source: string;
  userAnswer: string; correctAnswer: string; explanation: string;
  occurrenceCount: number; status: MistakeStatus;
  createdAt: string; updatedAt: string; reviewedAt?: string;   // updatedAt = LWW key
  exam?: { itemId; questionId; part: ExamPart; type: QuestionType; prompt };   // chỉ lỗi từ exam engine
}
type ExamMistake = UnifiedMistake & { exam: NonNullable<UnifiedMistake["exam"]> };
```
Local key `unifiedMistakes`, max 1000. `addMistake(input)` **dedupes** theo `source + category` trong các lỗi chưa `resolved`: gặp lại thì tăng `occurrenceCount`, không tạo bản ghi mới. Mọi mutation (`addMistake`, `resolveMistake`, `setMistakeStatus`) chỉ ghi localStorage. `saveMistakes(items)` ghi đè toàn bộ danh sách local. Truy vấn: `getMistakes`, `getMistakesBySkill`, `getMistakesByStatus`, `getTopCategories(skill?, limit)`, `getExamMistakes()` / `getUnresolvedExamMistakes()` (lỗi có `exam`), `examPartToSkill(part)`.

**Một sổ lỗi duy nhất**: `unifiedMistakes` là source of truth. `exam-storage.addMistake(entry)` (`@deprecated`, adapter cho `ExamRunner`) chỉ gọi `mistakes.addMistake` kèm `exam`, không còn ghi `mistakeLog`/`pushMistake`; resolve dùng `mistakes.resolveMistake` ở mọi UI. `pruneBank` pin theo `getUnresolvedExamMistakes()`. Dedupe theo `source = exam:<part>:<questionId>` + `category = type`: sai lặp lại tăng `occurrenceCount`; resolve rồi sai lại tạo bản ghi mới. Nguồn khác ghi thẳng unified: `/grammar/quiz`, `/write/rewrite/[id]`.

**Migration `mistakeLog` → unified** (`src/lib/mistake-migration.ts`): `migrateLegacyMistakes(legacy, unified)` thuần/deterministic (nhóm theo câu+type+resolved, id = id legacy mới nhất, không cộng đôi lỗi mà dual-write cũ đã đếm, propagate resolve nếu unified không mới hơn). `runMistakeMigration(remote?)` chạy đúng một lần, cờ `mistakeLogMigrated`, backup `mistakeLogBackup`, không xoá `mistakeLog`; gọi từ hai trang `/exam`, `/exam/mistakes` và khi app khởi động.

### LearningProfile (`src/lib/profile.ts`)
```ts
interface LearningProfile {
  goal: "communication"|"toeic"|"ielts"|"vocabulary"|"mixed";   // default "mixed"
  currentLevel: 1|2|3|4|5;          // default 2
  dailyStudyMinutes: number;        // default 30
  targetToeicScore?: number; targetIeltsScore?: number; targetDate?: string;
  shortcutsEnabled: boolean;        // default true; tắt phím tắt ExamRunner và flashcard
  reminderTime: string;             // "HH:MM", default "20:00"; giờ nhắc học (banner + .ics)
}
```
`getProfile()` (merge defaults, SSR-safe), `saveProfile`, `updateProfile(partial)`. Local key `learningProfile`.

### Grammar progress & bookmarks
- `grammar-progress.ts`: `GrammarAttempt {id, topicId, subRuleId, correct, at}` (key `grammarAttempts`, max 2000); `recordGrammarAttempt`, `getGrammarProgress(topicId, subRuleId)`, `getTopicProgress`, `getWeakSubRules(threshold=70)`. `GrammarProgress.mastery` = accuracy 0–100. Sau attempt cập nhật mastery `grammar` trong cache.
- `grammar-roadmap.ts` (lộ trình CEFR): `ROADMAP` 94 bài (`{id, level, title, group}`, id `a1-to-be-subject-pronouns`), `lessonsOf`, `findLesson`, `LEVEL_INFO`, `nextLesson`, `isDone` (≥1★ hoặc bậc đã vượt). Tiến độ ở key `grammarRoadmap` = danh sách `{id, stars?, passed?, updatedAt}` (id bài, hoặc `level:A1` cho bậc đã vượt) để `mergeData` gộp theo `id`; `awardStars` không bao giờ hạ sao. Lý thuyết AI ở `grammarRoadmapTheory` = danh sách `GrammarTopic` (id = id bài). Bài trong lộ trình không nằm trong `getAllGrammarTopics()`, nên quiz "Điểm yếu"/"Đã lưu" chưa thấy chúng. `roadmapLevel()`: bậc của bài kế tiếp (C2 khi xong hết), null khi chưa có sao hay bài kiểm tra bậc nào — trang `/` dùng để gợi ý bậc từ vựng.
- `sentence-cards.ts` ("+ Ôn tập" trên câu ví dụ): `SentenceCard {id, sentence, topicId, topicName, ruleId, ruleName, formula, explanation, createdAt, updatedAt, nextReviewAt, lang?, stability?, difficulty?, lastReviewedAt?}` (câu sửa từ roleplay và bài viết, `topicId` = `roleplay`/`writing`: `correctionSource`/`isCorrection`, `ruleId` = `correction`, `sentence` = câu sai, `ruleName` = câu đúng), key `sentenceCards`, id = `sentenceCardId(topicId, ruleId, sentence)` = `topic/rule/câu`. `addSentenceCard` (ôn lần đầu sau 1 ngày, thêm trùng thì bỏ qua, xoá tombstone), `removeSentenceCard` (ghi `recordDeletion`), `getDueSentenceCards`, `reviewSentenceCard(id, quality)` dùng chung `fsrs()` với từ vựng. Không tính vào số từ đã học. Thẻ câu đến hạn được đếm chung với từ đến hạn ở `/today` ("N cây đang khát nước", và `dueSentences` trong `generatePlan`: mục ôn tập ghi "N từ và M câu ngữ pháp", mỗi câu ~0,5 phút) và ở `DueBadge` trên menu "Ôn tập". Lời nhắc học cũng vậy: `studyNudge` trả `dueSentences` cạnh `dueWords`, và vẫn hiện khi người học chỉ có thẻ câu; `StudyReminder` ghi "N từ và M câu ngữ pháp đến hạn ôn".
- `cefr.ts`: `CEFR_LEVELS`, `CefrLevel`, `isCefrLevel` (re-exported by `grammar-roadmap.ts`), `CEFR_WORD_HINT` (mô tả từ mỗi bậc, dùng trong prompt `generateWords` khi có `level`). Tách riêng để trang `/` không tải cả lộ trình ngữ pháp.
- `word-lookup.ts` ("Tra từ", dùng chung API và trang): `LOOKUP_MODES`, `isLookupMode`, `MODE_INFO` (nhãn, câu dẫn, `contexts`), `LookupResult {word, partOfSpeech, ipa{uk?,us?}, meaning, level?, usages[{context,note,example,translation}], collocations, wordFamily[{form,pos}], mistakes[{wrong,right,note}], synonyms}`, `toLookupResult(raw)` (cắt khoảng trắng, bỏ mục hỏng, loại trùng; null nếu thiếu nghĩa hoặc câu ví dụ), `MAX_WORD_CHARS` 60, lịch sử `getLookupHistory` / `findLookup` / `saveLookup` / `lookupId`.
- `grammar-bookmarks.ts`: key `grammarBookmarks`; `getBookmarks`, `isBookmarked`, `toggleBookmark(topicId, subRuleId)`.

### Exam tags (`src/lib/exam/exam-tags.ts`)
Key `examTagAccuracies` — `{tag, correct, total}[]`. `recordTagResult`, `getTagAccuracies`, `getWeakTags(threshold=60)` (cần ≥3 mẫu). `selectAdaptiveItems(items, …)` trộn đề 70% tag yếu / 20% thường / 10% mạnh cho drill.

### Streak, weekly report, mastery timeline
- `streak.ts`: `computeStreak(sessions, refDate?)` → `{currentStreak, longestStreak, activeDaysThisWeek}` (ngày local, dựa trên `learningSessions`). `isStudySession(session)` là định nghĩa **"ngày học"** duy nhất: phiên đã có `finishedAt`, trừ `translation` và `metadata.source === "lookup"`; `countStudyDays(sessions, days = 30, refDate?)` đếm số ngày đó, dùng ở `/stats` và `/activity`; nhắc học cũng dùng `isStudySession`. Hôm nay chưa học thì chuỗi vẫn tính tới hôm qua. `/`, `/today` và nhắc học dùng chung số này; hoàn thành thử thách ngày ở `/` ghi một phiên `vocabulary`/`daily-challenge`.
- `weekly-report.ts`: `computeWeeklyReport(sessions, attempts)` → `{studyMinutes, sessions, wordsLearned, srsAccuracy|null, examAccuracy|null}` (tuần bắt đầu thứ Hai).
- `date.ts`: `localDateKey(date?)` → local `YYYY-MM-DD` (never use `toISOString().slice(0,10)` for day keys; it is UTC). Used by `/today`, `mastery-timeline`, `DayDrawer`, daily challenge push.
- `mastery-timeline.ts`: key `masteryTimeline` — `{date, skill, mastery 0–100}[]`, 1 snapshot/kỹ năng/ngày. `recordMasterySnapshot`, `getMasteryTimeline(skill)`, `getSkillTrend(skill)` → up/down/stable.

### Daily plan (`src/lib/plan/generate-plan.ts`)
`generatePlan(ctx: PlanContext): PlanBlock[]` — thuần (không đọc localStorage; caller truyền `dueWords`, `dueSentences?` (thẻ câu đến hạn), `unifiedMistakes`, `skillMastery`, `attempts`, `lastSpeakingAt`, `lastWritingAt`, `settings`, `availableMin`). Thứ tự ưu tiên: (1) SRS nếu có từ đến hạn → (2) kiểu câu exam yếu nhất, 14 ngày, ≥10 mẫu → (3) ≥5 lỗi chưa resolved → (3b) grammar nếu mastery < 60 → (4) speaking nếu >2 ngày → (5) writing nếu >5 ngày → (6) từ mới nếu còn ngân sách phút. `PlanBlock.kind`: `srs_review | new_words | exam_drill | speaking | writing | grammar | mistakes`. Khối ôn tồn đọng bị cắt còn đúng `availableMin` (không bị `fitToBudget` bỏ); không có gì đến hạn thì "Học từ mới" lên đầu thay vì cuối.

---

## localStorage Keys

| Key | Type | Purpose |
|---|---|---|
| `learningSessions` | `LearningSession[]` | Recent activity sessions from review, quizzes, exam, speaking (roleplay left after ≥1 turn counts as finished), writing, flashcard saves and translations; newest-first, max 500 |
| `currentCards` | `{ langs, topic, words, concepts, level? }` | Thẻ đang hiện ở `/`, khôi phục khi quay lại trang |
| `learnedWords` | `LearnedWord[]` | All saved words |
| `wordLevel` | `"A1"…"C2"` | Bậc CEFR chọn ở `/`; không có = Mọi bậc |
| `wordBank` | `BankWord[]` | Từ đã sinh, tối đa 5.000; nguồn chặn trùng (bank + `learnedWords`), có `seenAt` |
| `wordJob` | `WordJob \| null` | Job sinh trước đang chạy/dở; runtime, không vào backup, `clearAllData` xoá |
| `dailyChallenge` | `DailyChallenge[]` | Full history |
| `customTopics` | `string[]` | User-added topics |
| `studyTime` | `Record<string, number>` | Daily study seconds — `{ "YYYY-MM-DD": seconds }` |
| `grammarTopics` | `GrammarTopic[]` | User-generated grammar topics; `request` = câu người dùng gõ. `findGrammarTopicForRequest` khớp theo request/tên/id → `/grammar` chọn chủ đề sẵn có thay vì gọi AI lại |
| `voiceSettings` | `VoiceSettings` | TTS settings |
| `pronounceVoices` | `Record<mã giọng (en-GB, ja-JP…), voiceURI>` | Người đọc đã chọn cho từng giọng ở `/pronounce` |
| `preferredProvider` | `string` | Provider id (e.g. `"gemini"`) |
| `disabledProviders` | `string[]` | Opt-out provider ids |
| `examBank` | `Record<string, ExamItem[]>` | Cache đề exam, key = `"TOEIC:RC5:3"`. Max 30/key. `ExamRunner` (không có `topic`) dùng ngay item chưa làm (`takeUnseenBankItem`, so với `examAttempts`) rồi sinh nền 1 item bù; các part tải song song |
| `examAttempts` | `ExamAttempt[]` | 100 attempts gần nhất |
| `mistakeLog` | `MistakeEntry[]` | **Legacy**: chỉ đọc để migration một lần, không còn ghi |
| `mistakeLogBackup` | string | Bản sao nguyên văn `mistakeLog` trước migration |
| `mistakeLogMigrated` · `mistakeLogRemoteMigrated` | `"1"` | Cờ migration local / remote (`mistake_log`) đã chạy |
| `examSettings` | `ExamSettings` | Primary exam, target score, level, listening rate |
| `learningLanguages` | `LearnLang[]` | Languages being studied (default `["en"]`, never empty); `LanguagePicker` (closes on Escape or a tap outside). Quiz/context fall back to the first learning language, never to English the learner isn't studying |
| `conversationPair` | `{ me: TranslateLang, them: TranslateLang }` | Hai ngôn ngữ của màn hội thoại hai chiều (mặc định vi ↔ en; không bao giờ trùng nhau) |
| `translatePair` | `{ from: TranslateLang\|"auto", to: TranslateLang }` | Cặp ngôn ngữ dịch dùng lần cuối (mặc định auto→en) |
| `translationHistory` | `HistoryEntry[]` | 20 bản dịch gần nhất trên máy (text, pair, Translation) |
| `dailyPlan` | `{ date, blocks }` | Kế hoạch `/today` — regenerate mỗi ngày |
| `lastSpeakingAt` | ISO string | Để /today nhắc luyện nói sau 2 ngày |
| `lastWritingAt` | ISO string | Để /today nhắc luyện viết sau 5 ngày |
| `speakingSessions` | `SpeakingRecord[]` | IELTS speaking session history; newest-first, max 200 | · chỉ bản ghi `ielts_*` có band (`hasBand` trong `speech/types.ts`): roleplay/shadowing lưu `overall: 0`, không tính vào mastery, biểu đồ band, radar, không hiện điểm
| `sentenceCards` | `SentenceCard[]` | Câu ví dụ ngữ pháp và câu sửa từ roleplay, bài viết đưa vào ôn tập (FSRS) |
| `lookupHistory` | `LookupEntry[]` (≤20, mới trước) | Kết quả "Tra từ", id `mode:từ viết thường`; sao lưu/đồng bộ gộp theo `id` (mốc `at`), lần lưu sau cắt lại còn 20 |
| `lookupMode` | `"ielts"\|"toeic"\|"speaking"` | Chế độ tra lần cuối |
| `grammarRoadmap` | `{id, stars?, passed?, updatedAt}[]` | Sao từng bài lộ trình CEFR và bậc đã vượt (`level:A1`) |
| `grammarRoadmapTheory` | `GrammarTopic[]` | Lý thuyết AI viết cho từng bài lộ trình, id = id bài |
| `writingCustomDraft` | `{kind, prompt, chart, content}` | Nháp của `/write/custom`, lưu mỗi lần sửa, xoá sau khi chấm và lưu xong |
| `writingTaskDraft:<taskId>` | `{content: string, deadline: number}` | Local unfinished writing task; saved synchronously on edits/start, restored on mount (even past its deadline), cleared after successful grading and local result save or by "Làm lại từ đầu" |
| `deletedItems` | `Record<"key|id", {at, gone}>` | Tombstone (`src/lib/deletions.ts`): từ, chủ đề tự tạo, bookmark ngữ pháp đã xoá; đồng bộ để mục xoá không quay lại. Thêm lại → `gone:false` |
| `syncCode` | 32 ký tự hex | Mã đồng bộ của máy; không đưa vào file sao lưu, `clearAllData` xoá |
| `syncState` | `{version, hash, at, error?}` | Lần đồng bộ cuối; không đưa vào file sao lưu |
| `lastBackupAt` | ISO string | Lần xuất file sao lưu gần nhất (nhắc sao lưu sau 7 ngày) |
| `studyReminderSnoozedOn` | `YYYY-MM-DD` | Ngày đã bấm "Để mai" ở banner nhắc học; không đưa vào file sao lưu |
| `retentionRanOn` | `YYYY-MM-DD` | Ngày local đã chạy dọn dữ liệu 90 ngày; không đưa vào file sao lưu |
| `backupReminderSnoozedUntil` | ISO string | Ẩn banner nhắc sao lưu tới mốc này; không đưa vào file sao lưu |
| `deviceId` | string (UUID) | ID ẩn danh của thiết bị cho thống kê `/admin` (`src/lib/track.ts`) |
| `pwaInstallDismissed` | `"1"` | User hid the install guidance banner (`ServiceWorkerRegistration`) |
| `writingSubmissions` | `WritingRecord[]` | IELTS/TOEIC writing submission history; newest-first, max 100 |
| `unifiedMistakes` | `UnifiedMistake[]` | Sổ lỗi hợp nhất 6 kỹ năng, max 1000 |
| `learningProfile` | `LearningProfile` | Goal, level, phút/ngày, mục tiêu điểm, bật/tắt phím tắt |
| `skillMasteryCache` | `SkillMastery[]` | Cache mastery 6 kỹ năng; `recomputeMastery()` ghi lại mỗi lần gọi |
| `masteryTimeline` | `MasterySnapshot[]` | Snapshot mastery theo ngày/kỹ năng |
| `grammarAttempts` | `GrammarAttempt[]` | Lịch sử làm bài grammar, max 2000 |
| `grammarBookmarks` | `GrammarBookmark[]` | Sub-rule đã bookmark |
| `examTagAccuracies` | `{tag, correct, total}[]` | Accuracy theo tag cho drill thích ứng |
| `reportedQuestions` | `{questionId, itemId, reason, note, reportedAt}[]` | Câu hỏi exam người dùng báo lỗi; max 200, chỉ local |
| `theme` | `"system"\|"light"\|"dark"` | Lựa chọn của người dùng (Settings → Hồ sơ → Giao diện). `lib/theme.ts` có `THEME_INIT_SCRIPT` (inline trong `<head>`, chạy trước khi vẽ): đặt `data-theme` trên `<html>` luôn là giá trị **đã giải quyết** (`dark`\|`light`; "system" theo OS và cập nhật live), cập nhật `<meta name="theme-color">`, và tạo `window.__setTheme(pref)` (gọi qua `setThemePref`). Xem mục "Theming" |
| `fontSize` | `"small"\|"large"` (không có = Vừa) | Cỡ chữ (Settings → Hồ sơ → Cỡ chữ, `FontSizeToggle`). `THEME_INIT_SCRIPT` đặt `data-font` trên `<html>` trước khi vẽ; `globals.css` đổi cỡ chữ gốc 93.75% / 112.5%, mọi kích thước theo `rem` đổi theo (vài chỗ dùng `px` như `text-[15px]`, `min-height: 44px` thì giữ nguyên). `getFontPref` / `setFontPref` → `window.__setFont` |

---

## AI Provider System (`src/lib/providers/`)

**Types**: `src/lib/providers/types.ts` — `AIProvider` interface (`id`, `name`, `model`, `generateContent`); `VisionProvider` (`generateWithImage(prompt, { mimeType, base64 })`), implemented only by `GeminiProvider`; `getVisionProvider()` in `index.ts` returns it when `GEMINI_API_KEY` is set. Settings shows "Dịch ảnh cần khoá Gemini (GEMINI_API_KEY)." when Gemini is missing

**Implementations**:
- `gemini.ts` — Google Gemini (via `@google/generative-ai`)
- `openai-compat.ts` — OpenAI-compatible (Groq, OpenRouter, Cohere, OpenCode Go; accepts optional `defaultHeaders`, used by OpenCode Go for `x-opencode-session`)

**Registry** (`src/lib/providers/index.ts`):
- Built from env vars at module load time
- `callWithFallback(prompt, preferredId?, disabledIds?, opts?: GenerateOpts)` — tries preferred first, falls back on 402 (provider wants billing), 404 (model retired), 408, 429, 5xx, network errors (no status) and per-provider timeout (`opts.timeoutMs`, else `AI_PROVIDER_TIMEOUT_MS`, default 25 s; the timed-out call is aborted through `GenerateOpts.signal`). Other 4xx are thrown. `GenerateOpts = { temperature?, effort?: "low", signal? }` (`effort` chỉ gửi tới provider có `supportsEffort`, hiện là Groq gpt-oss); `onFail(providerId, error)` 5th arg reports each failed provider
- `getRegisteredProviders()` — returns all configured providers
- Active providers: whichever env keys are set in `.env.local`

**Task router** (`src/lib/ai-tasks.ts`): `callTask({ task, prompt, provider?, disabledProviders?, temperature? })` → `{ text, providerId }`. Bọc `callWithFallback`, chọn provider theo `TASK_PROVIDER_MAP` (bảng tĩnh; chỉ `speaking-grade` và `writing-grade` ghim theo `GRADING_PROVIDER`) và ghi metric mỗi lần gọi. Timeout mỗi provider theo `TASK_TIMEOUT_MS`: 10 s cho task ngắn (`sentence-generation`, `vocab-exercise`, `sentence-grade`, `grammar-exercise`, `grammar-explanation`, `exam-explanation`, `exam-grade`, `vocab-context`, `speaking-roleplay`), 40 s cho `writing-grade`, còn lại 25 s. `AITaskName` → route: `word-generation` (generate-words), `vocab-batch` (generate-batch), `sentence-generation` (generate-sentence), `vocab-exercise` (generate-synonyms, generate-fillblank), `reading-generation` (generate-reading), `sentence-grade` (grade-sentence), `grammar-generation` (grammar-generate), `grammar-explanation` (grammar-examples), `grammar-exercise`, `exam-generation` (exam/generate-item), `exam-explanation` (exam/explain), `exam-grade` (exam/grade-open), `speaking-roleplay`, `speaking-grade`, `writing-grade`, `vocab-context`; `writing-feedback` chưa dùng.
- `ai-prompts.ts` — `PROMPTS: Partial<Record<AITaskName, PromptDefinition>>`, `getPrompt(task)`; chưa phủ hết task.
- `grade-stream.ts` (server) / `read-grade-stream.ts` (client) — `gradeStream` gọi `streamTask`, quét JSON đang đến bằng `createFieldScanner` để gửi từng field top-level ngay khi xong, rồi validate cả object (repair 1 lần) và gửi `done`; fallback provider chỉ chạy tới chunk đầu tiên (`streamWithFallback` trong `providers/index.ts`, `streamContent` trong `OpenAICompatProvider`; provider không stream trả cả khối 1 chunk). Chấm bài dùng `effort: "low"` mặc định (`GRADING_EFFORT=none` nhanh hơn, giá trị khác = tắt); chỉ provider `opencode` mặc định (không đặt `OPENCODE_MODEL`) nhận `reasoning_effort`. Test mock: `lib/test-support/grade-stream-mock.ts`.
- `ai-metrics.ts` — `recordMetric` (`attempts`, `outChars`, `repair`), `getMetrics`, `getAggregatedMetrics` (p50/p95, theo provider), `clearMetrics`; **in-memory theo server instance**, mất khi cold start — log `ai_call` là nguồn bền. Đọc qua `GET /api/admin/metrics`.
- `analytics.ts` — `track(event, params)` gửi event GA4 qua `sendGAEvent`; no-op nếu không phải production hoặc thiếu `NEXT_PUBLIC_GA_ID`; chỉ gửi số và id, không gửi nội dung người học. (Khác `track.ts`, gửi về `/api/track`.) `finishSession` gửi `study_session_complete` (`activity`, `duration_seconds`, `total_items`, `correct_items`), `exam_submit` (`exam`, `score` %, chỉ khi có kết quả), `speaking_attempt` (`mode`), `writing_submit` (`task_id`); `/review` gửi `vocab_review` (`word_count`, kể cả khi rời giữa chừng); `/pronounce` gửi `speaking_attempt` (`mode: pronounce`)
- `db.ts` — **server-only, edge-safe** (middleware import qua `shared-rate-limit.ts`): hai project Neon chạy song song, mỗi DB một vai. Env: `DATABASE_URL_A` (trống thì dùng `DATABASE_URL`), `DATABASE_URL_B`, `DB_LOGS` = `a|b` (mặc định `b`), `DB_USERDATA` = `a|b` (mặc định `a`), `USERDATA_FAILOVER=1`. Vai **logs** = bảng `events`, `unlock_attempts` (ghi nhiều, mất được); vai **userdata** = `sync_copies` (ghi ít, không được mất). Hai vai cùng một chữ = một DB như cũ; vai nào thiếu URL của DB mình thì dùng DB còn lại (local dev chỉ có `DATABASE_URL`). `getSql(role, {fetchOptions})` → client `neon()` hoặc null; `withDb(role, fn, {timeoutMs})`: khi lỗi hết hạn mức/không kết nối (HTTP 402, "exceeded the quota", fetch lỗi, timeout; lỗi SQL có mã SQLSTATE thì **không**) và DB kia có URL → logs chạy lại 1 lần trên DB kia và nhớ 10 phút trong bộ nhớ **từng instance**; userdata chỉ chuyển khi `USERDATA_FAILOVER=1` (mặc định tắt → ném lỗi, route trả 503), không nhớ. `dbFor(role)` = client tagged-template mà mỗi câu truy vấn đi qua `withDb`; `dbStatus()` cho `/admin` (`/api/admin/stats` trả thêm `db`: mỗi vai đang ở DB nào, có đang gánh thay không). **`sync_copies` không tự chép giữa hai DB**: đổi `DB_USERDATA` hoặc bật failover thì máy sẽ thấy kho trống/khác (mã đồng bộ cũ chỉ có ở DB cũ). Tạo bảng: `npm run db:schema a|b` (`scripts/db-schema.mjs`, đọc `.env.local`, chạy từng câu của `db/schema.sql`).
- `db-events.ts` — **server-only**, Neon Postgres (qua `db.ts`; `db(role = "logs")` trả client có failover, driver `@neondatabase/serverless` import lười). Bảng `events`, `unlock_attempts` và `sync_copies` (`db/schema.sql`; `db()` được export cho `unlock-limit.ts`). `events`: `kind` ai/page/done/use/time, `name`, `device`, `ms`, `ok`, `provider`, `fallback`, `repair`). `logEvent` (no-op nếu thiếu `DATABASE_URL`, không throw), `logEventAfter` (ghi sau response qua Next `after()`; `callTask` gọi mỗi lần), `getStats(days)`. Client gửi `page` (component `UsageTracker` trong layout, bỏ qua `/admin`) và `done` (`finishSession` → `track("done", type)`) qua `src/lib/track.ts` → `/api/track`. Chưa có job xoá dữ liệu cũ.
- `ai-usage.ts` — `summarizeAiUse(url, body, path, data?)` → `{name,input,output}` cho event `use`, gọi từ `aiFetch` (mọi lượt AI phía client). **Chỉ lưu tóm tắt**: chữ ≤200 ký tự giữ nguyên, dài hơn chỉ lưu độ dài; bài viết, bài nói, nhập vai, hội thoại dịch, ảnh không bao giờ lưu nội dung. Route không có trong danh sách thì không ghi: **thêm tính năng AI mới phải thêm vào đây và `AI_USE_LABEL`**. Lượt ghé = các event `time` của một máy cách nhau dưới 30 phút. Đổi `db/schema.sql` phải chạy trên DB trước khi deploy.
- `ai-json.ts` — `stripFences`, `parseAiJson(schema, …)` (Zod validate; dùng cho exam item).

**Supported providers** (env key → default model):
- `GEMINI_API_KEY` → `gemini-flash-lite-latest`
- `GROQ_API_KEY` → `openai/gpt-oss-120b`
- `OPENROUTER_API_KEY` → `nvidia/nemotron-3-ultra-550b-a55b:free`
- `COHERE_API_KEY` → `command-r7b-12-2024`
- `OPENCODE_API_KEY` → `glm-5.3-flash` (OpenCode Go gateway `https://opencode.ai/inference/go/openai/v1`; sends `x-opencode-session` from `OPENCODE_SESSION_ID` or a per-process generated id; override the API base with `OPENCODE_BASE_URL` — pay-as-you-go uses `https://opencode.ai/inference/openai/v1`)
- Cùng `OPENCODE_API_KEY`, thêm 3 provider (đăng ký sau `gemini`): `opencode-glm53` (`glm-5.3`, mở), `opencode-gpt6` (`gpt-6-luna`) và `opencode-haiku` (`claude-haiku-5-5`). Hai cái sau **khoá**: chỉ đăng ký khi có `OPENCODE_LOCK_PASSWORD`, `/api/providers` trả `locked: true`, và `callTask` gộp chúng vào `disabledProviders` khi request không có cookie mở khoá hợp lệ (`blockedProviderIds()` trong `src/lib/provider-lock.ts`, đọc cookie qua `next/headers`) — mọi route AI đều đi qua đây nên chặn ở một chỗ. Số đo: `docs/opencode-go-models-2026-11-23.md`
- Mistral đã bị bỏ khỏi registry: tài khoản chưa bật billing nên mọi call trả 402/429. Thêm lại block trong `buildRegistry` nếu bật billing.
- HuggingFace đã bị bỏ khỏi registry: account hiện tại không có credit (`canPay:false`, không PRO) nên mọi call trả 402. Thêm lại block trong `buildRegistry` nếu mua credit.

Model can be overridden via env: `GEMINI_MODEL`, `GROQ_MODEL`, etc.

Registry order (= thứ tự fallback, theo tốc độ đo 11/2026): `opencode` → `groq` → `cohere` → `openrouter` → `gemini` (~7 s, giữ chủ yếu cho dịch ảnh) → các model OpenCode phụ. `opencode` đứng đầu khi `OPENCODE_API_KEY` có mặt, nên nó là fallback mặc định khi client không gửi `provider`. `ProviderContext` cũng mặc định chọn `opencode` nếu localStorage chưa có `preferredProvider` (hoặc provider đó bị tắt); nếu không có OpenCode thì giữ thứ tự cũ.

**Client-side flow**: `useApiFetch` hook (reads `ProviderContext`) → POST with `{ provider, disabledProviders }` → API route → `callWithFallback` → sets `X-Provider-Used` header → `useApiFetch` updates context if provider changed.

**Thời hạn gọi AI** (`src/lib/ai-fetch.ts`): mọi lời gọi route AI từ trình duyệt đi qua `aiFetch` (cả `useApiFetch`): bỏ cuộc sau 40 s, hoặc 120 s cho sinh nội dung dài và chấm bài (danh sách `SLOW`), lỗi ném ra bằng tiếng Việt; `AbortSignal` của caller vẫn là `AbortError`. `/`, `/translate`, `/lookup` có nút "Huỷ". `lib/reveal.ts` cuộn tới kết quả (Gieo từ, Dịch, thẻ vừa lật ở `/review`).

---

## Flashcard Component (`src/components/Flashcard.tsx`)

4 study modes (tabs on card back):
- **study** — meaning + example sentence + synonyms/antonyms
- **write** — `WritingChallenge` (user writes a sentence, AI grades it)
- **fill** — `FillBlank` (fill-in-the-blank exercise)
- **dictation** — `DictationMode` (listen and type the sentence)

On first flip: fetches sentence + synonyms in parallel. Saved state is lazy (only after flip). Pronunciation button (`PronunciationButton`) floats on front face. Both faces are `.postcard`s; the front has a `.stamp` with the word's `Plant` (stage = `growthStage(learned?.mastery)`). Save button: "Gieo vào vườn" / "Đã gieo".

In **review mode** (`isReviewMode=true`): shows 4 review grade buttons — Quên (0), Khó (3), Được (4), Dễ (5) — instead of save. Prop `shortcuts` (set on the first card of `/review`, outlined in blue): Space/Enter flips, 1–4 grade; ignored while typing or when a button/link has focus; off when `learningProfile.shortcutsEnabled` is false. Optional prop `learned` (the `LearnedWord`): each grade button previews the stage and interval it would give (`fsrs(fsrsStateOf(learned), q)`). Updates the schedule via `reviewWord` and passes the quality to `onReviewed` for session tracking. `/review` cancels unfinished sessions on exit; its summary reports counts, accuracy (Được + Dễ), duration, and remaining due words.

---

## Learning languages (`src/lib/languages.ts`)

`LearnLang` = `en | zh | ja | ko` (Chinese is simplified). `LANG_INFO` has the Vietnamese label, native name, short code (EN, 中, 日, 한), voice code (`en-US`, `zh-CN`, `ja-JP`, `ko-KR`), HTML `lang` and reading name (pinyin, kana, romanization). localStorage `learningLanguages` (array, default `["en"]`, never empty) is set by `LanguagePicker` (sidebar + phone top bar) and read with `useLearningLanguages()`; `setLearningLanguages` fires a `learning-languages` window event.

- Words: `LearnedWord` and `BankWord` have `lang?` (missing = English), `reading?`, `conceptId?` (same meaning in other languages, generated together). Identity is `wordKey(lang, word)` everywhere (saving, review, delete, bank dedupe, backup merge), so 学生 zh and 学生 ja are separate words. `deleteLearnedWord(word, lang="en")`, `updateLearnedWord(lang, word, patch)` (merge + `updatedAt`, false nếu không còn từ), `reviewWord(word, q, now, lang="en")`, `getWordsForReview(langs?)`.
- Bank: `getUnseen/countBank/markBankWordsSeen/pickExcludeSample` take a language (default `"en"`). Concepts: `addConcepts`, `getUnseenConcepts(topic, langs, n)` (only concepts complete in every language), `countConcepts`, `markConceptsSeen`, `countAvailable(topic, langs)` (words for English only, concepts otherwise), `isEnglishOnly`, `sameLangs(a, b)` (order-free; missing = English), `emptyBatchMessage(received, persisted)` (home: AI gave nothing → retry message, storage full → backup hint, else topic exhausted).
- `/api/generate-words`: no `langs` or `["en"]` → the original word list; otherwise `{ concepts: [{ meaning, words: { en: {word}, zh: {word, reading} } }] }` with `exclude` per language. `/api/generate-sentence` with `lang` (not en) → `{ sentence, reading, translation }`; `/api/generate-synonyms` takes `lang`.
- Từ mới: English only keeps `FlashcardGrid`; several languages show `ConceptCard` (front: each language's word via `LangText` + 🔊; back: meaning + an example per language; "Gieo vào vườn" saves one word per language, waits for the examples ("Đang tải ví dụ…"), says "Đã có trong vườn" when every word exists, and shows "Không lưu được" with a retry on storage errors). `reviewWord`/`deleteLearnedWord` match by `wordKey` (case and spaces ignored), like `saveLearnedWord`. Quiz and Đọc hiểu work per language (see Practice below). The word job (`WordJob.langs`) generates concepts through the same generic `runWordJob`.
- Review: `Flashcard` takes `lang`/`reading` ("Cũng là" shows sibling words; typing modes work in every language). `/review` shows toggle chips per language with due words, preselected to the learning languages.
- Vườn từ, Thống kê: a "Ngôn ngữ" filter when saved words span several languages; GardenBed labels get the short code.
- Practice (phase 2): `lib/answer-match.ts` (`normalizeAnswer` (NFKC first, so full-width ．ｈｅｌｌｏ fold; 〜 ignored), `answersMatch(input, expected, lang, reading?)` (ja also accepts the word's kana reading, hiragana or katakana — FillBlank `wordReading`, vocab quiz), `answerTokens`, `similarityPct`; zh/ja compare without spaces/punctuation, en/ko by words) and `lib/speech-voice.ts` (`voicesFor`, `pickVoice`, `speakText` with optional onstart/onend; saved voice if it speaks the language, else exact match, else browser default; `voiceHint(lang)` explains a missing voice or no speech support, shown by DictationMode and Shadowing after ▶). Routes taking `lang` (English prompt unchanged when absent): `generate-fillblank` (non-en → `{sentence, reading, translation}`), `grade-sentence`, `generate-reading` (non-en adds `translation`), `vocab/context`, `speak/roleplay` (non-en adds `reading`; English prompt pinned by a Jest snapshot); `speech/transcribe` takes form field `language` and returns Whisper's `language`.
- Card modes (`WritingChallenge`, `FillBlank`, `DictationMode`) take `lang` for every language. `/vocab/quiz`, `/vocab/context`, `/speak/shadowing` and roleplay show a "Ngôn ngữ" `Segmented` when more than one language qualifies (quiz: ≥4 saved words, context: any saved word, shadowing/roleplay: learning languages); roleplay's language locks after the first message (later header-picker changes don't affect it); Shadowing hides its selector while recording or processing. `speech/transcribe` sends Whisper a simplified-Chinese prompt for `zh`. `parseWordInput` accepts any letters and CJK separators (，、；). `lib/vocab-quiz.ts`: `quizWords(words, lang)`, `quizLanguages`, `buildMCQ` (unique options). `lib/shadow-sentences.ts`: 8 sentences per language with reading and Vietnamese translation (English set unchanged). Từ mới with several languages: "Kiểm tra kiến thức" quizzes all shown words (distractors from the same language) and "Đọc hiểu" has one chip per language. `SpeakingRecord.lang`, `ConversationTurn.reading`.
- `PronunciationButton({ word, lang })` speaks with that language's voice; disabled with a hint when the device has none. `LangText` sets `lang` (correct Han glyphs) and the reading; CJK uses system fonts (Tailwind `sans`/`en` stacks).
- Translator (phase 3): `lib/translate.ts` — `TranslateLang` (`vi|en|zh|ja|ko`), `TRANSLATE_INFO` (adds `vi`), `TONES` (casual/polite/formal = Thân mật/Lịch sự/Trang trọng), `parseTranslation` (keeps known tones in order, one per tone, drops empty texts; null when none left), `getTranslatePair`/`setTranslatePair` (default auto→en), `addHistory`/`getHistory` (20, newest first, replaces same id or same text+to), `MAX_TRANSLATE_CHARS = 1000`. `/api/translate` (task `translation`): the AI detects the source, translates in three tones with culture-correct register (honorifics ja/ko, 您 vs 你 zh), `reading` for zh/ja/ko, `note` in Vietnamese, `vietnamese` meaning. `speakCode(text, voiceCode, settings)` reads any BCP-47 code (`speakText` delegates with `pickVoice`). `TranslationCard` (postcard per tone: text with `lang`, reading (IPA for en), example + Vietnamese meaning when present, note, 🔊, ⧉ copy status, "Gieo vào vườn" only for learn languages, saves `{ lang, reading, topic: "Dịch" }`; button shows "Đã gieo" / "Đã có trong vườn" (duplicate), storage errors show "Không lưu được"). Page and conversation call `fetchWithProvider(..., { auto: true })`: no `provider` is sent (the route picks Groq first) and `X-Provider-Used` does not change the learner's chosen provider; `disabledProviders` is still sent. The page keeps `resultPair`, the pair the shown results came from, so changing the selectors never relabels cards; cards are keyed by target+tone+text. History rows carry the source `lang`; history restores text, pair and results without an AI call.
- Translator (phase 4): `MicButton({ language, onText, onError, disabled?, label?, className?, onActiveChange? })` — tap to record, tap to stop, auto-stop at 60 s, posts to `/api/speech/transcribe`; empty or `noSpeech` transcript → "Không nghe rõ, nói lại nhé."; `onActiveChange(true/false)` brackets opening the mic through the transcript (a double tap starts one recording); starting a recording cancels `speechSynthesis` so the app's own read-aloud is not recorded. On `/translate` the transcript fills the box and translates (goes to history). `lib/image-resize.ts`: `fitSize(w, h, max = 1600)`, `shrinkImage(file)` → JPEG 0.8 data URL ("Không đọc được ảnh này." when undecodable). `PhotoTranslate({ to })`: 📷 file input (`accept="image/*" capture="environment"`), lines with `lang`, reading and 🔊; never written to history. `lib/translate.ts` adds `whisperLang`, `ImageLine`/`ImageTranslation`/`parseImageTranslation`, `ConversationPair`/`getConversationPair`/`setConversationPair`. Images and audio are never stored.
- Translator word suggestions: `lib/word-suggest.ts` — `fold` (bỏ dấu, đ→d, lowercase), `suggestFromList(list, text)` (khớp tiền tố không dấu với đuôi 3→1 từ cuối, ưu tiên đúng dấu rồi từ ngắn, tối đa 6, `{ word, start }`), `englishTail`, `applySuggestion` (thay từ `start`, thêm khoảng trắng), `loadViList()` (tải `public/dict/vi.txt` một lần; Viet39K của duyet/vietnamese-wordlist, GPL-2.0, ~38k từ), `fetchEnglish` (Datamuse `/sug`, không key; CSP `connect-src` có `https://api.datamuse.com`). `/translate`: nguồn `en` → Datamuse (lỗi/offline → danh sách vi); `vi` hoặc chữ có dấu → danh sách vi; Tự nhận + chữ không dấu → trộn 3 vi + Datamuse; zh/ja/ko không gợi ý; debounce 200 ms. `sw.js` cache-first `/dict/` nên dùng được offline sau lần tải đầu.

## Topics (`src/lib/topics.ts`)

`RANDOM_TOPIC = "Random"` is the "Ngẫu nhiên" chip in `TopicSelector`: no theme, the AI picks useful words across many everyday areas (`generateWords` swaps the topic phrase for that instruction). It is stored in the word bank like any topic, and `pickExcludeSample("Random")` excludes words from every topic. `DEFAULT_TOPICS` and `topicLabel(topic)` (Vietnamese label) are used by `TopicSelector`, `Flashcard`, `/`, `/history`, `/stats`.

## Custom Topics (`src/lib/custom-topics.ts`)

- `getCustomTopics()` — reads `localStorage["customTopics"]`
- `saveCustomTopic(topic)` — appends (deduplicates, case-insensitive, trims)
- `deleteCustomTopic(topic)` — removes by exact string match

Built-in topics (`"Daily Communication"`, `"TOEIC"`) are hardcoded in `TopicSelector.tsx` and cannot be deleted.

## Grammar Topics (`src/lib/grammar-storage.ts`)

- Built-in topics live in `STATIC_GRAMMAR_TOPICS` (`src/lib/grammar-data.ts`)
- `getUserGrammarTopics()` — reads `localStorage["grammarTopics"]`; returns `[]` on SSR or malformed JSON
- `saveUserGrammarTopic(topic)` — appends or updates by `id`
- `/grammar` combines static topics with user topics; AI-generated topics are saved locally

---

## Stats (`src/lib/stats.ts`)

- `getWordsPerDay(days)` → `DailyWordCount[]` — word counts from `learnedWords`
- `getTopicDistribution()` → `{ topic, count }[]`
- `getCalendarData(weeks)` → `CalendarDay[]` — heatmap levels 0–3
- `getStudyTimePerDay(days)` → `DailyStudyTime[]` — reads `localStorage["studyTime"]`, converts seconds → rounded minutes, fills missing days with 0

- `getWordsForDate(date)` — từ học trong ngày local `date`

```ts
interface DailyStudyTime { date: string; minutes: number; }
```

`src/lib/stats-skills.ts`: `weeklyBands(weeks = 12)` → band L/R/S/W theo tuần (TOEIC chuẩn hoá về 0–9); `skillRadar()` → accuracy 4 kỹ năng từ session gần nhất. Xem thêm streak / weekly report / mastery timeline ở mục Data Models.

---

## Skill Mastery (`src/lib/mastery.ts`, `src/lib/mastery-all.ts`)

`mastery.ts` holds the pure scoring functions (`computeSkillMastery`, decay-weighted accuracy) and the `skillMasteryCache` localStorage read/write (`getCachedMastery`/`saveMasteryCache`). It only knows about attempts `{ correct, at }[]` per category — it has no knowledge of where those attempts come from.

`grammar-progress.ts` computes and caches the `grammar` skill itself (called after quiz attempts).

`mastery-all.ts`'s `recomputeMastery()` computes the other five skills (`vocabulary`, `reading`, `listening`, `speaking`, `writing`) from their live source data each time it's called — `exam-storage.ts` attempts split by TOEIC/IELTS part into reading vs listening, `speaking-storage.ts`/`writing-storage.ts` records (feedback ≥ 6/9 = correct), and `learnedWords` (`mastery` star ≥ 3 = correct) — merges in the cached `grammar` entry, and persists the merged cache. `/today` and `/path` call `recomputeMastery()` rather than reading the cache directly, so a skill only appears once it has data.

---

## Spaced Repetition (`src/lib/storage.ts`)

- `getWordsForReview()` — returns words where `nextReviewAt <= now`
- `reviewWord(word, quality: 0|3|4|5, now?)` — FSRS trong `src/lib/srs.ts`: `fsrs(prevState | undefined, quality)` → `{ stability, difficulty, lastReviewedAt, intervalDays, nextReviewAt }`. Quên → ôn lại sau 1 ngày; còn lại interval = ngày tới khi khả năng nhớ còn 90% (= stability). Lưu `stability`, `difficulty`, `lastReviewedAt`, `reviewInterval`, `nextReviewAt`, `mastery`, `updatedAt`.
- Thẻ cũ lên lịch bằng SM-2 được chuyển khi ôn lần đầu (`fsrsStateOf`): stability = `reviewInterval`, difficulty = `10 − (easiness − 1.3) × 5` (EF 2.5 → 4), `lastReviewedAt` = `nextReviewAt − interval`. Thẻ chưa ôn lần nào được coi là mới.

---

## Data Transfer / Backup (`src/lib/data-transfer.ts`)

Không dùng Supabase hay backend nào. Toàn bộ dữ liệu nằm trong localStorage của trình duyệt.

- `exportData()` → JSON string `{ app: "english-study", version: 1, exportedAt, data: { key: value } }`, giữ nguyên raw string của từng key. Bỏ qua key runtime (`syncKey`, `syncFailedQueue`, `syncCode`, `syncState`, `backupReminderSnoozedUntil`, `retentionRanOn`, `studyReminderSnoozedOn`, `wordJob`).
- `importData(json)` → validate `app`/`version`/`data`, ghi đè từng key có trong file; key không có trong file được giữ nguyên. Trả `{ imported, skipped }`.
- `clearAllData()` → xoá mọi key của app (trừ key runtime), trả số key đã xoá.
- `backupFileName(date?)` → `english-study-backup-YYYY-MM-DD.json`.
- `mergeData(json)` → **nhập gộp**: không ghi đè cả key. Danh sách bản ghi gộp theo từng mục (định danh: `id`; `learnedWords` theo `word`, `wordBank` theo `word` chuẩn hoá, `dailyChallenge` theo `date`, `reportedQuestions` theo `questionId`, `grammarBookmarks` theo `topicId:subRuleId`, `masteryTimeline` theo `date:skill`, `examTagAccuracies` theo `tag`), bản có mốc thời gian mới hơn (`updatedAt` → `finishedAt` → `createdAt` → `learnedAt` → `startedAt` → `reportedAt` → `at`) thắng, hoà thì giữ bản trên máy. `examTagAccuracies` lấy bản có `total` lớn hơn, `dailyChallenge` ưu tiên `completed`, `wordBank` giữ `seenAt` nếu một bên đã đánh dấu. Mảng chuỗi (`customTopics`) hợp nhất; `studyTime` lấy số giây lớn hơn mỗi ngày; `examBank` gộp theo từng bank key; `lastSpeakingAt`/`lastWritingAt`/`lastBackupAt` lấy mốc sau. `learningSessions`, `examAttempts`, `speakingSessions`, `writingSubmissions` sắp lại mới nhất trước. Cài đặt, hồ sơ, cache giữ giá trị trên máy, chỉ điền key còn thiếu. `mergeData(json, { sync: true })` (đồng bộ): giá trị trên máy hỏng/sai kiểu bị thay bằng bản gửi tới, và tombstone trong `deletedItems` được áp (mục bị xoá sau mốc của nó thì bỏ; danh sách không có định danh riêng thì nhận diện theo `id`, giống lúc gộp). Gộp từ file và `importData` coi là khôi phục: mục có trong file được đánh dấu không còn xoá. `deletedItems` gộp theo từng mục, `at` sau thắng. `learnedWords` định danh theo `word` viết thường, bỏ khoảng trắng. `grammarRoadmap` giữ bản nhiều sao hơn / đã vượt bậc (không theo `updatedAt`); `lookupHistory` sau gộp xếp mới trước và cắt còn 20.
- `downloadBackup(json)` tải file và ghi `lastBackupAt`; `markBackedUp()`, `needsBackup()` (có dữ liệu học và chưa sao lưu trong `BACKUP_REMIND_DAYS` = 7 ngày). `storageUsage()` → byte ước tính của localStorage (2 byte/ký tự), key lớn nhất trước; `LOCAL_STORAGE_LIMIT` = 5 MB.
- UI: Settings → tab **Dữ liệu** (`src/app/settings/page.tsx`) — xuất file, nhập file chọn **Gộp từ file** (`mergeData`) hoặc **Thay thế bằng file** (`importData`, có confirm) rồi reload, **Dung lượng** (thanh % trên ~5 MB, cảnh báo ≥80%, 3 mục lớn nhất), xoá toàn bộ (confirm 2 bước). `clearAllData` xoá tường minh `wordJob` dù nó nằm trong danh sách runtime bị bỏ qua.
- `BackupReminder` (trong `layout.tsx`, đầu vùng nội dung): banner nhắc sao lưu khi `needsBackup()`; "Xuất file sao lưu" tải ngay, "Để mai" ghi `backupReminderSnoozedUntil` (+1 ngày). `BackupReminder` và `StudyReminder` ẩn trên `/review`.
- Đồng bộ giữa máy: xem **Device sync**.

## Device sync (`src/lib/sync.ts`, `src/app/api/sync/route.ts`)

Không cần tài khoản. "Bật đồng bộ" tạo `syncCode` (16 byte ngẫu nhiên, hex); máy khác nhập mã (bỏ qua gạch, hoa/thường). id gửi server = sha256("id:"+mã), khoá AES-GCM = sha256("key:"+mã) → server không đọc được dữ liệu lẫn mã. Dữ liệu = file sao lưu chỉ gồm `SYNC_KEYS` (từ, ngân hàng từ, chủ đề, ngữ pháp, sổ lỗi, phiên học, thời gian học trừ hôm nay, thử thách ngày, đề thi, bài nói không kèm `audioId`, bài viết, hồ sơ, ngôn ngữ, tiến độ lộ trình `grammarRoadmap`, `sentenceCards`, `lookupHistory`, `deletedItems`…), gzip rồi mã hoá. Bảng Neon `sync_copies` (DB của vai `userdata`, xem `db.ts`) `(id, version, data, at)`; giữ bản mới nhất mỗi ngày trong 7 ngày.
- `syncNow()` (một lượt chạy chung): kéo bản mới (gửi `have` khi máy không đổi để khỏi tải lại) → giải mã → `mergeData(…, {sync:true})` → đẩy nếu dữ liệu đổi (hash so với `syncState`) hoặc server cũ hơn; 409 → làm lại (tối đa 4 lần). Ghi máy lỗi (bộ nhớ đầy) hoặc bản server hỏng → dừng, không đẩy. Mọi lỗi chỉ ghi `syncState.error`, dữ liệu máy không đổi. Trả `true` khi có dữ liệu từ máy khác.
- `enableSync`, `joinSync(code)`, `disableSync` (chỉ xoá mã trên máy), `syncHistory()` / `oldCopy(version)` (tải bản cũ thành file sao lưu).
- UI: `SyncPanel` đầu tab Dữ liệu; `AutoSync` trong layout đồng bộ 3 s sau khi mở, mỗi 3 phút và khi ẩn/hiện app, có dữ liệu mới thì hiện banner "Tải lại". `BackupReminder` ẩn khi đồng bộ đang bật và không lỗi.
- Giới hạn: ôn cùng một từ trên hai máy offline thì giữ bản mới hơn; phút học hôm nay sang hôm sau mới đồng bộ; bản ghi âm không đồng bộ; mất mã và mất hết máy thì không lấy lại được; chưa có nút xoá dữ liệu trên server.
- `exam_items`: đề sinh ra chỉ lưu local trong `examBank`; không còn kho đề dùng chung trên server.

---

## Study reminders (`src/lib/reminders.ts`)

Không cần server. `studyNudge(reminderTime, now?)` trả `{ dueWords, dueSentences, streak }` khi: có từ đã lưu hoặc thẻ câu, chưa có phiên học **hoàn thành** hôm nay (`isStudySession`: tra từ và dịch không tính; theo `learningSessions`, không dùng `studyTime` vì timer chạy cả khi chỉ mở app), đã qua giờ `learningProfile.reminderTime` (mặc định `"20:00"`), và chưa bấm "Để mai" hôm nay (key `studyReminderSnoozedOn`). `StudyReminder` (trong `layout.tsx`, trên `BackupReminder`) hiện banner với nút "Ôn tập ngay" / "Xem kế hoạch hôm nay" và "Để mai". `buildReminderIcs(time, appUrl)` tạo sự kiện lịch lặp hằng ngày (giờ local, bắt đầu từ ngày mai, có `VALARM`), tải từ Cài đặt → Hồ sơ → "Tải file lịch nhắc học (.ics)".

## Data retention (`src/lib/retention.ts`)

`RETENTION_DAYS` = 90. `pruneOldData(now)` xoá: `learningSessions` có `startedAt` cũ hơn 90 ngày; item trong `examBank` có `createdAt` cũ hơn 90 ngày (trừ item gắn với lỗi exam chưa resolve, để "làm lại" vẫn chạy; bank key rỗng thì bỏ); và bản ghi âm của `speakingSessions` cũ hơn 90 ngày (bỏ `audioId` khỏi bản ghi, giữ điểm và transcript; blob xoá bằng `deleteAudio(ids)` trong `audio-store.ts`). Giữ nguyên: từ đã lưu, sổ lỗi, điểm, bài viết, `examAttempts`, `studyTime`. `runRetention()` chạy tối đa 1 lần/ngày (key `retentionRanOn`), gọi từ `DataRetention` trong `layout.tsx` sau 2 giây. Hệ quả: `/activity`, streak dài nhất và các thống kê đọc `learningSessions` chỉ còn 90 ngày gần nhất. `RetentionNotice` báo việc này ở `/review`, `/history`, `/activity`, `/speak/history`.

## Key Constraints

1. **API keys are server-side only.** Never import `src/lib/providers/` or `src/lib/gemini.ts` from client components. Only API routes (`src/app/api/*/route.ts`) call them.
2. **`src/lib/gemini.ts`** is a legacy thin wrapper still used by some tests; new routes use `src/lib/providers/`.
3. **No auth / no user accounts.** Learning data lives in localStorage (Neon chỉ chứa event giám sát ẩn danh cho `/admin`); backup/chuyển máy bằng file JSON (Settings → Dữ liệu).
4. **Firebase is hosting only.** No Firebase Firestore/Auth/Functions used. Config in `firebase.json` and `.firebaserc`.
5. **PWA**: production-only service worker `public/sw.js`, manifest `src/app/manifest.ts`. Core offline assets are mandatory; all static learning pages (incl. `/translate`, `/translate/conversation`, `/translate/phrases`) and built-in dynamic tasks are best-effort precached, so an optional route outage does not prevent installation. Navigations are network-first (5s timeout applies to time-to-headers only) and are answered immediately; the page HTML and its JS/CSS are cached afterwards via `event.waitUntil`, so caching never delays a navigation. JS/CSS/icons are cache-first. HTML is cached by pathname + search; RSC/Flight responses are never mixed with HTML, and successful Next Link/RSC requests warm the separate full-document cache. Next 14 falls back to document navigation if Flight fails offline. Visited pages cache their JS/CSS too (in the background). Asset downloads are deduplicated; retain the previous cache for older tabs. AI/API requests are not cached; offline supports saved vocab review, static grammar, cached exam questions, local history and writing drafts. See `docs/pwa.md`.

---

## Component Map

| Component | Purpose |
|---|---|
| `StageCensus` | Row of 6 plants with the number of saved words at each stage (`/history`, `/stats`) |
| `Plant` | SVG of a word's growth stage 0–5 (Hạt, Mầm, Lá, Bụi, Nụ, Hoa = mastery stars); exports `STAGE_NAMES`, `growthStage(mastery)` |
| `GardenBed` | `/today`: the 12 most recently saved words as plants on soil labels; due words are thirsty (yellow drop and rim); "Tưới N cây" links to `/review` |
| `FlashcardGrid` | Renders word grid, passes `onFlip` counter up |
| `TopicSelector` | Preset + custom topics; custom topics have a × delete button |
| `QuizMode` | Multiple-choice quiz over current word set |
| `ReadingMode` | Reading passage with comprehension questions |
| `WritingChallenge` | User writes a sentence; calls `/api/grade-sentence` |
| `FillBlank` | Displays fill-in-the-blank; validates answer |
| `DictationMode` | Plays TTS; user types what they hear |
| `GrammarSidebar` | Topic list + add-topic form for desktop `/grammar` |
| `GrammarContent` | Displays grammar rules, formulas, static/AI examples, and exercise buttons; each example has a "+ Ôn tập" toggle (`aria-pressed`, "✓ Ôn tập" when in the deck) that adds/removes a `SentenceCard` |
| `SaveCorrection` | Nút "Lưu để ôn" cho câu được sửa (roleplay, kết quả bài viết) → `addSentenceCard(correctionSource(...))`; "✓ Đã lưu để ôn" khi đã có thẻ |
| `SentenceReviewCard` | Review card for a grammar sentence: sentence front, "Câu này dùng quy tắc gì?" (a saved correction: "Câu này sửa thế nào?") flips to rule name/formula/explanation, then Quên/Khó/Được/Dễ → `reviewSentenceCard` |
| `GrammarExercise` | Inline fill-in-the-blank or MCQ answer checking |
| `PronunciationButton` | Web Speech API TTS button |
| `StudyReminder` | Banner nhắc học khi đã qua giờ nhắc mà hôm nay chưa hoàn thành phiên học nào; "Để mai" ẩn tới mai |
| `PetCat` · `PetCatArt` | Mèo Cam, mount trong `layout.tsx`: hình SVG ở `PetCatArt`, chuyển động CSS `.pet-*` trong `globals.css`. Chạy khắp màn hình (`pickSpot`: ưu tiên ngồi trên mép `.panel`/`.postcard`/`.rounded-3xl`, chỉ nghỉ ở chỗ `isFree` = không đè nút hay chữ; cuộn trang làm mèo đè nút/chữ thì tự tránh). Lúc rảnh: ngồi, liếm lông, vờn len, vươn vai, lăn; đuổi bướm. Ngủ khi hôm nay chưa có phiên học (`petStatus`); chạm thì nói một câu (`petLine`); kéo để nhấc sang chỗ khác; nhảy mừng 5 s khi nghe sự kiện `study-finished` (do `finishSession` phát). Ẩn khi đang gõ và ở trang đang làm bài (`isBusyPath` trong `lib/pet.ts`: thêm trang làm bài mới thì thêm vào đây), ở đó chỉ hiện để mừng. Reduced motion: ngồi yên. Bật/tắt ở Cài đặt → Hồ sơ, key `petOff` (`"1"` = tắt; không đồng bộ giữa các máy) |
| `StreakCalendar` | 26-week calendar heatmap |
| `VoiceSettingsTab` | Voice picker + sliders |
| `FirebaseInitializer` | Initializes Firebase analytics in the browser when config is available; skipped when `NEXT_PUBLIC_GA_ID` is set (both are GA4, visits would count twice) |
| `AnalyticsGate` | Bọc `<GoogleAnalytics>` trong layout (chỉ production + có `NEXT_PUBLIC_GA_ID`); không render ở `/admin` và đặt cờ `ga-disable-<id>` để gtag đã tải cũng không gửi ở `/admin`; gửi `page_view` mỗi lần chuyển trang trong app (trang đầu do GA tự gửi, `page_location` bỏ query string). Phải tắt "Page changes based on browser history events" trong Enhanced Measurement, nếu không có thể đếm đôi |
| `ProviderBadge` | Shows current AI provider name |
| `HeaderTimer` | Sidebar/top-bar timer: shows today's study time or countdown; click to pause/resume; ＋ button opens SetCountdownModal; TimeUpModal shown when countdown ends |
| `charts/StudyTimeChart` | Bar chart — study minutes per day for last 30 days |
| `charts/ExamAccuracyChart` | Bar chart — weekly exam accuracy % for last 4 weeks |
| `charts/WeaknessRadar` | Radar chart — exam accuracy % grouped by QuestionType |
| `charts/BandTimelineChart` | Line chart — weekly speaking/writing/listening/reading band scores (last 12 weeks) |
| `charts/SkillRadar` | Radar chart — L/R/S/W skill accuracy % from recent sessions |
| `ExamRunner` | Items are passed through `withJudgementOptions` (`lib/exam/scoring.ts`) on load, so True/False/Not Given and Yes/No/Not Given questions get three choice buttons with a canonical answer. Stateful exam engine — phases: `loading → ready → running → reviewing → done` (+ `error`); falls back to the local bank when offline/API fails (without a topic filter), or displays an error rather than leaving a loading spinner; accepts `forceComplete` prop to transition directly to reviewing on timer expiry (mock mode); dispatches `LOADING_ERROR` when all API fetches fail; the ready screen names parts whose fresh generation failed (served from the bank, or left out) |
| `DueBadge` | Client component — live count of due cards (words + grammar sentence cards) badge next to "Ôn tập" nav link, updates every 60 s |
| `DiaryCalendar` | Interactive 26-week heatmap calendar for /diary; purple color levels 0–3; click cell opens DayDrawer |
| `DayDrawer` | Slide-in right drawer for /diary; shows daily word list (expandable) + study minutes + prev/next nav |
| `AppNavigation` | Desktop grouped sidebar; phone top bar + bottom tab bar with "Thêm" sheet; timer, provider badge, due badge (marker yellow) |
| `UsageTracker` | Gửi 1 event `page` ẩn danh mỗi lần đổi route và event `time` (ms trang hiển thị) khi rời/ẩn trang (trừ `/admin`); render null |
| `ServiceWorkerRegistration` | Production worker registration; installs through `beforeinstallprompt` when available, native installation instructions otherwise (dismissible with ✕, remembered in `pwaInstallDismissed`); standalone detection and optional persistent storage request; offline notice; updates apply automatically: `sw.js` calls `skipWaiting()` on install, and after a `controllerchange` that replaced an existing worker the page reloads on the next route change (`usePathname`), never mid-page |
| `ExamTimer` (prop `enabled`; mock timer starts via `ExamRunner.onRunning`, not while items load) · `ListeningPlayer` · `PassageReader` · `QuestionCard` | Thành phần của exam engine. Trang động (`[id]`/`[part]`) là client component đọc tham số bằng `useParams()` (countdown, phát TTS, đoạn đọc, thẻ câu hỏi) |
| `exam/ReportQuestionModal` | Báo câu hỏi lỗi (lý do + ghi chú) → lưu `reportedQuestions` (max 200) và `removeItemFromBank(itemId)` để câu đó không ra lại khi luyện |
| `MistakeWords` | Nút "+ từ" thêm vào ôn tập trên `/mistakes` và `/exam/mistakes` (`lib/mistake-words.ts`: từ khoá của câu exam trong `examBank`, nếu không thì đáp án đúng khi là từ/cụm ≤3 từ; bỏ từ đã học; nghĩa = phần giải thích) |
| `SyncPanel` · `AutoSync` | Bật/kết nối/tắt đồng bộ, "Đồng bộ ngay", tải bản cũ · đồng bộ nền + banner "Có dữ liệu mới từ máy khác" (xem Device sync) |
| `BackupReminder` | Banner nhắc xuất file sao lưu (≥7 ngày, có dữ liệu học); "Để mai" ẩn 1 ngày |
| `DataRetention` · `RetentionNotice` | Chạy `runRetention()` mỗi ngày (không render gì) · dòng thông báo xoá dữ liệu sau 90 ngày |
| `LinkList` | Titled list of destinations in one bordered card (rows divided by rules, chevron); used by `/exam`, `/speak`, `/write` |
| `Segmented` | Single-choice segmented control (`role=radiogroup`); used by `/exam` (kỳ thi, trình độ), `/stats` tabs, `/today` minutes, `/settings` tabs, `/mistakes` + `/exam/mistakes` + `/history` filters |
| `ImportWords` · `QuizCard` | Bulk import từ; thẻ quiz dùng chung |
| `WordBankPanel` | Trang chủ: số từ chưa học, chọn mốc 100/300/1.000 và bắt đầu job; job chỉ là "của bảng" khi cùng chủ đề **và** cùng ngôn ngữ (`sameLangs`); khoá khi job khác đang chạy |
| `WordJobStrip` | Dải tiến trình job trên mọi trang (`Dừng`/`Chạy tiếp`/`Huỷ`); đếm "từ" cho tiếng Anh, "nghĩa" cho nhiều ngôn ngữ; `WordJobStripConnected` mount trong `layout.tsx` |
| `TranslationCard` | Bưu thiếp một sắc thái dịch: câu + `lang`, cách đọc, ghi chú, 🔊, ⧉, "Gieo vào vườn"; đích `vi` + prop `source`: hiện từ gốc kèm phiên âm và "Gieo từ gốc" (nghĩa = `vietnamese`; ví dụ chỉ lưu khi chứa từ gốc), nguồn dài hơn `isSeedable` (6 từ en/ko, 10 chữ zh/ja) thì hiện hướng dẫn thay nút |
| `MicButton` | Nút 🎙 bấm để nói/bấm để dừng (≤ 60 s), gửi Whisper, trả văn bản + ngôn ngữ |
| `PhotoTranslate` | Nút 📷 dịch ảnh: thu nhỏ ảnh, gọi `/api/translate/image`, liệt kê từng dòng + bản dịch |

---

## Context Providers

### `ProviderContext` (`src/contexts/ProviderContext.tsx`)

`ProviderContextProvider` wraps the app. Exposes:
- `currentProvider` — active provider id
- `availableProviders` — fetched from `/api/providers` on mount
- `setProvider(id)` — sets preferred provider (persisted to localStorage)
- `disabledProviders` — list of opted-out provider ids
- `toggleProvider(id)` — enable/disable; auto-switches away if current is disabled
- `unlocked` — có cookie mở khoá (chỉ hỏi `GET /api/providers/unlock` khi danh sách có provider `locked`)
- `unlock(password)` → `null` hoặc thông báo lỗi; `lock()` — xoá cookie, chuyển khỏi provider khoá nếu đang dùng
- Settings hiện form mật khẩu cho dòng khoá (`UnlockForm`) và nút "Khoá lại"; `ProviderBadge` ẩn provider khoá khi chưa mở khoá

### `WordJobContext` (`src/contexts/WordJobContext.tsx`)

Mount trong `ProviderContextProvider` (cần `useApiFetch`) và ngoài `TimerContextProvider`. `useWordJob()` trả `{ job, count, wordsPerMinute, isOwner, startJob(topic, target, langs?, level?), pauseJob, resumeJob, cancelJob }`. `level` (chỉ tiếng Anh) được gửi lên API, gắn vào từ mới và dùng khi đếm (`countAvailable(topic, langs, level)`); bảng của bậc khác không coi job đó là của mình; thanh tiến trình ghi "từ B1". Vòng lặp chạy qua `runWordJob`; `fetchBatch` gọi `/api/generate-words` với `exclude`/`count`/`knownCount` và `AbortController`. Job dở của lần mở trước trở về `paused` (khoá cũ, hoặc khoá của chính tab sau reload — `tabId` giữ trong `sessionStorage`) để người dùng bấm "Chạy tiếp"; tab khác thấy heartbeat mới thì chỉ hiển thị tiến trình.

### `TimerContext` (`src/contexts/TimerContext.tsx`)

`TimerContextProvider` wraps inside `ProviderContextProvider` in `layout.tsx`. A single `setInterval` refreshes timer state from wall-clock timestamps. Countdown uses an absolute deadline, catches up on visibility/pageshow, and manual pause freezes its remaining time. Study time counts only while running and visible. Exposes via `useTimer()`:

```ts
todaySeconds: number          // total seconds studied today (increments while isRunning)
isRunning: boolean            // false when paused
isCountdownMode: boolean      // true when countdownRemaining !== null
countdownTarget: number|null  // original duration of the active countdown session (kept until clearTimeUp)
countdownRemaining: number|null  // seconds left; null when not in countdown
showTimeUp: boolean           // true when countdown just hit 0

pause()                       // stops the interval
resume()                      // restarts the interval
startCountdown(seconds)       // sets countdownTarget + countdownRemaining, resumes timer
stopCountdown()               // cancels countdown without triggering time-up modal
clearTimeUp()                 // dismisses time-up state, clears countdownTarget
```

Persistence: writes `todaySeconds` to `localStorage["studyTime"][YYYY-MM-DD]` with 5 s debounce, flushes on hidden/pagehide/unmount. Reads on mount to restore today's value. `src/lib/useCountdown.ts` is shared by ExamTimer, writing tasks and IELTS speaking prep/recording; it derives remaining seconds from a deadline, checks visibility/pageshow after suspension, and resets to the full duration while disabled so a later run does not start at 0. Recording chooses a supported MediaRecorder MIME type, preserves it in Blob/file upload through transcription, releases microphone tracks on failure/unmount, and handles late permission results after disposal.

---

## Testing

Jest + `@testing-library/react`. Config: `jest.config.ts` + `jest.setup.ts`. Tests live alongside source in `__tests__/` folders. Run: `npm test`.


## Theming

- **Design tokens** ("Vườn bưu thiếp": each word is a postcard, the garden shows progress): RGB triplets in `globals.css` per `data-theme` — `paper` (mint page), `card`, `ink`, `muted`, `rule`, `primary` (leaf green, +`strong`, `soft`, `text` = readable green on paper/card), `marker` (sun yellow — only for what needs the learner now: due counts, thirsty plants), `margin` (coral; errors), `soil` (plant labels, grove ground). Tailwind: `bg-paper`, `text-primary-text`, `bg-soil`… plus fixed `deep` (#17332a, ink on yellow pills). Old `blue/purple/violet/indigo` classes map to Tailwind green, `gray` to neutral. Use tokens for new UI; never hardcode hex.
- Status tokens: `ok`, `warn`, `margin` each with `-soft` (`bg-ok-soft`, `text-margin`). styled-jsx and inline styles use `rgb(var(--token))` — no hex, and no `:root[data-theme="dark"]` overrides (tokens already switch).
- Shared classes (globals.css `@layer components`):
  `page` (max-w-3xl column) / `page-wide` (max-w-6xl), `page-title` (h1, Baloo 2 extrabold), `page-lead`, `section-title`, `panel` (rounded-3xl card), `btn` (pill) + `btn-primary` / `btn-secondary`, `field` (input/textarea).
- **Type** (`layout.tsx`, next/font with the vietnamese subset): `font-sans` = Lexend (UI), `font-display` = Baloo 2 (headings, brand), `font-en` = Fraunces — set English study content (words, example sentences, formulas, passages) in `font-en`.
- `.postcard`: airmail-striped border around an always-light card (light tokens forced inside, also in dark mode). `.stamp`: perforated stamp box for a `Plant`. `.marker-stroke`: highlighter behind a short number. Also used for exam question prompts and reading passages (`QuestionCard`, `PassageReader`), the IELTS speaking cue card and upgraded answer, the roleplay intro, the writing prompt and the band-8 model answer. styled-jsx pages use pill buttons (999px, min 44px) and 1rem/1.5rem card radii like the Tailwind classes.
- Phone chrome: floating rounded tab bar (`bottom-3`, sprout/watering-can icons), `.app-content` bottom padding 6.5rem, `.pwa-status` above it. Theme colours #eef6f0 / #0e1f19 (`lib/theme.ts`, `manifest.ts`).
- **Brand**: app name "ThankZ English" (manifest short name "ThankZ"). Nav shows `public/brand/mark.png` (TZ mark cropped from the logo kit, transparent) plus the name as HTML text (Z in `text-warn`/`dark:text-marker`). Icons/favicon come from `docs/design/logo/ThankZ_English_Logo_Kit/public`. Internal ids keep the old name on purpose: `BACKUP_APP = "english-study"` (old backups still import), SW `CACHE_PREFIX`, reminder ICS `UID`.
- `data-theme` is the resolved theme; `dark:` follows it. The old class re-map blocks were removed: use tokens only (no `bg-white`, `text-gray-*`, `text-white` on transparent backgrounds). `.chip`/`.chip-on` = pill toggles, `.choice` + `-right`/`-wrong`/`-dim` = quiz answers. `/history` is "Vườn từ" (plants per word, stage census, "Cần tưới"); `/path` is a stepping-stone path.
- `dark-surface` keeps light text on deliberately dark elements in light theme; `keep-light` keeps a light button in dark theme.
- Rule when adding UI: text/background must read in **both** themes (contrast ≥3; `e2e/contrast.e2e.js`).
- Limits: `apple-mobile-web-app-status-bar-style` and manifest `theme_color` are static (#0e182b).

## Storage resilience

- Anything that runs during render or in an effect (providers, `DueBadge`, timer, session tracking, mastery cache, mistake migration) must never throw when `localStorage` is blocked (`SecurityError`), full (`QuotaExceededError`) or holds a value of the wrong top-level type. Use `lib/safe-json.ts` (`readStored`, `readString`, `asArray`, `asObject`) for reads and wrap writes in `try/catch`.
- Writes triggered by a user action may surface an error to the user (e.g. the writing draft warning); they must not be silently swallowed unless the data is a cache.
- `app/error.tsx` and `app/global-error.tsx` are the last-resort boundaries (a retry button instead of a blank page or a React update loop).

## E2E tests

`e2e/` holds a browser suite (Node test runner + puppeteer-core, `npm run e2e`, needs `npm run dev` and Chrome). Run it after UI, theming, storage or AI-error-handling changes; see `e2e/README.md`. Jest ignores it (files are named `*.e2e.js`). `pwa.e2e.js` needs a production server (see README); `npm run e2e` skips it; run `npm run build && npx next start -p 3100`, then `npm run e2e:pwa`.
