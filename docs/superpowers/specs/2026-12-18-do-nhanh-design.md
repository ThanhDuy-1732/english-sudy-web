# Đố nhanh (thiết kế ngắn, đã duyệt 2026-12-18)

**Mục đích:** một lượt ôn chủ động khoảng 2 phút từ chính các từ đã lưu, đỡ chán hơn lật thẻ.

**Cách làm đã xét**
- Thêm trang đố riêng: dễ làm, nhưng thành quiz thứ tư.
- Thay `/vocab/quiz` bằng Đố nhanh (**chọn**): gộp chỗ trùng, giữ đường dẫn, không sửa service worker.
- Đố vui nhiều người: khác hẳn mục đích, cần backend.

**Nội dung:** tối đa 10 câu, từ đến hạn trước, rồi từ khó (FSRS difficulty cao, mastery thấp). Xen kẽ chọn nghĩa,
nghe rồi gõ, nghĩa Việt rồi gõ từ. Cuối lượt: điểm, từ sai, làm lại từ sai. Ghi phiên học (tính chuỗi ngày).
Không gọi AI. Không đổi lịch ôn SRS. Vào từ `/today`. Cần ít nhất 4 từ mỗi ngôn ngữ.

**Khác bản đã duyệt:** quiz "Kiểm tra kiến thức" ở `/` được giữ, vì nó kiểm tra cả thẻ chưa lưu,
Đố nhanh (chỉ dùng từ đã lưu) không thay được.

**Kế hoạch:** (1) `pickWords`/`buildRound`/`isCorrect` trong `lib/vocab-quiz.ts` + test; (2) viết lại trang
`/vocab/quiz` + test; (3) lối vào ở `/today`, sửa e2e, `CONTEXT.md`.
