# Tiến độ – review (đánh giá bản web deploy)
Cập nhật: 2026-12-14

Đợt đánh giá: 4/4 việc xong. Đề xuất phát triển: 0/10 việc bắt đầu (9 việc theo đợt và nhóm việc nhỏ). Chưa commit gì.

| Việc | Phụ trách | Hạn | Trạng thái | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| Đánh giá trải nghiệm | review-app-tester | - | xong | [trai-nghiem](2026-12-14-trai-nghiem.md), [anh/](anh/) | |
| So sánh tính năng đối thủ | review-competitor-features | - | xong | [doi-thu](2026-12-14-doi-thu-tinh-nang.md) | Nguồn công khai, không cài thử |
| Phản hồi persona | review-user-persona | - | xong | [persona](2026-12-14-persona.md) | Mô phỏng, không thay người dùng thật |
| Tổng hợp đánh giá | Phiên điều phối chính | - | xong | [tong-hop](2026-12-14-tong-hop-danh-gia-web.md) | |
| Đợt 1.1: màn ôn gọn (ẩn banner `/review`, đưa nút chấm thẻ vào màn hình) | phiên chính | 2026-12-14 | xong | mã chưa commit | Test và trình duyệt khung điện thoại đã qua |
| Đợt 1.2: tự cuộn tới kết quả ở Gieo từ và Dịch, thêm `aria-live` | phiên chính | 2026-12-14 | xong | mã chưa commit | Test và trình duyệt khung điện thoại đã qua |
| Đợt 1.3: một bộ đếm chuỗi ngày cho `/` và `/today` | phiên chính | 2026-12-14 | xong | mã chưa commit | Test và trình duyệt khung điện thoại đã qua |
| Đợt 1.4: gọi AI có thời hạn (40 giây, việc dài 120 giây), nút Huỷ ở Gieo từ, Dịch, Tra từ | phiên chính | 2026-12-14 | xong | mã chưa commit | Test và trình duyệt khung điện thoại đã qua |
| Đợt 2.5: lưu được từ gốc khi dịch Anh sang Việt | Chưa giao | - | chưa làm | - | Cả đợt ước 3–5 ngày |
| Đợt 2.6: roleplay có mic, đọc to câu AI, nút Gợi ý (giữ ô gõ) | Chưa giao | - | chưa làm | - | |
| Đợt 2.7: nút "Lưu để ôn" ở câu sửa sau roleplay và bài viết | Chưa giao | - | chưa làm | - | |
| Đợt 2.8: giải thích "vì sao sai" bằng tiếng Việt, giữ ví dụ tiếng Anh | Chưa giao | - | chưa làm | - | |
| Đợt 3.9: ghi âm, nghe lại khi ôn thẻ | Chưa giao | - | chưa làm | - | Dùng 4/7 ngày thì mới làm thẻ Việt sang Anh |
| Việc nhỏ làm kèm: precache, dịch trang offline/404, menu desktop, tương phản và ARIA, sinh câu ví dụ cùng lúc sinh từ | Chưa giao | - | chưa làm | - | Chi tiết trong bản tổng hợp |

## Bị chặn / cần quyết định
- Chủ dự án: có người sắp thi không? Nếu có, kiểm đề và đáp án AI phải xếp trên đợt 3.
- Rủi ro: chưa thử micro, điện thoại thật và iOS, đồng bộ giữa hai máy, thi thử, kết thúc roleplay, chất lượng đề và điểm AI.

## Tiếp theo
1. Chủ dự án trả lời hai câu hỏi trên.
2. Commit và deploy đợt 1, rồi thử trên điện thoại thật.
3. Nếu có người sắp thi: thêm việc kiểm đề và đáp án AI, xếp trước đợt 3.
