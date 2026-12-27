# Trải nghiệm lại ThankZ English (production), 25/12/2026

Chỉ làm phần chênh lệch so với [bản 14/12](2026-12-14-trai-nghiem.md). Cách làm: Playwright, hồ sơ sạch, dữ liệu giả, khung 375x812, khoảng 09:00–09:30 giờ VN. Máy giả lập, chưa phải điện thoại thật. Chưa đối chiếu mã commit của bản đang chạy; các thay đổi sau 14/12 đều có mặt.

Nhãn: **[QS]** đã quan sát, **[GL]** quan sát với phản hồi máy chủ giả lập, **[SR]** suy ra từ mã hoặc số liệu.

## Kết luận

1. C1–C3 hết; C4 hết ở Tra từ và Dịch, các trang gọi AI khác chưa thử. **T6 chưa hết:** sau 20:00 hai banner vẫn chồng nhau trên Hôm nay.
2. **Việc ghi lượt dùng chạy đúng:** phiên chính đối chiếu DB, đủ 10/10 dòng của hai thiết bị thử. Vậy 2 dòng từ 21/12 nghĩa là gần như không ai dùng app, hoặc trình duyệt của họ chặn beacon.
3. **Đồng bộ đang chạy, `/api/sync` trả 200**, trái với giả định 503; bản thử nằm ở cơ sở dữ liệu B (phiên chính kiểm). Nếu nó hỏng, người học khó biết vì ngoài Cài đặt không có báo lỗi nào.
4. Các tính năng mới dùng được với AI thật. Lời giải thích tiếng Việt rõ và cụ thể.

## Điểm số

| Mảng | 14/12 | 25/12 | Lý do |
|---|---|---|---|
| Dễ dùng | 3 | 4 | Kết quả tự cuộn vào màn hình; câu sai lưu được để ôn |
| Giao diện | 4 | 4 | Banner buổi tối vẫn chồng; bảng gợi ý roleplay che câu của AI |
| Hiệu năng | 3 | 4 | Trang hiện dưới 1 s; AI có thời hạn 40 s và nút Huỷ |
| Ổn định | 4 | 4 | Không có lỗi JS trong các luồng đã thử |
| Accessibility | 3 | 3 | Các lỗi axe chính của 14/12 còn nguyên |
| Mobile | 3 | 4 | Chấm thẻ không phải cuộn; roleplay còn chật |

## Lỗi cũ

| Mã | Kết quả | Bằng chứng |
|---|---|---|
| C1 chấm thẻ | Hết [QS] | 3 thẻ liên tiếp: nút chấm ở y 594–653, không cuộn; buổi tối cũng không có banner ([ảnh](anh/2026-12-25-on-tap.jpg)) |
| C2 kết quả ngoài màn hình | Hết | Gieo: thẻ đầu ở y 211 [GL]. Dịch: kết quả ở y 84 [QS]. Có `role="status"` |
| C3 chuỗi ngày | Hết [QS] | `/` và `/today` cùng ghi 3 |
| C4 AI không có thời hạn | Hết ở Tra từ và Dịch [GL] | Tra từ và Dịch dừng sau khoảng 40 s; Huỷ xong bấm lại được. Các trang gọi AI khác chưa thử |
| T6 banner chồng | **Còn** [QS] | Xem bảng dưới. Người mới tinh thì không còn thấy banner |
| T1 trang offline | Còn [QS] | `/pronounce`, `/grammar/roadmap`, `/write/custom` ra trang ngoại tuyến |
| T2 `Failed to fetch` | Hết [QS] | "Không kết nối được. Kiểm tra mạng rồi thử lại." |
| T3 menu desktop | Còn [QS] | 1280x800: vẫn khuất 8 mục, từ Viết đến Tìm kiếm ([ảnh](anh/2026-12-25-desktop-sidebar.jpg)) |
| T4 giải thích tiếng Anh | Hết ở bài viết, roleplay [QS] | Ngữ pháp và đề thi chưa thử lại |
| T5 lật thẻ mới gọi AI 2 lần | Còn [GL] | `generate-sentence` và `generate-synonyms` khi lật thẻ đầu |
| T7 accessibility | Còn [QS] | Tương phản 4,36:1 trên nút xanh; `/stats` 186 và `/diary` 4 thuộc tính ARIA sai; `/review` 5 vùng `aria-hidden` focus được; `/grammar` select thiếu nhãn; roleplay không có `<main>`. Esc và liên kết bỏ qua menu: chưa thử lại |
| Thấp, còn | Còn [QS] | 404 tiếng Anh; `.env.local` trong Cài đặt; `/translate` mất chữ khi tải lại; tiêu đề roleplay trượt dưới thanh trên; `/review` rỗng ghi "Hoàn thành rồi!" kèm cảnh báo 90 ngày |
| Thấp, chưa rõ | Chưa kết luận | Chip gợi ý ở Dịch: không hiện với hai lần gõ thử. Giới hạn 20 từ ở `/import`: chưa thử |

## Lỗi còn lại và mới, xếp theo mức độ

Nghiêm trọng, Cao: không thấy.

| Mức | Vấn đề | Tái hiện | Đề xuất |
|---|---|---|---|
| Trung bình | **T6** Hôm nay buổi tối: "Hôm nay bạn chưa học" (117 px) chồng "Bạn chưa sao lưu" (93 px), tiêu đề bị đẩy xuống y 327 ([ảnh](anh/2026-12-25-hom-nay-buoi-toi.jpg)) | 5 từ đến hạn, chưa sao lưu, đồng hồ 21:00, mở `/today` | Mỗi lúc một banner, ưu tiên nhắc học |
| Trung bình | **Mới.** Đồng bộ hỏng mà không báo ngoài Cài đặt [GL] | Xem mục Đồng bộ | Báo ở Hôm nay khi quá 1 ngày chưa đồng bộ được |
| Trung bình | **Mới.** Đố nhanh trả lời sai không ảnh hưởng lịch ôn [QS]. Có thể là chủ ý | 12 từ, làm 10 câu, sai 4: `learnedWords` không đổi, không ghi vào sổ lỗi | Chủ dự án quyết: đưa từ sai về đến hạn hôm nay, hoặc ghi rõ là chỉ luyện thêm |
| Trung bình | T1, T3, T5, T7 như bảng trên | | Như báo cáo 14/12 |
| Thấp | **Mới.** Gieo từ: nút Huỷ ở y 1100, ngoài màn hình khi đang chờ [GL] | `/` ở 375 px, bấm "Gieo 5 từ mới" | Đặt Huỷ cạnh nút Gieo như ở Dịch |
| Thấp | **Mới.** Roleplay: mở Gợi ý thì 3 câu dài che phần lớn câu AI vừa nói ([ảnh](anh/2026-12-25-roleplay-goi-y.jpg)) | Gửi một câu, bấm "Gợi ý" | Gợi ý ngắn hơn hoặc cuộn ngang |
| Thấp | **Mới.** Dịch quá hạn chỉ ghi "Không dịch được lúc này", mất lý do "quá lâu" mà Tra từ có [GL] | Chặn `/api/translate`, chờ 40 s | Hiện thông báo của `aiFetch` |
| Thấp | **Mới.** Lưu câu để ôn xong mở Ôn tập thấy "Hoàn thành rồi!", không biết câu hẹn ngày mai [QS] | Lưu một câu, mở `/review` | Ghi "Ngày mai có 1 câu" |
| Thấp | **Mới.** `/speak` còn ghi "Gõ tin nhắn để đóng vai", không nói là có mic [QS] | Mở `/speak` | Sửa câu mô tả |

## Tính năng mới

| Tính năng | Kết quả |
|---|---|
| Đố nhanh | Chạy hết 10 câu, 3 dạng xen kẽ, chấm đúng/sai rõ, có "Làm lại từ sai". Dưới 4 từ thì báo "Cần ít nhất 4 từ" [QS] |
| Roleplay | Gợi ý có cả trước câu đầu; câu sai được sửa kèm giải thích tiếng Việt; lưu được; màn kết thúc liệt kê lỗi [QS, 1 lượt] |
| Gieo từ gốc | "reluctant": lưu đúng từ gốc, nghĩa, IPA, câu ví dụ [QS] |
| Lưu để ôn (bài viết) | 5 câu sửa có nút, lưu được, hẹn ngày mai ([ảnh](anh/2026-12-25-luu-de-on.jpg)) [QS] |
| Câu đã lưu khi đến hạn | Hiện ở `/review` mục "Câu cần ôn", hỏi "Câu này sửa thế nào?" [QS, dữ liệu giả] |

## Theo dõi lượt dùng

Giờ UTC, ngày 2026-12-25. Các lần thử khác đều chặn beacon, nên chỉ có 3 `device` này:

| deviceId (8 ký tự đầu) | Thời gian | Đã gửi | Trả về |
|---|---|---|---|
| `c10c7dc1` | 02:01:20 – 02:01:26 | 5: page `/`, `/today`, `/review`; time `/`, `/today` | 5 lần 204 |
| `6791ed8c` | 02:01:57 – 02:02:03 | 5, như trên | 5 lần 204 |
| `a35fb922` | 02:00:36 – 02:00:42 | 5, như trên | Không nhận được trả lời, bị huỷ lúc 02:00:59 |
| như trên | 02:00:59 và 02:01:03 | page `/translate`, `/settings` | 2 lần 204 |

Có thể có thêm vài dòng `time` ghi lúc đóng trang, script không bắt được.

- **[QS]** Phía trình duyệt gửi đúng, mỗi lần chuyển trang đều có beacon.
- **[SR]** `logEvent` nuốt lỗi và route vẫn trả 204, nên mã trả về không phân biệt được ghi được hay hỏng.
- **Đối chiếu DB (phiên chính làm):** đủ 10/10 dòng của `c10c7dc1` và `6791ed8c`, việc ghi chạy đúng.
- Lời gọi AI thật để đối chiếu thêm dòng `kind=ai`: roleplay khoảng 02:10:32, chấm bài 02:10:50, dịch 02:15:28 và 02:23:19.

## Đồng bộ

**Thật [QS]:** 02:03:14 UTC bấm "Bật đồng bộ" với 5 từ giả, `/api/sync` trả 200 hai lần, hiện "Đã bật đồng bộ". Hồ sơ sạch thứ hai nhập mã đó và nhận đủ 5 từ. Phiên chính kiểm: bản thử nằm ở cơ sở dữ liệu B.

**Giả lập 503 [GL]:**

| Tình huống | Người dùng thấy |
|---|---|
| Bấm "Bật đồng bộ" | "Không kết nối được máy chủ đồng bộ. Dữ liệu trên máy này vẫn còn nguyên." Nút Bật vẫn còn |
| Đã bật từ trước, mở Hôm nay | Không có báo lỗi đồng bộ nào. Nếu chưa sao lưu trong 7 ngày thì lần mở sau hiện nhắc sao lưu, không nói tới đồng bộ |
| Đã bật từ trước, mở Cài đặt, tab Dữ liệu | Chữ đỏ "Lần gần nhất chưa đồng bộ được" và giờ đồng bộ cuối ([ảnh](anh/2026-12-25-dong-bo-503-gia-lap.jpg)) |

Có hiểu là chưa lưu lên không? Trong Cài đặt thì hiểu được, nhưng phải tự suy ra. Đề xuất câu: "Chưa lưu lên máy chủ. Dữ liệu mới từ 09:00 20/12 chỉ có trên máy này."

**Cần dọn:** bản thử còn trong `sync_copies`, `id` bắt đầu bằng `3c01dc7a`.

## Số đo

Trung vị 3 lần (ms), mạng tại máy thử, không giả lập mạng chậm. Lần sau: có service worker và cache.

| Trang | FCP lần đầu | Tải xong lần đầu | FCP lần sau | Tải xong lần sau | Dung lượng lần đầu / sau |
|---|---|---|---|---|---|
| `/` | 724 | 1293 | 156 | 422 | 459 / 47 KB |
| `/today` | 700 | 916 | 200 | 378 | 464 / 44 KB |
| `/review` | 632 | 945 | 156 | 396 | 442 / 42 KB |
| `/translate` | 712 | 850 | 148 | 237 | 448 / 40 KB |

Lần đầu tiên mở `/` mất 1848 ms tới FCP (TTFB 1534 ms).

| AI | 14/12 | 25/12 (1 lần mỗi loại) |
|---|---|---|
| Dịch | 2,3 s | 2,9 s trên giao diện; 1,1 s gọi thẳng API |
| Roleplay | 5,8 s | 7,1 s |
| Chấm bài viết | khoảng 10 s | 10,0 s |

**Treo chập chờn, nhiều khả năng do mạng máy thử:** 5 trên 378 lượt mở trang của app quá 15 s, và một lần dịch không có trả lời trong 60 s. Wikipedia mở cùng cách cũng treo 3 trên 92 lượt, MDN 0 trên 100; 75 lần curl vào app không treo lần nào. Không tính là lỗi app, nhưng chưa loại trừ hẳn.

## Chưa thử được

- Mic: nói trong roleplay, AI tự đọc to sau khi nói, dịch giọng nói. Âm thanh ở Đố nhanh dạng nghe.
- Điện thoại thật, iOS, bàn phím ảo, trình đọc màn hình.
- Giải thích tiếng Việt ở đề thi, ngữ pháp, bài nói. Bài mẫu band 8 (đã giả lập để đỡ hạn mức).
- Hai máy sửa cùng lúc, tải bản đồng bộ cũ, 503 thật.

Số lời gọi AI: 5 (3 dịch, trong đó 1 lần treo; 1 roleplay; 1 chấm bài).

## Làm tốt, nên giữ

1. Màn ôn gọn, chấm liền tay không phải cuộn.
2. Câu sửa kèm lý do tiếng Việt, một chạm là thành bài ôn.
3. Bật đồng bộ và nối máy thứ hai chỉ vài giây.

## Bàn giao

- **Phiên chính:** dọn bản đồng bộ thử ở DB B (đối chiếu DB đã xong).
- **it-fe:** T6, báo lỗi đồng bộ, nút Huỷ ở Gieo từ, T7, T3, T1.
- **it-be:** để `/api/track` hoặc `/admin` cho biết khi ghi sự kiện thất bại; T5.
- **review-user-persona:** Đố nhanh có nên đổi lịch ôn không; bảng Gợi ý của roleplay.
- **strategy-quality-manager:** sửa trạng thái T6 trong `tien-do.md`.
