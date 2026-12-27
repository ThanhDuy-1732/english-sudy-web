# Soát kỹ thuật ThankZ English (2026-12-25)

Commit `ef2e9f2`. Chỉ đọc và phân tích, không sửa mã.
Nhãn: **[KC]** đã kiểm chứng (lệnh, file:dòng, API). **[SL]** suy luận từ mã, chưa tái hiện.

## Kết luận

1. **Mã khoẻ.** Test, kiểu, lint, build đều qua trên Node 22.
2. **DB A hết hạn mức nhiều khả năng chủ yếu do `qr-app`, không phải app này [SL].** `qr-app` dùng chung DB A và được cron 5 phút của app `dashboard-web` gọi vào. Chưa mở cron-job.org để xác nhận.
3. **Đồng bộ trên production đang ghi được vào DB B**, không phải chờ tới 01/01, và sẽ không tự quay về A. Rủi ro còn lại là đổi tay về A ngày 01/01; nên giữ ở B. Dữ liệu cũ của A chưa có ở B.
4. **Next 15 hết bản vá bảo mật ngày 31/01/2027.** Đang thiếu bản vá bảo mật 15.5.31. Đây là việc có hạn chót duy nhất.
5. **Nên xoá trước khi thêm:** Firebase, mã chết, trang lỗi sai trùng.

## 1. Sức khoẻ hiện tại [KC]

| Lệnh | Kết quả |
|---|---|
| `jest`, Node 22.23.4 | 164 bộ, 989 test đạt |
| `jest`, Node 26.15.1 | 164 bộ, 989 test đạt. Không có lỗi do phiên bản Node |
| `tsc --noEmit` | 0 lỗi |
| `npm run lint` | 0 lỗi, 0 cảnh báo; `next lint` bị bỏ ở Next 16 |
| `next build`, Node 22 | Thành công |
| `npm audit` | 10 lỗ hổng: 2 critical, 5 high, 2 moderate, 1 low |
| `npm audit --omit=dev` | 4 lỗ hổng: 1 critical, 1 high, 2 moderate |

- Lỗ hổng critical ở bản chạy (`websocket-driver`) và `protobufjs` đi vào qua `firebase` (`npm ls`). App chỉ import `firebase/app` và `firebase/analytics` (`src/lib/firebase.ts:1-2`), nên rủi ro thực tế thấp [SL]. Gỡ Firebase là hết hai mục này.
- `npm audit` **không** báo Next, nhưng 15.5.31 (15/12/2026) là bản vá bảo mật với 8 mục, 5 mục mức cao ([release](https://github.com/vercel/next.js/releases/tag/v15.5.31)). App đang ở 15.5.29. Chưa xét từng mục có chạm tới app không.

## 2. Rủi ro mất dữ liệu

### Vì sao DB A hết hạn mức

Neon Free cho 100 CU-giờ mỗi project mỗi tháng, tức 400 giờ ở 0,25 CU; DB tự ngủ sau 5 phút không có truy vấn ([Neon](https://neon.com/docs/introduction/plans)).

| Bằng chứng [KC] | Nguồn |
|---|---|
| A thức 396,8 giờ trong tháng 12, tính tới 20/12, ít nhất 99,2 CU-giờ nếu luôn ở mức thấp nhất 0,25 CU. Neon ghi 110,2 CU-giờ (`compute_time_seconds` 396547 / 3600); phần chênh có thể do A có lúc chạy trên 0,25 CU, vì mức tối đa là 2 CU [SL] | Neon `describe_project` |
| 13–17/12 A thức 21–23 giờ mỗi ngày, kể cả ban đêm | Nhật ký start/suspend của Neon |
| Từ sáng 18/12 chỉ còn thức khoảng 5 phút mỗi 30 phút | Như trên |
| 10:24 ngày 18/12, tài liệu `manager-app` đổi cron từ 5 phút sang 30 phút | Commit `5d26404` của `manager-app` |
| `qr-app/.env.local` trỏ cùng endpoint A | So tên máy chủ, không in giá trị |
| Trang `/` của `qr-app` trên production lỗi hạn mức Neon 232 lần từ 20/12, cách nhau khoảng 30 phút | Vercel runtime errors |

Đồng bộ chỉ có từ 10/12 (commit `6c35424`). Trừ các ngày có nhật ký, A đã thức trung bình gần 23 giờ mỗi ngày trong 1–12/12, tức **trước cả khi có đồng bộ**. Mối nối cron → `qr-app` → A là suy luận rất mạnh từ thời điểm trùng khớp; chưa mở trang cron-job.org để xem.

### DB B có hết tương tự không

- **Do số lần ghi: không.** B mới thức khoảng 0,5 giờ từ 21/12 [KC].
- **Do để tab mở: có thể.** `AutoSync` chạy mỗi 3 phút, kể cả khi tab ẩn (`src/components/AutoSync.tsx:6,19`). Khoảng này ngắn hơn 5 phút nên DB không kịp ngủ. Mỗi lần còn ghi bộ đếm ở middleware (`src/middleware.ts:15`).
- Ngưỡng: 400 giờ mỗi tháng, tức **khoảng 13 giờ mở tab mỗi ngày** khi có bật đồng bộ [SL, tính từ hạn mức]. Chạm ngưỡng thì mất cả nhật ký lẫn đồng bộ, vì cả hai đang ở B.
- `/api/track` không qua bộ đếm chung (`src/middleware.ts:6`), nhưng mỗi lượt xem trang vẫn ghi một dòng `events` và đánh thức B.

### Người bật đồng bộ từ nay tới 01/01

- **Production đang dùng B cho đồng bộ [KC một phần].** `sync_copies` ở B có một bản ghi lúc 09:03 hôm nay, rất nhỏ (596 ký tự), giống dữ liệu thử. Trên Vercel có biến `DB_USERDATA`, giá trị bị ẩn. Biến production không có `USERDATA_FAILOVER`, nên tự chuyển đang tắt (`src/lib/db.ts`). Bản thử lại nằm ở B, suy ra `DB_USERDATA=b` [SL] và đồng bộ sẽ không tự quay về A khi A mở lại. Rủi ro còn lại là có người đổi tay về A ngày 01/01 (ghi chú phiên 21/12 có dự định này), khi đó dữ liệu tách đôi. Khuyến nghị giữ ở B. Tài liệu và `.env.local.example:20` vẫn ghi `a`.
- **Không máy nào khác đã đồng bộ lên B từ 21/12.** Máy từng đồng bộ với A sẽ tự đẩy lại toàn bộ lên B khi mở app (`runSync` trong `src/lib/sync.ts`) [SL]. Chưa thấy bản nào như vậy, nên hoặc chưa ai mở lại app, hoặc không ai bật đồng bộ.
- **Bản sao ở A còn nguyên nhưng không đọc được** tới khi hạn mức đặt lại. Neon ghi rõ hết hạn mức không xoá dữ liệu.
- **Nếu đồng bộ lỗi:** dữ liệu trên máy giữ nguyên, lỗi chỉ hiện trong Cài đặt. Thanh nhắc sao lưu hiện lại vì điều kiện ẩn là "bật và không lỗi" (`src/components/BackupReminder.tsx:18`).
- **Mất máy trước 01/01** mà chưa có bản ở B và chưa xuất file: chỉ còn bản ở A, đọc được sau khi A mở lại, và phải còn mã đồng bộ.

### Cách gộp và đường lui

- Gộp theo từng mục, bản có mốc thời gian mới hơn thắng (`src/lib/data-transfer.ts:126-133`). Ôn cùng một từ trên hai máy ngoại tuyến thì mất một lượt ôn, không mất từ. Chấp nhận được.
- Ghi máy lỗi thì dừng, không đẩy bản thiếu lên máy chủ (`src/lib/sync.ts:136`). Tốt.
- **Lỗ hổng ở đường lui:** mỗi lần lưu sẽ xoá mọi bản cũ hơn 7 ngày (`src/app/api/sync/route.ts:7,56`). Nghỉ hơn 7 ngày rồi đồng bộ một lần là chỉ còn đúng bản mới nhất, đúng lúc dễ cần bản cũ nhất. Nếu chuyển đồng bộ về A sau 01/01, các bản trước 20/12 sẽ bị xoá theo cách này.
- Đường lui hiện có: file sao lưu JSON, tối đa 7 bản cũ trên máy chủ, dữ liệu ở máy khác.

### Trình duyệt

- Safari xoá localStorage và IndexedDB sau 7 ngày không tương tác; app cài ra màn hình chính được miễn ([WebKit](https://webkit.org/tracking-prevention/)). Mã đồng bộ cũng nằm trong localStorage nên mất cùng lúc: **phải cất mã ở ngoài**.
- App chỉ xin lưu trữ bền khi đã cài (`src/components/ServiceWorkerRegistration.tsx:38`). Hợp lý.
- Giới hạn khoảng 5 MB đã có thanh dung lượng và cắt bớt đề thi, phiên học. Chưa cần chuyển sang IndexedDB.

## 3. Bảo mật ở quy mô 1–2 người

| Rủi ro | Mức | Bằng chứng và nhận định |
|---|---|---|
| Người lạ dùng ké hạn mức AI | **Vừa** | Các route AI không xác thực. Chỉ giới hạn 60 yêu cầu/phút/IP (`src/lib/api-limits.ts:24`), không có trần theo ngày. OpenCode Go là nhà cung cấp mặc định. Trang cho phép Google lập chỉ mục (`src/app/robots.ts:5`) |
| Next thiếu bản vá | **Vừa** | Mục 1 |
| Dò `ADMIN_SECRET` | Thấp | Middleware chỉ chặn POST nên GET `/api/admin/*` không giới hạn số lần thử. Bí mật ở máy dài từ 20 ký tự; so sánh an toàn thời gian (`src/lib/admin-auth.ts`) |
| Lộ khoá provider | Thấp | Khoá chỉ đọc ở máy chủ, biến trên Vercel đặt loại "sensitive". `.env` và `.env.local` không nằm trong git |
| CSP có `'unsafe-inline'` | Thấp | Đã ghi lý do (`next.config.mjs:10-11`). Chưa cần nonce |
| Đồng bộ | Thấp | Mã 128 bit, mã hoá trên máy, máy chủ chỉ giữ bản mã hoá |

Khoá Firebase trong mã là cấu hình web công khai, không phải bí mật.

Khoá thừa nên gỡ: `HUGGINGFACE_API_KEY`, `MISTRAL_API_KEY`, `NEXT_PUBLIC_SUPABASE_*` trên Vercel; `REPLICATE_API_KEY` ở máy. Không provider nào trong `src/lib/providers/index.ts` dùng chúng.

## 4. Nợ mã: xoá trước

| Nên xoá | Bằng chứng |
|---|---|
| **Firebase**: `src/lib/firebase.ts`, `FirebaseInitializer`, gói `firebase`, `firebase.json`, `.firebaserc`, `docs/firebase-deploy.md` | Production đã đặt `NEXT_PUBLIC_GA_ID`, trùng mã đo với Firebase, nên hàm khởi tạo thoát ngay (`src/components/FirebaseInitializer.tsx:9`). Mã vẫn tải ở **mọi trang** (`src/app/layout.tsx:79`): chunk 18,4 KB gzip. Deploy đã ở Vercel |
| `src/lib/mastery-timeline.ts`, `src/lib/ai-prompts.ts` | Không file chạy nào import |
| `/api/admin/metrics` | Không có nơi gọi. Số liệu nằm trong bộ nhớ từng instance; `/api/admin/stats` đã thay |
| `/api/exam/explain` | Không có nơi gọi trong giao diện; chỉ test và bảng nhãn nhắc tới |
| Khoảng 21 hàm export không ai dùng | Ví dụ `selectAdaptiveItems`, `getWeakTags`, `addWritingVersion`, `setMistakeStatus`. Quét bằng script theo tên, cần soát lại trước khi xoá |
| `ts-jest` | Jest chạy qua `next/jest` (`jest.config.ts`) |

**Ba hệ đo lường:** bỏ Firebase, còn GA4 và `/api/track`. `/admin` phụ thuộc `/api/track`, nên nếu muốn chỉ còn một hệ thì bỏ GA4. Đây là lựa chọn của chủ app.

**Trang trùng:**
- `/exam/mistakes` và `/mistakes` cùng đọc sổ lỗi. Nên gộp thành bộ lọc "đề thi" ở `/mistakes`.
- `/activity` và `/diary` cùng là lịch sử theo ngày. Có thể gộp, nhưng chưa đọc kỹ hai trang và chưa có số liệu dùng; để sau.

**File lớn:** lớn nhất là `src/app/settings/page.tsx`, 567 dòng. Không cần tách chỉ vì độ dài.

**Tài liệu cũ:** `CLAUDE.md` còn nhắc Supabase, `README.md` mô tả bản đầu tiên, `docs/pwa.md:29` ghi "không còn backend đồng bộ", `CONTEXT.md` ghi Firebase là nơi hosting.

## 5. Hiệu năng và phiên bản

Không có dev server nào chạy nên đã build [KC]. JS tải lần đầu, theo bảng của Next:

| Trang | KB |
|---|---|
| Phần chung | 102 |
| Đa số trang | 103–130 |
| `/` | 138 |
| `/write/task/[id]` | **236** |
| `/stats` | **250** |
| Middleware | 80,3 |

Hai trang nặng vì `recharts` (chunk chung 406 KB chưa nén). Ở `/write/task/[id]`, thư viện được import tĩnh (`page.tsx:13-22`) dù chỉ đề có biểu đồ mới cần. Chưa đo tốc độ trên máy thật.

| Gói | Đang dùng → mới nhất (`npm view`) | Khuyến nghị |
|---|---|---|
| Next | 15.5.29 → 16.5.3 | 15.5.31 **ngay**; 16 **trước 31/01/2027** ([chính sách](https://nextjs.org/support-policy)) |
| ESLint | 8.57.1 → 10.17.0 | Nâng cùng Next 16; `eslint-config-next` 16 cần từ 9 trở lên |
| Tailwind | 3.4.19 → 4.3.5 | Chưa cần: đổi nhiều, lợi ích ít |
| TypeScript | 5.9.3 → 7.1.2 | Chưa: `eslint-config-next` 16 yêu cầu dưới 6.1 |
| Jest | 29.7.0 → 30.5.2 | Chưa gấp; giải quyết cảnh báo `parse5`, chỉ ở môi trường test |
| openai | 6.48.0 → 7.82.1 | Chưa cần |
| zod, React | Đã mới nhất | Không làm gì |

## 6. Danh sách nâng cấp

Công là ước lượng cho một người làm.

| # | Ưu tiên | Vấn đề | Cách sửa nhỏ nhất | Công (ngày) | Nếu không làm |
|---|---|---|---|---|---|
| 1 | **P0** | Thiếu bản vá bảo mật (mục 1) | Nâng `next`, `eslint-config-next`, `@next/third-parties` lên bản 15.5 mới nhất; `npm audit fix` không `--force`; chạy lại test | 0,25 | Để hở 8 mục đã công bố |
| 2 | **P0** | Đồng bộ ở B nhưng tài liệu ghi A; máy cũ chưa có bản ở B | **Giữ đồng bộ ở B**, không đổi tay `DB_USERDATA` về A ngày 01/01. Mở app trên từng máy, bấm "Đồng bộ ngay", xuất một file sao lưu, cất mã. Sửa tài liệu | 0,25 | Mất máy là mất dữ liệu; đổi nhầm về A thì tách đôi dữ liệu |
| 3 | **P1** | AutoSync giữ DB thức | Bỏ qua khi tab ẩn, tăng khoảng lặp lên 15 phút. Vẫn đồng bộ khi ẩn/hiện app | 0,25 | B có thể hết hạn mức như A |
| 4 | **P1** | Lưu một lần có thể xoá hết bản cũ | Luôn giữ ít nhất 3 bản gần nhất trong câu `DELETE`, thêm 1 test | 0,25 | Gộp sai sau kỳ nghỉ là không lùi được |
| 5 | **P1** | Next 15 hết vá 31/01/2027 | Lên Next 16 và ESLint 9 bằng codemod; đổi `middleware` thành `proxy`; chạy e2e và PWA | 1–2 | Không còn bản vá sau tháng 1 |
| 6 | **P1** | Firebase thừa ở mọi trang | Xoá như mục 4, bỏ tên miền thừa trong CSP | 0,25–0,5 | Thêm 18 KB mỗi trang, giữ cảnh báo critical |
| 7 | **P2** | Người lạ dùng ké AI | Đặt trần chi tiêu ở OpenCode và chặn lập chỉ mục trước. Nếu nhật ký có lượt lạ: dùng lại cookie mở khoá có sẵn cho mọi POST AI | 0,1; thêm 0,5 | Hết hạn mức AI giữa buổi học |
| 8 | **P2** | Mã chết, trang trùng, `recharts` tải thừa | Xoá theo mục 4; gộp `/exam/mistakes`; tải biểu đồ bằng `next/dynamic` | 1 | Chậm trang viết, khó bảo trì |

Tổng: khoảng 3,5–5 ngày. Mục 1–4 gộp lại khoảng 1 ngày.

**Việc ngoài repo:** tách `qr-app` khỏi DB A, hoặc tắt kiểm tra sức khoẻ cho nó. Với nhịp 30 phút, riêng nó dùng khoảng 33 CU-giờ mỗi tháng [SL], nằm trong hạn mức.

**Không đề xuất:** viết lại, chuyển sang DB trả phí, thêm tài khoản người dùng, Redis, Tailwind 4, tách file lớn.

### Quyết định kiến trúc đề xuất: đồng bộ đặt ở đâu

| Phương án | Ưu | Nhược |
|---|---|---|
| **Giữ cả hai vai ở B (chọn)** | Đang chạy, B chỉ phục vụ app này, không phải di chuyển | Nhật ký và đồng bộ chung hạn mức; cần làm mục 3 |
| Trả đồng bộ về A sau 01/01 | Tách nhật ký khỏi dữ liệu học | A dùng chung với `qr-app`; phải gộp lại; mất bản cũ ở A |
| Bật `USERDATA_FAILOVER=1` | Tự chuyển khi lỗi | Dữ liệu chia đôi giữa hai DB |

Giữ A làm kho đọc lại nếu có máy nào thiếu dữ liệu sau 01/01.

## Chưa kiểm được

- Giá trị `DB_USERDATA` trên Vercel chưa đọc trực tiếp vì bị ẩn; `b` là suy ra từ việc không có `USERDATA_FAILOVER` và bản thử nằm ở B; dữ liệu và schema trong A (đang khoá).
- Có ai đang bật đồng bộ thật không, và dung lượng localStorage thật.
- Trần chi tiêu của OpenCode Go và các provider.
- Cấu hình thật trên cron-job.org.
- Tốc độ trên điện thoại, e2e, PWA, hành vi trên iOS.
- Nâng thử lên Next 16.

Đã chạy ba câu `SELECT` trên B để đếm dòng; việc này đánh thức B vài phút. Build đã ghi đè thư mục `.next` (không nằm trong git).

## Bàn giao

- **Đã làm:** soát kỹ thuật; file này.
- **Chủ app:** giữ `DB_USERDATA` ở B, không đổi về A ngày 01/01; đồng bộ và xuất file trên từng máy (mục 2).
- **it-be:** mục 1, 3, 4, rồi 5.
- **it-fe:** mục 6, 8.
- **it-devops:** trần chi tiêu, dọn biến thừa trên Vercel, tách `qr-app`.
- **it-qa:** chạy e2e và PWA sau mục 5.
