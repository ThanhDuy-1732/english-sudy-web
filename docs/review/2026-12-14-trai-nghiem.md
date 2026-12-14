# Trải nghiệm thực tế ThankZ English (production), 14/12/2026

Đối tượng: https://english-sudy-web-taupe.vercel.app, bản có commit `19b598c`.
Cách làm: đi luồng trong trình duyệt tích hợp ở 375x812 với dữ liệu mẫu; quét 32 đường dẫn, thử lỗi mạng và trạng thái lỗi bằng Playwright trong hồ sơ trình duyệt sạch (ảnh trong `anh/` chụp từ hồ sơ sạch, dữ liệu giả). Máy giả lập, chưa thử trên điện thoại thật.

**Dữ liệu trong trình duyệt tích hợp: ĐÃ KHÔI PHỤC.** localStorage được ghi lại từ bản sao lưu IndexedDB `zz-review-backup`, kiểm lại đủ 23 key, 0 key lệch. Db sao lưu vẫn giữ. Máy không bật đồng bộ (không có `syncCode`) nên dữ liệu thử không lên máy chủ đồng bộ.

## Điểm số

| Mảng | Điểm /5 | Lý do |
|---|---|---|
| Dễ dùng | 3 | Từng màn rõ ràng, nhưng kết quả hay nằm ngoài màn hình và lần đầu mở app không được dẫn dắt |
| Giao diện | 4 | Ẩn dụ khu vườn nhất quán, sáng/tối đều ổn; trừ điểm vì banner chồng nhau |
| Hiệu năng | 3 | Trang tải nhanh sau lần đầu; AI mất 2–14 s và không có nút huỷ |
| Ổn định | 4 | Không thấy lỗi JS hay tràn ngang ở 32 đường dẫn; lỗi 500 đều có thông báo |
| Accessibility | 3 | Nút đủ lớn, có nhãn; còn lỗi tương phản, `aria`, kết quả AI không được đọc lên |
| Mobile | 3 | Không tràn ngang, có tab bar; phần đầu màn hình bị banner chiếm, phải cuộn khi ôn |

## Lỗi theo mức độ

Nghiêm trọng (mất dữ liệu, không dùng được): không thấy.

### Cao (đã tái hiện)

**C1. Phải cuộn mới chấm được thẻ khi ôn trên điện thoại.** Có 5 từ đến hạn, chưa sao lưu, mở `/review` ở 375x812, lật thẻ đầu: hàng Quên/Khó/Được/Dễ ở y=825, dưới mép màn hình. Phía trên thẻ là banner sao lưu, đoạn thông báo xoá dữ liệu 90 ngày, đôi khi thêm banner nhắc ôn. Đề xuất: ẩn các banner trên `/review`, hoặc ghim hàng chấm điểm ở đáy.
![](anh/2026-12-14-on-tap-banner.jpg)

**C2. Kết quả hiện ngoài màn hình, không cuộn tới.** `/`: bấm "Gieo 5 từ mới", thẻ đầu nằm ở y≈1126 (màn cao 827), phía trên là bảng "Ngân hàng" và thử thách ngày. `/translate`: bấm "Dịch", bản dịch ở y≈1079. Người dùng tưởng chưa có gì xảy ra. Đề xuất: cuộn tới kết quả, đặt `aria-live`, chuyển bảng "Ngân hàng" xuống dưới thẻ.

**C3. Hai "Chuỗi ngày tưới vườn" cho hai số khác nhau.** Có phiên học 3 ngày liền trước hôm nay: `/today` ghi **3 ngày**, `/` ghi **0**. `/` dùng bộ đếm thử thách ngày, `/today` dùng `computeStreak`, cùng một nhãn. Đề xuất: dùng chung một hàm.

**C4. Gọi AI không có thời hạn, không huỷ được.** Chặn `/api/lookup` không cho trả lời: sau 60 s vẫn "Đang tra…", nút bị khoá, chỉ còn cách tải lại. `fetch` trong `lookup/page.tsx` không có `AbortSignal` trong khi route cho phép `maxDuration` 300 s. Một lần tra thật đầu tiên cũng chưa trả về sau hơn 60 s (không kết luận được, máy đang ngủ xen kẽ). Đề xuất: timeout khoảng 40 s và nút Thử lại; kiểm các trang gọi AI khác (chưa thử).

### Trung bình (đã tái hiện)

**T1. Offline: `/lookup`, `/pronounce` ra trang ngoại tuyến** dù Phát âm đọc bằng Web Speech. Bước: mở app, chờ service worker kích hoạt, tải lại, ngắt mạng, mở hai trang. `public/sw.js` thiếu chúng trong `PAGE_URLS` (cũng thiếu `/grammar/roadmap`, `/write/custom`, `/pronounce`). `/today`, `/review`, `/translate/phrases` chạy tốt.

**T2. Offline bấm "Tra" hiện `Failed to fetch`** nguyên văn tiếng Anh.

**T3. Desktop 1280x800: 8 mục menu bị khuất** (Viết, Sổ lỗi, Lộ trình, Thống kê, Nhật ký, Hoạt động, Vườn từ, Tìm kiếm), không có dấu hiệu là sidebar cuộn được.
![](anh/2026-12-14-desktop-sidebar.jpg)

**T4. Nội dung giải thích toàn tiếng Anh.** Bài A1 "To be & subject pronouns" do AI sinh, lý thuyết tiếng Anh hoàn toàn; chủ điểm ngữ pháp tĩnh cũng vậy; nhận xét chấm bài viết cũng tiếng Anh. Người ở A1 khó đọc hiểu.
![](anh/2026-12-14-bai-ngu-phap.jpg) ![](anh/2026-12-14-ket-qua-viet.jpg)

**T5. Lật một thẻ mới tốn 2 lời gọi AI** (câu ví dụ và đồng/trái nghĩa, 2–3 s, thẻ ghi "Đang tạo câu ví dụ…"). Một lượt 5 từ có thể thành 11 lời gọi. Tương tự: mở một part luyện thi tự sinh 2 câu; trang kết quả viết tự sinh bài mẫu. Đề xuất: sinh ví dụ ngay trong `/api/generate-words`; bài mẫu sinh khi bấm.

**T6. Banner chồng nhau từ ngày đầu.** "Chưa học hôm nay" cộng "Chưa sao lưu" chiếm khoảng 200 px trên 812 px. Người mới còn gặp ngay đoạn cảnh báo tự xoá dữ liệu 90 ngày. Đề xuất: mỗi lúc một banner; chỉ nhắc sao lưu khi đã có kha khá dữ liệu.
![](anh/2026-12-14-hom-nay-banner.jpg)

**T7. Accessibility (axe, WCAG 2 AA).**
- Chữ trắng trên nút xanh `#1f8a50`: 4,36:1; chữ đỏ `#d64534` trên nền `#eef6f0`: 4,0:1 (cần 4,5).
- `/stats` 186 phần tử và `/diary` 4 phần tử dùng thuộc tính ARIA không hợp lệ; ô lịch nhật ký chỉ 12x12 px.
- `/review`: 5 vùng `aria-hidden` chứa phần tử focus được.
- `/grammar` mobile: `select` chọn chủ điểm không có nhãn.
- Không có liên kết bỏ qua menu; Esc không đóng bảng "Thêm"; trang roleplay, luyện part, kết quả viết không có `<main>`.
- "Đã gieo" và bản dịch không được thông báo qua `aria-live`.

### Thấp (đã tái hiện, trừ khi ghi khác)

- Trang 404 là mặc định tiếng Anh, không có nút về nhà ([ảnh](anh/2026-12-14-404.jpg)).
- Cài đặt nói với người dùng về `.env.local`.
- `/translate`: tải lại trang mất chữ đang gõ (bản nháp viết thì giữ được).
- `/translate`: chip gợi ý tiếng Việt (sau, sâu, sầu…) vẫn hiện khi đã gõ xong câu, đẩy nút "Dịch" xuống.
- Roleplay: sau khi gửi, tiêu đề bị trượt dưới thanh trên; lời nhắc "Cài ứng dụng" nằm dưới ô nhập ([ảnh](anh/2026-12-14-roleplay.jpg)).
- Ôn xong lần đầu hoặc chưa có từ nào đến hạn đều ghi "Hoàn thành rồi!", không cho biết lần ôn kế tiếp.
- Suy đoán từ mã: nhập quá 20 từ ở `/import` chỉ lấy 20 từ đầu mà không báo; thời gian phiên ôn tính cả lúc để máy không (thấy 15:41 cho 5 thẻ khi phiên bị gián đoạn).

## Thời gian phản hồi AI (mỗi loại 1–2 lần)

| Tác vụ | Thời gian |
|---|---|
| Dịch | 2,3 s |
| Câu ví dụ / đồng nghĩa | 2,8 s / 2,0 s |
| Sinh 5 từ | 5,7 s |
| Roleplay | 5,8 s |
| Chấm bài viết (tới trang kết quả) | ~10 s |
| Đề Part 5 | 10–12 s |
| Lý thuyết bài ngữ pháp | 13 s |
| Tra từ | 14 s |

## Ma sát khiến người học bỏ dùng

1. Lần đầu mở app vào thẳng `/` (Gieo từ mới): không hỏi mục tiêu, trình độ, thời gian; thấy ngay bảng "100 / 300 / 1.000 · Bắt đầu" khó hiểu, chọn sẵn 1.000, nút xanh giống nút chính ([ảnh](anh/2026-12-14-lan-dau-tu-moi.jpg)). Không bấm thử vì tốn hạn mức.
2. Ôn hằng ngày phải cuộn ở mỗi thẻ (C1). Đây là việc lặp nhiều nhất.
3. Chờ 10–14 s với một dòng "Đang…" mà không biết bao lâu.
4. Từ vừa gieo hôm nay chưa ôn được, `/review` chỉ ghi "Hoàn thành rồi!", phiên đầu kết thúc cụt.
5. Menu có khoảng 20 đích đến, khó biết nên làm gì ngoài trang Hôm nay, mà Hôm nay không phải trang mở đầu.

## Làm tốt, nên giữ

1. **Ôn tập:** mỗi nút chấm ghi sẵn lần hẹn kế tiếp ("lá, 4 ngày"), trạng thái cây dễ hiểu, tổng kết gọn, nút Xong về đúng Hôm nay.
2. **Tra từ:** nghĩa Việt, IPA hai giọng, cách dùng theo mục tiêu (IELTS/TOEIC/giao tiếp) kèm câu dịch, gieo vào vườn một chạm ([ảnh](anh/2026-12-14-tra-tu.jpg)).
3. **Xử lý lỗi và offline:** 500 ở tra từ, dịch, sinh từ, đề thi đều có thông báo tiếng Việt; bản nháp viết giữ qua tải lại; sổ câu du lịch dùng được khi mất mạng.

## Kiểm các sửa đổi của `19b598c`

| Điểm | Kết quả |
|---|---|
| Không có gì đến hạn thì "Học từ mới" lên đầu | Đúng |
| Chuỗi ngày giữ đến hết hôm nay | Đúng ở `/today` (`/` dùng bộ đếm khác, xem C3) |
| Nút "Xong" sau ôn về `/today` | Đúng |
| Cắt khối ôn theo thời gian | Chỉ thử 5 từ (2 phút trong 15 phút), chưa thử quá tải |
| Roleplay/shadowing bỏ band | Chỉ thử một lượt, chưa bấm "Kết thúc"; chưa xác nhận |
| Đồng bộ thêm lộ trình, thẻ câu, lịch sử tra | Không thử (cấm bật đồng bộ) |

## Gợi ý cải tiến (xếp ưu tiên)

1. Màn ôn tập trung: ẩn banner, mỗi lúc một thẻ, hàng chấm ghim đáy (C1, T6).
2. Cuộn tới kết quả và thông báo `aria-live` cho gieo từ, dịch (C2).
3. Một bộ đếm chuỗi ngày duy nhất (C3).
4. Trạng thái chờ chung cho AI: thời gian ước tính, huỷ, timeout, thử lại (C4).
5. Onboarding 3 câu (mục tiêu, bậc, phút mỗi ngày), rồi mở Hôm nay làm trang đầu khi đã có dữ liệu.
6. Giải thích ngữ pháp và nhận xét bài viết bằng tiếng Việt, giữ ví dụ tiếng Anh (T4).
7. Sinh ví dụ kèm lúc sinh từ, có thêm phiên âm trên thẻ mới (T5).
8. Sau khi gieo đủ từ, cho "ôn thử ngay" một vòng ngắn để phiên đầu có kết thúc rõ.
9. Gom menu theo việc; bảng "Tạo trước" chuyển vào Cài đặt; desktop hiện đủ menu (T3).
10. Thêm các trang không cần AI vào precache, dịch thông báo offline và trang 404 (T1, T2).

## Chưa thử được

Micro (nói, shadowing, dịch giọng nói, đọc thử phát âm); dịch ảnh; phát âm thanh; thi thử và làm hết một đề (nên sổ lỗi chỉ thấy trạng thái rỗng); quiz ngữ pháp và quiz từ có sinh câu; kết thúc roleplay; đồng bộ, nhập/xuất file, xoá dữ liệu, `/admin`, mở khoá mô hình; "Tạo trước"; cài PWA và điện thoại thật (bàn phím ảo, iOS); trình đọc màn hình thật.

## Ghi chú về phạm vi

- Lời gọi AI trong đợt này: khoảng 12, gồm cả lời gọi app tự phát (hơi quá mức 10). Đợt chạy trước bị ngắt giữa chừng, không rõ đã gọi bao nhiêu.
- Lỗi console về `vercel.live` và đăng ký service worker trong trình duyệt tích hợp không tái hiện ở hồ sơ sạch, nên không tính là lỗi của app.
