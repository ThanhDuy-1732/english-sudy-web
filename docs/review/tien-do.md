# Tiến độ – review (đánh giá bản web deploy)
Cập nhật: 2026-12-25

Đợt thử lại 25/12: xong. T6 còn ở Hôm nay buổi tối, tách thành dòng riêng, chưa làm. Phần dưới là số liệu của các đợt trước.

Đợt đánh giá: 4/4 việc xong. Đề xuất phát triển: 8/10 việc xong (đợt 1 và đợt 2); tổng gồm 9 việc theo đợt và nhóm việc nhỏ. Đã commit `9663068`, báo cáo `9a912b2`, đã push; Vercel báo deploy thành công cho `9a912b2` (kiểm 2026-12-15). 921 test qua. Sau đó: Đố nhanh `b700b7c` (ngoài danh sách) và hội thoại nhập vai `5169a0d`, đã push 2026-12-19; 933 test qua, bộ e2e chưa chạy.

| Việc | Phụ trách | Hạn | Trạng thái | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| Đánh giá trải nghiệm | review-app-tester | - | xong | [trai-nghiem](2026-12-14-trai-nghiem.md), [anh/](anh/) | |
| So sánh tính năng đối thủ | review-competitor-features | - | xong | [doi-thu](2026-12-14-doi-thu-tinh-nang.md) | Nguồn công khai, không cài thử |
| Phản hồi persona | review-user-persona | - | xong | [persona](2026-12-14-persona.md) | Mô phỏng, không thay người dùng thật |
| Tổng hợp đánh giá | Phiên điều phối chính | - | xong | [tong-hop](2026-12-14-tong-hop-danh-gia-web.md) | |
| Thử lại bản production 25/12 | review-app-tester | 2026-12-25 | xong | [trai-nghiem](2026-12-25-trai-nghiem.md), [anh/](anh/) | C1–C3 hết; C4 hết ở Tra từ và Dịch; máy giả lập, chưa thử mic và điện thoại thật |
| Đợt 1.1: màn ôn gọn (ẩn banner `/review`, đưa nút chấm thẻ vào màn hình) | phiên chính | 2026-12-14 | xong | commit `9663068`, đã deploy | Test và trình duyệt khung điện thoại đã qua; chưa thử điện thoại thật |
| T6: hai banner chồng ở Hôm nay buổi tối | it-fe (đề xuất) | 2027-01-04 (đề xuất) | chưa làm | – | Việc 6 trong [kế hoạch mới](../chien-luoc/2026-12-25-huong-nang-cap.md), chờ duyệt. Dòng 1.1 chỉ xong cho màn ôn |
| Đợt 1.2: tự cuộn tới kết quả ở Gieo từ và Dịch, thêm `aria-live` | phiên chính | 2026-12-14 | xong | commit `9663068`, đã deploy | Test và trình duyệt khung điện thoại đã qua; chưa thử điện thoại thật |
| Đợt 1.3: một bộ đếm chuỗi ngày cho `/` và `/today` | phiên chính | 2026-12-14 | xong | commit `9663068`, đã deploy | Test và trình duyệt khung điện thoại đã qua; chưa thử điện thoại thật |
| Đợt 1.4: gọi AI có thời hạn (40 giây, việc dài 120 giây), nút Huỷ ở Gieo từ, Dịch, Tra từ | phiên chính | 2026-12-14 | xong | commit `9663068`, đã deploy | Test và trình duyệt khung điện thoại đã qua; chưa thử điện thoại thật |
| Đợt 2.5: lưu được từ gốc khi dịch Anh sang Việt | phiên chính | 2026-12-19 | xong | `TranslationCard`, "Gieo từ gốc" | Cả Trung, Nhật, Hàn; câu dài quá 6 từ chỉ có hướng dẫn. Đã thử với AI thật, chạy trên máy |
| Đợt 2.6: roleplay có mic, đọc to câu AI, nút Gợi ý (giữ ô gõ) | phiên chính | 2026-12-19 | xong | commit `5169a0d`, đã push | Đã thử trên khung điện thoại với AI giả; chưa thử mic và AI thật |
| Đợt 2.7: nút "Lưu để ôn" ở câu sửa sau roleplay và bài viết | phiên chính | 2026-12-19 | xong | roleplay: commit `5169a0d`; bài viết: đã push cùng ngày | Bài viết: đã thử với AI chấm thật, chạy trên máy |
| Đợt 2.8: giải thích "vì sao sai" bằng tiếng Việt, giữ ví dụ tiếng Anh | phiên chính | 2026-12-19 | xong | `src/lib/explain-vi.ts` | Bài viết, bài nói, roleplay, đề thi, ngữ pháp. Nội dung đã lưu trước đó vẫn tiếng Anh |
| Đợt 3.9: ghi âm, nghe lại khi ôn thẻ | Chưa giao | - | chưa làm | - | Dùng 4/7 ngày thì mới làm thẻ Việt sang Anh |
| Việc nhỏ làm kèm: precache, dịch trang offline/404, menu desktop, tương phản và ARIA, sinh câu ví dụ cùng lúc sinh từ | Chưa giao | - | chưa làm | - | Chi tiết trong bản tổng hợp |

## Bị chặn / cần quyết định
- Chủ dự án: duyệt kế hoạch 30 ngày mới hay không (T6 nằm trong đó).
- Chủ dự án: có đưa báo cáo kỹ thuật 25/12 lên repo GitHub công khai không (đưa nguyên, lược bớt, hay giữ ở máy)? Quyết trước khi commit.
- Chủ dự án: có đồng ý xoá bản đồng bộ thử 25/12 ở DB B không? Chưa xoá.
- Chủ dự án: có người sắp thi không? Nếu có, kiểm đề và đáp án AI phải xếp trên đợt 3.
- Rủi ro: chưa thử micro, điện thoại thật và iOS, đồng bộ giữa hai máy, thi thử, kết thúc roleplay, chất lượng đề và điểm AI.

## Tiếp theo
1. Chủ dự án trả lời các mục chờ ở trên.
2. Nếu duyệt kế hoạch: làm T6 cùng phần báo đồng bộ hỏng (việc 6).
3. Chủ dự án thử đồng bộ và mic (roleplay), Đố nhanh trên điện thoại thật.
4. 3.9 (ghi âm, nghe lại) và nhóm việc nhỏ: theo kế hoạch mới thì chờ cổng 13/01 hoặc điều kiện riêng của từng việc. Nếu có người sắp thi, kiểm đề và đáp án AI xếp trước 3.9.
