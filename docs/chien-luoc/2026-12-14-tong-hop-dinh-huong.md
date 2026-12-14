# ThankZ English: tổng hợp định hướng phát triển (2026-12-14)

## Kết luận

1. **Giữ app là công cụ cá nhân.** Chưa mở cho người lạ, chưa thu phí.
2. **Hướng phát triển: "gặp hoặc sai, rồi nói lại được".** Phần hiểu và nhớ từ đã tốt; phần yếu nhất là bật ra thành tiếng.
3. **Sửa lỗi trước, thêm tính năng sau.** Nhiều số đo và kế hoạch ngày đang sai.
4. **Thử tay trước khi làm tính năng lớn** (thẻ Việt sang Anh, nói thành tiếng): 20 câu, 7 ngày, ghi âm bằng điện thoại. Ghi âm dưới 4/7 ngày thì không làm.
5. **Không thêm module, ngôn ngữ hay part thi mới** lúc này.

## Lỗi cần sửa (đã đọc trong mã, chưa tái hiện trên giao diện)

| Lỗi | Nơi |
|---|---|
| Tiến độ lộ trình ngữ pháp, thẻ ôn câu, lịch sử tra từ không đồng bộ giữa máy. Bật đồng bộ thì nhắc sao lưu bị ẩn, nên dễ mất. File sao lưu vẫn chứa đủ | `lib/sync.ts`, `BackupReminder` |
| Shadowing đọc đúng 100% chỉ được 0.9/9 | `app/speak/shadowing/page.tsx` |
| Roleplay lưu 0 điểm, kéo tụt mastery và biểu đồ Nói | `app/speak/roleplay/[id]/page.tsx` |
| `/today` bỏ cả mục Ôn tập khi tồn đọng; người mới chọn 15/30 phút không có từ mới | `lib/plan/generate-plan.ts` |
| Chuỗi ngày hiện 0 trước khi học, ở cả `/today` và `/` | `lib/streak.ts`, `lib/daily-challenge.ts` |

Khi thêm vào đồng bộ, `grammarRoadmap` cần luật gộp "giữ số sao cao nhất".

## Lộ trình 30 ngày

| Tuần | Việc | Công (ngày, ước lượng) |
|---|---|---|
| 1 | Xuất file sao lưu, đồng bộ 3 key, sửa các lỗi trên, ghi mốc nền | khoảng 4,5 |
| 2 | Giữ từ gốc khi dịch Anh sang Việt; roleplay bằng giọng và gợi ý; thử tay thẻ nói | khoảng 2–3 |
| 3 | Chỉ dùng, không làm thêm. Kiểm chất lượng đề AI nếu có người làm đề | 0–2 |
| 4 | Đạt cổng thử tay thì làm thẻ "Nói ra được" (I1, 4–6 ngày) | 0–6 |

Tổng 6,5–15,5 ngày.

**Cổng dừng:** người dùng chính học dưới 12 ngày trong 30 ngày thì ngừng làm tính năng mới. Đếm ngày học ở `/activity`.

## Đính chính so với các báo cáo (theo review)

- Tổng công là 6,5–15,5 ngày, không phải 11–17.
- `/admin` chỉ trả 20 trang mở nhiều nhất, nên không kết luận được trang nào không ai mở.
- Thẻ từ đã có Viết câu, Điền từ, Nghe. Cái còn thiếu là chiều Việt sang Anh nói thành tiếng.
- `/lookup` đã gieo được từ tiếng Anh. Chỗ đứt chỉ ở `/translate`, nên giá trị của "giữ từ gốc" thấp hơn báo cáo ý tưởng nêu.
- Lỗi Nói và chấm bài Viết chưa vào sổ lỗi, nên vòng "lỗi quay lại thành bài ôn" mới có một phần.

## Giả định cần bạn xác nhận

1. Ai đang dùng app, có ai đăng ký thi không? Có thì kiểm chất lượng đề và điểm AI lên đầu.
2. iPhone hay Android, học ở đâu, có chịu nói to không? (Menu Chia sẻ sang app không chạy trên iOS.)
3. Trung/Nhật/Hàn có người dùng thật không?
4. Đang trả bao nhiêu cho OpenCode Go?

Chưa có: phỏng vấn người học, số liệu dùng thật, chạy thử giao diện.

## Báo cáo chi tiết

| File | Nội dung |
|---|---|
| `2026-12-14-thi-truong.md` | Đối thủ, giá, SWOT, điều kiện mở rộng |
| `2026-12-14-nhu-cau.md` | Persona, hành trình, điểm ma sát |
| `2026-12-14-y-tuong.md` | 10 ý tưởng, ưu tiên |
| `2026-12-14-danh-gia.md` | Go/No-go, rủi ro, cổng dừng |
| `2026-12-14-review.md` | Lỗi và chỗ mâu thuẫn trong 4 báo cáo |
