# Tiến độ – Phòng Chiến lược (ThankZ English)
Cập nhật: 2026-12-14

| Việc | Phụ trách | Hạn | Trạng thái | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| Thị trường, đối thủ | strategy-market-research | 2026-12-14 | xong | [thi-truong](2026-12-14-thi-truong.md) | Còn E10–E12 |
| Nhu cầu người dùng | strategy-user-needs-analyst | 2026-12-14 | xong | [nhu-cau](2026-12-14-nhu-cau.md) | Còn E13–E15 |
| Ý tưởng, ưu tiên | strategy-ideation | 2026-12-14 | xong | [y-tuong](2026-12-14-y-tuong.md) | Còn E6–E9 |
| Đánh giá khả thi, rủi ro | strategy-project-analyst | 2026-12-14 | xong | [danh-gia](2026-12-14-danh-gia.md) | Còn E1–E5 |
| Review chất lượng | strategy-quality-manager | 2026-12-14 | xong | [review](2026-12-14-review.md) | Nêu E1–E15 |
| Tổng hợp định hướng | phiên điều phối chính | 2026-12-14 | xong | [tong-hop](2026-12-14-tong-hop-dinh-huong.md) | Chỉ đính chính phần ảnh hưởng quyết định |

**Lưu ý:** E1–E15 trong file review **chưa được sửa vào 4 báo cáo**. Bản tổng hợp mới chỉ đính chính phần ảnh hưởng quyết định; khi số liệu khác nhau, lấy theo bản tổng hợp.

## Việc theo lộ trình 30 ngày

| Việc | Phụ trách | Hạn | Trạng thái | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| Xuất file sao lưu, đồng bộ 3 key, sửa 5 lỗi, ghi mốc nền | phiên chính | Tuần 1 | đang làm | mã chưa commit | Đồng bộ và sửa lỗi xong; còn sao lưu, mốc nền |
| Giữ từ gốc khi dịch Anh sang Việt; roleplay bằng giọng và gợi ý; thử tay thẻ nói | chưa giao | Tuần 2 | chưa làm | – | 2–3 ngày; thử tay 20 câu trong 7 ngày |
| Chỉ dùng, không làm thêm; kiểm đề AI nếu có người làm đề | chưa giao | Tuần 3 | chưa làm | – | 0–2 ngày |
| Thẻ "Nói ra được" (I1) | chưa giao | Tuần 4 | chưa làm | – | 0–6 ngày; ghi âm dưới 4/7 ngày thì không làm |

Tổng công ước lượng: 6,5–15,5 ngày. Cổng dừng: người dùng chính học dưới 12/30 ngày (đếm ở `/activity`) thì ngừng làm tính năng mới.

## Bị chặn / cần quyết định
Chủ dự án cần trả lời 4 câu hỏi:
1. Ai đang dùng app, có ai đăng ký thi không?
2. iPhone hay Android, học ở đâu, có chịu nói to không?
3. Trung/Nhật/Hàn có người dùng thật không?
4. Đang trả bao nhiêu cho OpenCode Go?

## Tiếp theo
1. Chủ dự án trả lời 4 câu hỏi và giao người phụ trách tuần 1.
2. Commit và deploy đợt sửa tuần 1, xuất file sao lưu, ghi mốc nền.
3. Sửa E1–E15 vào 4 báo cáo nếu còn dùng chúng làm căn cứ; sau đó kiểm lại E1–E4 và E7.

## Tuần 1 đã làm (2026-12-14, chưa commit)

- Đồng bộ thêm `grammarRoadmap` (giữ số sao cao nhất), `sentenceCards`, `lookupHistory` (tối đa 20).
- Roleplay và shadowing không còn điểm band (mastery, biểu đồ, lịch sử, tìm kiếm).
- `/today`: khối ôn cắt theo ngân sách; không có gì đến hạn thì "Học từ mới" lên đầu.
- Chuỗi ngày tính tới hôm qua khi hôm nay chưa học; "Xong" sau ôn về `/today`.
- Kiểm: 916 test (Node 22), `tsc`, lint đều qua; đã xem `/today` và `/speak/history` trên trình duyệt.
- Còn lại của tuần 1, chủ dự án tự làm: xuất file sao lưu, ghi mốc nền (ngày học ở `/activity`, số thẻ đến hạn), trả lời 4 câu hỏi.
