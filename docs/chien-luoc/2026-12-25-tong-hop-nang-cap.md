# ThankZ English: tổng hợp phân tích và hướng nâng cấp (2026-12-25)

Phòng Review, IT và Chiến lược. Vòng này chỉ làm phần vòng 14/12 chưa có; so sánh đối thủ và persona dùng lại bản cũ. Kế hoạch là **đề xuất, chờ chủ dự án duyệt**.

## Kết luận

1. **App chạy ổn.** 989 test đạt; không thấy lỗi mức cao trên bản production. Các lỗi nặng của ngày 14/12 đã hết ở những trang đã thử.
2. **Vấn đề chính nhiều khả năng là app không được mở đều.** Từ 21/12 đến sáng 25/12 chỉ ghi được 2 lượt mở trang chủ, cách nhau 3 mili giây. Phần đếm đã được thử và chạy đúng. Đây mới là 4 ngày, chưa nói được cho cả tháng.
3. **Khuyến nghị hướng "Giữ an toàn và gọn":** 3,6–4,9 ngày công, tạm không thêm tính năng học.
4. **Ngày 13/01 quyết định** có làm tiếp tính năng mới không, theo số ngày học thật trong kỳ 14/12–12/01.

## Việc làm trước 13/01 (2,6–2,9 ngày)

| Thứ tự | Việc | Vì sao |
|---|---|---|
| 1 | Chủ dự án: xuất file sao lưu từng máy, rồi đồng bộ, cất mã đồng bộ | Máy cũ chưa có bản sao ở cơ sở dữ liệu mới |
| 2 | Đếm đúng ngày học | Buổi ôn dở và bài Lộ trình ngữ pháp đang không được tính |
| 3 | Next.js 15.5.29 lên 15.5.31 | Bản vá bảo mật phát hành 15/12 |
| 4 | Sửa đồng bộ: giữ bản cũ sau kỳ nghỉ dài, bớt gọi khi tab ẩn | Tránh mất bản lùi và hết hạn mức |
| 5 | Mỗi lúc một banner ở Hôm nay; báo khi đồng bộ hỏng | Lỗi trung bình còn lại |
| 6 | Sửa tài liệu, gỡ Firebase và mã chết | Bớt thứ phải bảo trì |

Sau 13/01: lên Next.js 16 (1–2 ngày), hạn 31/01/2027 là lúc Next.js 15 hết được vá bảo mật.

## Chưa làm lúc này

- Ghi âm và nghe lại khi ôn thẻ: chờ đạt từ 12 ngày học.
- Thẻ Việt sang Anh nói thành tiếng: chờ dùng ghi âm từ 4/7 ngày.
- Kiểm đề và đáp án AI: lên đầu danh sách nếu có người đăng ký thi.

## Cần chủ dự án quyết định

1. App chủ yếu để học, hay để tập làm sản phẩm? Nếu là vế sau thì "ngày học" không phải thước đo đúng.
2. Vì sao mấy ngày qua không mở app: quên, bận, dùng công cụ khác hay chưa cần?
3. Có ai đăng ký thi TOEIC hoặc IELTS không, ngày nào?
4. Học trên máy nào, ở đâu, có chịu nói to không?
5. Đồng ý định nghĩa: ngày chỉ dịch hoặc tra từ không tính là ngày học?
6. **Giữ đồng bộ ở cơ sở dữ liệu mới (B), không đổi về A ngày 01/01?** Đổi về sẽ làm dữ liệu bị tách đôi.
7. Repo GitHub đang công khai. Báo cáo kỹ thuật nêu các điểm chưa vá, nên không đưa lên khi chưa quyết định.
8. Cho phép xoá bản đồng bộ thử ngày 25/12 ở B?

## Giới hạn

- Chưa thử mic, điện thoại thật và iOS.
- Chưa có số ngày học thật; nhật ký trước 21/12 đang khoá tới 01/01/2027.
- Công là ước lượng cho một người làm; phần Next.js 16 kém chắc nhất.

## Báo cáo chi tiết

| File | Phụ trách | Nội dung |
|---|---|---|
| [huong-nang-cap](2026-12-25-huong-nang-cap.md) | strategy-project-analyst | Các hướng, danh sách việc, kế hoạch 30 ngày |
| [review](2026-12-25-review.md) | strategy-quality-manager | Lỗi trong ba báo cáo; đã sửa một vòng, chưa kiểm lại lần hai |
| [trai-nghiem](../review/2026-12-25-trai-nghiem.md) | review-app-tester | Dùng thử production, số đo, ảnh |
| [soat-ky-thuat](../it/2026-12-25-soat-ky-thuat.md) | it-sa | Test, dữ liệu, bảo mật, nợ mã, phiên bản |
