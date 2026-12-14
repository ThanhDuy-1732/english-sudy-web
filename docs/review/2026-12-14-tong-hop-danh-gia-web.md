# Đánh giá bản web đã deploy và ý tưởng phát triển (2026-12-14)

Phòng Review. Đối tượng: bản production có commit `19b598c`.

## Kết luận

1. **App chạy ổn:** không thấy lỗi JavaScript, tràn ngang hay mất dữ liệu ở 32 đường dẫn. Điểm: giao diện và ổn định 4/5; dễ dùng, hiệu năng, accessibility, mobile 3/5.
2. **Cái đang cản việc học nhất là thao tác trên điện thoại, không phải thiếu tính năng:** phải cuộn mới chấm được thẻ, kết quả hiện ngoài màn hình, chờ AI không huỷ được.
3. **Hướng đã chốt vẫn đúng** ("gặp hoặc sai, rồi nói lại được"). Đối thủ và phản hồi nhập vai không đưa ra lý do để đổi.
4. **Một ý mới đáng thử:** khi ôn thẻ, ghi âm giọng mình rồi nghe lại (không chấm, không AI). Là nút phụ, không bắt buộc.

## Đề xuất theo thứ tự

Công là ước lượng.

### Đợt 1: sửa cái đang vướng (khoảng 2–3 ngày)

| # | Việc | Nguồn |
|---|---|---|
| 1 | Màn ôn gọn: ẩn banner ở `/review`, ghim hàng Quên/Khó/Được/Dễ | Trải nghiệm C1, T6 |
| 2 | Tự cuộn tới kết quả ở Gieo từ và Dịch, báo bằng `aria-live` | C2 |
| 3 | Một bộ đếm chuỗi ngày cho cả `/` và `/today` | C3 |
| 4 | Gọi AI có thời hạn (khoảng 40 giây), nút Huỷ và Thử lại | C4 |

### Đợt 2: nối vòng "gặp hoặc sai, nói lại được" (khoảng 3–5 ngày)

| # | Việc | Ghi chú |
|---|---|---|
| 5 | Lưu được từ gốc khi dịch Anh sang Việt | Chỉ `/translate` bị đứt |
| 6 | Roleplay có mic, đọc to câu AI, nút Gợi ý (giữ ô gõ) | Các thành phần đã có sẵn |
| 7 | Nút "Lưu để ôn" ở câu sửa sau roleplay và bài viết | Lỗi nói, viết chưa quay lại thành bài ôn |
| 8 | Giải thích "vì sao sai" bằng tiếng Việt, giữ ví dụ tiếng Anh | Chỉ đổi câu lệnh sinh nội dung |

### Đợt 3: thử trước khi làm lớn

| # | Việc | Cổng |
|---|---|---|
| 9 | Ghi âm, nghe lại khi ôn thẻ | Dùng 4/7 ngày thì mới làm thẻ Việt sang Anh |

### Nhỏ, làm kèm khi tiện
Thêm `/pronounce`, `/lookup`, `/grammar/roadmap`, `/write/custom` vào precache; dịch thông báo offline và trang 404; hiện đủ menu desktop; sửa tương phản màu và nhãn ARIA; sinh câu ví dụ cùng lúc sinh từ (giảm lượt gọi AI).

## Chưa nên làm
Màn onboarding riêng (1–2 người đã quen), streak mua bằng tiền ảo, tự chấm phát âm từng âm, push notification riêng, kho đề hay khoá học.

## Giới hạn và giả định cần bạn xác nhận

- Persona là **mô phỏng**, một agent đóng cả 4 vai; không phải bằng chứng độc lập.
- Chưa thử: micro, điện thoại thật và iOS, đồng bộ giữa hai máy, thi thử, kết thúc roleplay, chất lượng đề và điểm AI.
- So sánh đối thủ dựa trên nguồn công khai, không cài thử app nào.
- **Có người sắp thi không?** Có thì kiểm đề và đáp án AI phải xếp trên đợt 3.

## Báo cáo chi tiết

| File | Nội dung |
|---|---|
| `2026-12-14-trai-nghiem.md`, `anh/` | Điểm, lỗi và bước tái hiện, ảnh chụp |
| `2026-12-14-doi-thu-tinh-nang.md` | Ma trận tính năng 7 đối thủ |
| `2026-12-14-persona.md` | 4 persona, 8 câu hỏi cho người dùng thật |
