# Mèo Cam: pet trong app

## Vì sao
Tạo cảm xúc vui, làm người học muốn mở app hơn. Mèo phản ứng với việc học, không trách móc.

## Cách làm đã cân nhắc
- **Phản ứng với việc học (đã chọn):** dùng dữ liệu có sẵn (phiên học, chuỗi ngày, từ cần tưới).
- Chỉ chạy cho vui: rẻ nhất, nhanh chán.
- Nuôi pet (cho ăn, lên cấp, mua đồ): cuốn nhất, là dự án riêng. **Không làm** ở đây.

## Hành vi
- Mèo cam (SVG vẽ tay, chuyển động bằng CSS, không thêm thư viện) đi dạo dọc mép dưới, trên thanh tab điện thoại, bên phải sidebar máy tính. Lúc rảnh: ngồi, liếm lông, ngủ.
- Hôm nay chưa học: ngái ngủ, hầu như ngủ. Đã học: tỉnh táo, hay đi dạo. "Đã học" = `isStudySession` như mọi chỗ khác.
- Chạm: nhảy, thả tim, nói một câu ngắn (số cây đang khát, chuỗi ngày, lời rủ học).
- Xong một phiên học (`finishSession`, có ít nhất 1 mục): nhảy mừng khoảng 5 giây.
- Ẩn khi thi, quiz, ôn thẻ, nói, viết, `/admin`, và khi đang gõ. Ở các trang đang học, mèo chỉ hiện ra để mừng rồi ẩn lại.
- `prefers-reduced-motion`: ngồi yên, vẫn chạm và nói được.
- Chỉ con mèo nhận chạm, phần còn lại của dải không chặn nút. Mèo chỉ nghỉ gần hai mép, giữa màn hình chỉ đi ngang qua.
- Công tắc "Mèo Cam" ở Cài đặt → Hồ sơ, mặc định bật, lưu riêng từng máy (`petOff`).

## Kế hoạch
1. `src/lib/pet.ts` + test: bật/tắt, `petStatus`, `petLine`, `isBusyPath`; `finishSession` phát sự kiện `study-finished`.
2. `src/components/PetCat.tsx` + test, CSS trong `globals.css`, gắn vào `layout.tsx`, công tắc trong Cài đặt.
3. Test, lint, build, xem thử điện thoại/máy tính, sáng/tối. Cập nhật `CONTEXT.md`.

## Cập nhật 2026-12-30: chạy khắp màn hình
- Mèo đi khắp vùng nội dung thay vì chỉ mép dưới; thích ngồi trên mép các khung. Thay cho luật "nghỉ gần hai mép": chỉ nghỉ ở chỗ không đè nút hay chữ, và tự tránh khi cuộn trang làm nó đè lên.
- Thêm: chạy nhanh, đuổi bướm, vờn len, vươn vai, lăn ngửa; kéo để nhấc mèo sang chỗ khác.
- Giữ nguyên: ẩn khi làm bài/gõ chữ, giảm chuyển động, công tắc.
