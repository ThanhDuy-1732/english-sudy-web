# Hội thoại nhập vai: nói, nghe, gợi ý, lưu để ôn (thiết kế ngắn, đã duyệt 2026-12-19)

**Mục đích:** nối vòng "gặp hoặc sai, rồi nói lại được" ở `/speak/roleplay/[id]`.

**Cách làm đã xét**
- Rảnh tay hoàn toàn (nói xong tự gửi): nhanh hơn, nhưng nhận dạng sai thành lỗi ngữ pháp giả.
- Mic điền vào ô gõ, người học xem lại rồi gửi (**chọn**): dùng lại `MicButton`, giữ ô gõ.
- Lưu câu sửa vào sổ lỗi: sổ lỗi không có lịch ôn. Chọn thẻ câu (`SentenceCard`): có FSRS, đồng bộ, sao lưu.

**Hành vi**
- Câu AI có nút 🔊; tự đọc chỉ khi lượt vừa gửi được nói bằng mic (gõ thì im lặng).
- "Gợi ý" mở các câu AI đề xuất; trước lượt đầu dùng `mustUse` (tiếng Anh). Chạm thì điền vào ô, không gửi.
- "Lưu để ôn" ở câu sửa trong hội thoại và ở màn kết thúc. Thẻ: mặt trước câu sai, mặt sau câu đúng và ghi chú.
- Lỗi gọi AI: không thêm lượt giả; trả tin nhắn về ô nhập và báo lỗi.
- "Thử lại" bắt đầu phiên mới tại chỗ. Câu trả lời về muộn của phiên cũ bị bỏ.
