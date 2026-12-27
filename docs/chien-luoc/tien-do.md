# Tiến độ – Phòng Chiến lược (ThankZ English)
Cập nhật: 2026-12-25

Bản tổng hợp mới nhất: [2026-12-25-tong-hop-nang-cap](2026-12-25-tong-hop-nang-cap.md).

## Đợt 25/12/2026

| Việc | Phụ trách | Hạn | Trạng thái | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| Hướng nâng cấp, kế hoạch 30 ngày | phòng Chiến lược | 2026-12-25 | xong | [huong-nang-cap](2026-12-25-huong-nang-cap.md) | Báo cáo xong; nội dung là đề xuất, chưa được duyệt |
| Review chất lượng ba báo cáo | strategy-quality-manager | 2026-12-25 | xong | [review](2026-12-25-review.md) | Đạt có điều kiện; các báo cáo đã sửa một vòng, chưa có lượt kiểm lại bản sửa |

## Kế hoạch 30 ngày mới (26/12/2026–24/01/2027): ĐỀ XUẤT, chủ dự án chưa duyệt

Hướng A, "Giữ an toàn và gọn". Tiến độ: 2/11 việc đã deploy 25/12 (4 và 7, commit `f90e042`). Số việc và chi tiết theo mục 4, 5 của [kế hoạch](2026-12-25-huong-nang-cap.md). Người phụ trách và hạn cũng là đề xuất.

| Việc | Phụ trách | Hạn | Trạng thái | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| 1. Xuất file sao lưu từng máy, rồi đồng bộ, cất mã | chủ dự án | 2026-12-28 | chưa làm | – | Sao lưu trước, đồng bộ sau |
| Chốt "ngày học", đếm mốc nền, cài lịch nhắc `.ics` | chủ dự án | 2026-12-28 | chưa làm | – | Mục 2 của kế hoạch |
| 7. Đếm đúng ngày học | phiên chính | 2026-12-28 | xong, đã deploy | commit `5e0550f` | Theo định nghĩa đề xuất: chỉ dịch hoặc tra từ thì không tính. Đọc bài Lộ trình đủ 1 phút thì tính |
| 3. Giữ bản đồng bộ của 3 ngày gần nhất | it-be | 2026-12-28 | chưa làm | – | |
| 4. Cập nhật Next trong nhánh 15 | phiên chính | 2026-12-28 | xong, đã deploy | commit `5e0550f` | 15.5.31; sửa luôn lockfile khiến `npm ci` lỗi |
| 5. Giãn nhịp đồng bộ | it-be | 2026-12-28 | chưa làm | – | Giữ lần đồng bộ lúc ẩn/hiện app |
| 2. Giữ nguyên DB đồng bộ, rà chi phí AI | chủ dự án | 2027-01-04 | chưa làm | – | Không đổi DB ngày 01/01 |
| 6. Một banner mỗi lúc ở Hôm nay, báo đồng bộ hỏng | it-fe | 2027-01-04 | chưa làm | – | Gồm T6 ở [tiến độ review](../review/tien-do.md) |
| 8. Sửa tài liệu DB, cấu hình trang | it-be | 2027-01-04 | chưa làm | – | |
| Đọc nhật ký DB A (chỉ đọc) | it-be | từ 2027-01-01 | chưa làm | – | Chờ DB A mở lại |
| 9. Gỡ Firebase | it-fe | 2027-01-12 | chưa làm | – | Bỏ nếu phần trước cổng vượt 3 ngày |
| 10. Xoá mã chết | it-fe | 2027-01-12 | chưa làm | – | Như việc 9 |
| Thử đồng bộ và mic trên điện thoại thật | chủ dự án | 2027-01-12 | chưa làm | – | |
| **Chốt cổng dừng** (kỳ 14/12–12/01) | chủ dự án | 2027-01-13 | chưa làm | – | Chọn nhánh theo mục 2 |
| 11. Lên Next 16, ESLint 9 | it-be; it-qa chạy e2e, PWA | 2027-01-18 | chưa làm | – | Chỉ khi đạt từ 4 ngày; dừng ở 2 ngày công; hạn cuối 31/01 |
| Theo kết quả cổng: 3.9 từ 19/01, phép thử 10 ngày, hoặc ghi lý do không mở app | theo nhánh | 2027-01-23 | chưa làm | – | Chỉ làm một nhánh |
| **Chốt hướng** A, B, C hoặc dừng | chủ dự án | 2027-01-24 | chưa làm | – | |

Rủi ro tiến độ: Next 16 là ước lượng kém chắc nhất.

## Lịch sử: đợt 14/12/2026

| Việc | Phụ trách | Hạn | Trạng thái | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| Thị trường, đối thủ | strategy-market-research | 2026-12-14 | xong | [thi-truong](2026-12-14-thi-truong.md) | Còn E10–E12 |
| Nhu cầu người dùng | strategy-user-needs-analyst | 2026-12-14 | xong | [nhu-cau](2026-12-14-nhu-cau.md) | Còn E13–E15 |
| Ý tưởng, ưu tiên | strategy-ideation | 2026-12-14 | xong | [y-tuong](2026-12-14-y-tuong.md) | Còn E6–E9 |
| Đánh giá khả thi, rủi ro | strategy-project-analyst | 2026-12-14 | xong | [danh-gia](2026-12-14-danh-gia.md) | Còn E1–E5 |
| Review chất lượng | strategy-quality-manager | 2026-12-14 | xong | [review](2026-12-14-review.md) | Nêu E1–E15 |
| Tổng hợp định hướng | phiên điều phối chính | 2026-12-14 | xong | [tong-hop](2026-12-14-tong-hop-dinh-huong.md) | Chỉ đính chính phần ảnh hưởng quyết định |

**Lưu ý:** E1–E15 trong file review **chưa được sửa vào 4 báo cáo**. Bản tổng hợp mới chỉ đính chính phần ảnh hưởng quyết định; khi số liệu khác nhau, lấy theo bản tổng hợp.

## Lịch sử: lộ trình 30 ngày cũ (14/12)

**Nếu chủ dự án duyệt kế hoạch mới, kế hoạch đó thay thế lộ trình này.** Chưa duyệt thì bảng dưới vẫn giữ nguyên trạng thái.

| Việc | Phụ trách | Hạn | Trạng thái | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| Đồng bộ 3 key, sửa 5 lỗi | phiên chính | Tuần 1 | xong | commit `19b598c`, đã push | |
| Xuất file sao lưu, ghi mốc nền (ngày học ở `/activity`, số thẻ đến hạn) | chủ dự án | Tuần 1 | chưa làm | – | Chưa có dấu hiệu đã làm |
| Roleplay bằng giọng và gợi ý | phiên chính | Tuần 2 | xong | commit `5169a0d`, đã push | Đợt 2.6 ở [tiến độ review](../review/tien-do.md); chưa thử mic và AI thật |
| Giữ từ gốc khi dịch Anh sang Việt | phiên chính | Tuần 2 | xong | `TranslationCard`, "Gieo từ gốc" | Đợt 2.5 |
| Thử tay thẻ nói: 20 câu trong 7 ngày | chủ dự án | Tuần 2 | chưa làm | – | Cổng cho I1 |
| Đố nhanh (ngoài lộ trình): thay `/vocab/quiz`, gộp một phần các quiz từ | phiên chính | - | xong | commit `b700b7c`, đã push | Quiz "Kiểm tra kiến thức" ở `/` vẫn giữ |
| Chỉ dùng, không làm thêm; kiểm đề AI nếu có người làm đề | chưa giao | Tuần 3 | chưa làm | – | 0–2 ngày |
| Thẻ "Nói ra được" (I1) | chưa giao | Tuần 4 | chưa làm | – | 0–6 ngày; ghi âm dưới 4/7 ngày thì không làm |

Tổng công ước lượng: 6,5–15,5 ngày. Cổng dừng: người dùng chính học dưới 12/30 ngày (đếm ở `/activity`) thì ngừng làm tính năng mới.

## Bị chặn / cần quyết định
Chờ chủ dự án:
- Duyệt, sửa hay bỏ kế hoạch 30 ngày mới; đồng ý định nghĩa "ngày học".
- Có đưa báo cáo kỹ thuật 25/12 lên repo GitHub công khai không (đưa nguyên, lược bớt, hay giữ ở máy)? Quyết trước khi commit.
- Có đồng ý xoá bản đồng bộ thử 25/12 ở DB B không? Chưa xoá.
- Trả lời 4 câu hỏi ở mục 6 của [kế hoạch](2026-12-25-huong-nang-cap.md).

4 câu hỏi từ 14/12, chưa có trả lời (câu 1, 2 đã gộp vào mục 6 nói trên):
1. Ai đang dùng app, có ai đăng ký thi không?
2. iPhone hay Android, học ở đâu, có chịu nói to không?
3. Trung/Nhật/Hàn có người dùng thật không?
4. Đang trả bao nhiêu cho OpenCode Go?

## Tiếp theo
1. Chủ dự án xuất file sao lưu trên từng máy (nên làm dù chưa duyệt kế hoạch).
2. Chủ dự án duyệt kế hoạch mới, chốt "ngày học" và các mục chờ ở trên.
3. it-be làm việc 3, 5.
4. Đã sửa 5 kịch bản e2e hỏng (commit `82db503`, deploy 25/12): 4 test cũ, 1 lỗi app khi trình duyệt chặn lưu trữ.

Còn lại từ 14/12: sửa E1–E15 vào 4 báo cáo nếu còn dùng chúng làm căn cứ; sau đó kiểm lại E1–E4 và E7.

## Tuần 1 đã làm (2026-12-14, commit `19b598c`)

- Sau đó, đợt 1 của đánh giá web: commit `9663068`, báo cáo `9a912b2`, đã push; Vercel báo deploy thành công cho `9a912b2` (kiểm 2026-12-15); 921 test qua. Chưa thử trên điện thoại thật.

- Đồng bộ thêm `grammarRoadmap` (giữ số sao cao nhất), `sentenceCards`, `lookupHistory` (tối đa 20).
- Roleplay và shadowing không còn điểm band (mastery, biểu đồ, lịch sử, tìm kiếm).
- `/today`: khối ôn cắt theo ngân sách; không có gì đến hạn thì "Học từ mới" lên đầu.
- Chuỗi ngày tính tới hôm qua khi hôm nay chưa học; "Xong" sau ôn về `/today`.
- Kiểm: 916 test (Node 22), `tsc`, lint đều qua; đã xem `/today` và `/speak/history` trên trình duyệt.
- Còn lại của tuần 1, chủ dự án tự làm: xuất file sao lưu, ghi mốc nền (ngày học ở `/activity`, số thẻ đến hạn), trả lời 4 câu hỏi.
