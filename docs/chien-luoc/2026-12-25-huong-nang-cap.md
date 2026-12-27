# ThankZ English: chốt hướng nâng cấp (2026-12-25)

Nhãn: **[Đo]** số đo hoặc đã đọc trong mã; **[SL]** suy luận; **[GT]** giả định. Công là ước lượng cho một người làm.

## Kết luận

1. **Vấn đề chính nhiều khả năng là app không được mở đều**, không phải thiếu tính năng hay mã kém. Bằng chứng mới phủ khoảng 4 ngày, chưa đủ để kết luận cả tháng.
2. **Khuyến nghị: hướng A, "Giữ an toàn và gọn".** Khoảng 2,6–2,9 ngày việc nhỏ trước cổng, rồi 1–2 ngày lên Next 16 sau cổng. Không thêm tính năng học cho tới khi có số ngày học thật.
3. **Số còn thiếu nằm ngay trên máy của bạn.** `/activity` cho số ngày học tối thiểu; không phải chờ DB A mở lại.
4. **Chốt cổng dừng ngày 13/01/2027**, theo định nghĩa "ngày học" ở mục 2 (cần bạn đồng ý).

## 1. Vấn đề chính là gì

| Khả năng | Bằng chứng | Độ mạnh |
|---|---|---|
| Không có người dùng đều | [Đo] Từ 21/12 13:48 tới 25/12 09:00 (giờ VN), DB chỉ có 2 lượt mở `/`, cách nhau 3 ms, từ hai thiết bị, không có thời gian ở lại, không gọi AI. [Đo] Theo dõi chạy đúng: 10/10 tín hiệu thử đã vào DB. [SL] Hai lượt đó là máy tự động | **Vừa**: rõ cho 4 ngày này, chưa nói được gì về cả tháng |
| Chất lượng kỹ thuật | [Đo] 989 test đạt, build qua, không có lỗi JS trong các luồng đã thử. Trung vị 4 trang hiện dưới 1 giây trên máy giả lập, mạng thường; lần mở đầu tiên 1,8 giây; 5/378 lượt mở quá 15 giây, nhiều khả năng do mạng máy thử | **Vừa** là không phải vấn đề chính. Chưa thử điện thoại thật, iOS, mic. Vẫn có vài chỗ an toàn cần vá |
| Thiếu tính năng | [Đo] Đố nhanh, roleplay bằng giọng, lưu câu sửa, giải thích tiếng Việt đều vào mã ngày 19/12. Từ 21/12 không thấy ai dùng | **Yếu** cho việc cần thêm: những thứ vừa làm còn chưa được dùng thử thật |

Những điều có thể làm nhận định trên sai:
- Trình duyệt của bạn chặn theo dõi, hoặc app chạy khi không có mạng.
- Safari có thể xoá dữ liệu trang sau 7 ngày không tương tác nếu app chưa cài ra màn hình chính. Khi đó `/activity` trống **không** có nghĩa là không học.
- Bốn ngày này là dịp cuối năm, bận bất thường.
- Dữ liệu trước 21/12 nằm ở DB A, đang khoá tới 01/01/2027.

Biết "không mở" chưa cho biết **vì sao**. Quên, bận, dùng công cụ khác hay không còn cần học là bốn chuyện khác nhau, cần bốn cách xử lý khác nhau.

## 2. Áp dụng cổng dừng

**Cổng đã chốt 14/12:** học dưới 12 trong 30 ngày thì ngừng làm tính năng mới.

**Hiện tại: chưa trượt, cũng chưa đạt.** Cổng gốc không ghi ngày bắt đầu; báo cáo này hiểu kỳ tính là 14/12–12/01. Nếu ba ngày trọn 22, 23, 24/12 đều không học, vẫn còn tối đa 27 ngày, nên chưa thể kết luận. Trong lúc chờ, không làm tính năng mới.

**"Ngày học" (đề xuất, chờ bạn đồng ý):** ngày có ít nhất một thẻ được ôn và chấm, hoặc hoàn thành một bài học, quiz, bài nói, bài viết. Ngày chỉ dịch hoặc tra từ **không** tính. Định nghĩa này chặt hơn cách đếm `/activity` của cổng gốc.

**`/activity` chỉ cho số tối thiểu.** [Đo, đọc mã]
- Rời Ôn tập khi còn thẻ đến hạn thì phiên bị huỷ, dù đã chấm nhiều thẻ.
- Bài ở Lộ trình ngữ pháp không được ghi thành phiên.
- Việc 7 sửa hai chỗ này, nhưng không khôi phục được các ngày đã qua.

**Cách đếm, khoảng 10 phút, lần đầu ngày 26/12:**
1. Mở `/activity` trên từng máy, từng trình duyệt. Gộp các máy, mỗi ngày tính một lần. Hai người dùng thì đếm riêng.
2. Bỏ ngày chỉ có "Dịch", hoặc chỉ có "Từ vựng" không kèm phần trăm (đó là tra từ, lưu thẻ hay thử thách ngày). Bỏ ngày chỉ mở để thử app.
3. Tự cộng những ngày bạn nhớ là đã ôn dở hoặc học bài ở Lộ trình ngữ pháp, ghi rõ là "tự nhớ".
4. Máy dùng Safari chưa cài app mà trống thì ghi "không rõ", không ghi 0.

Số của 26/11–25/12 chỉ là **mốc nền để so sánh**, không dùng để quyết định sớm. Từ 01/01, nhật ký ở DB A là số phụ để đối chiếu.

**Đừng dùng ô "Ngày học trong 30 ngày" ở `/stats`** cho tới khi xong việc 7. [Đo] Ô này chỉ đếm ngày có lưu từ mới (`getWordsPerDay`).

| Kết quả ngày 13/01 (kỳ 14/12–12/01) | Làm gì |
|---|---|
| Từ 12 ngày | Mở lại tính năng mới, bắt đầu bằng việc 3.9 (ghi âm, nghe lại), sau Next 16 |
| 4–11 ngày | Ngừng tính năng mới. Tìm lý do, rồi thử cách **khác lịch nhắc** trong 10 ngày (dưới bảng) |
| 0–3 ngày | Không viết thêm mã. Tìm lý do; quyết định 24/01: giữ app để tra và dịch khi cần, hay dừng |

**Phép thử cho nhánh 4–11 ngày, 14–23/01, không cần mã:** đặt lối tắt mở thẳng `/review` trên màn hình điện thoại, mỗi ngày chấm 5 thẻ ngay sau một việc cố định như ăn trưa. Đạt từ 4/10 ngày (cùng tỷ lệ với 12/30) thì giữ cách này; dưới mức đó thì dừng phát triển. Nếu lý do là không còn cần học, dừng luôn, khỏi thử.

Lịch nhắc `.ics` bật từ 26/12, nên ghi riêng số ngày học **14–25/12** (12 ngày chưa nhắc) và **26/12–12/01** (18 ngày có nhắc). Mốc 12 ngày là cổng đã chốt; mốc 3 ngày và 4/10 là đề xuất.

## 3. Các hướng để chọn

| Hướng | Được gì | Công (ngày) | Rủi ro | Chọn khi |
|---|---|---|---|---|
| **A. An toàn và gọn (khuyến nghị)** | Không mất dữ liệu học, không hở bảo mật, ít thứ phải bảo trì | 3,6–4,9 | Không tự làm bạn học đều hơn | **Bây giờ.** Việc 1–8 (khoảng 2,1 ngày) đáng làm dù cổng đạt hay trượt |
| B. Giúp mở app mỗi ngày | Có lời nhắc ngoài app, vào là ôn ngay | 0 để thử; 1–2 nếu làm thêm | Nhắc nhiều mà không cần học thì sẽ bị tắt | Bạn vẫn muốn học nhưng hay quên |
| C. Học sâu, nói ra được | Đánh vào điểm yếu nhất: biết từ mà không bật ra | 0,5–1 cho 3.9; thêm 4–6 cho thẻ Việt sang Anh | Không ai chịu nói to; làm xong không dùng | Đạt từ 12 ngày **và** chịu ghi âm 4/7 ngày |
| D. Mở cho người khác | Có thêm người dùng và phản hồi thật | Chưa ước; hạ tầng thu phí để sau | Tốn hạn mức AI, trách nhiệm dữ liệu, giới hạn phi thương mại của gói Vercel (theo báo cáo 14/12) | Bạn dùng đều **và** có sẵn khoảng 10 người chịu thử 4 tuần |

**Vì sao chọn A:** phần làm trước cổng nhỏ và ít phụ thuộc vào con số chưa biết. Next 16 để sau cổng, vì nếu dừng app thì phần đó uổng. Dữ liệu đang ở thế yếu: máy cũ chưa có bản sao ở DB B, bản ở DB A đang bị khoá.

**B thử được ngay, không cần viết mã:** vào Cài đặt, chọn giờ, "Tải file lịch nhắc học (.ics)", thêm vào lịch điện thoại. Banner nhắc học trong app chỉ hiện khi đã mở app, nên không kéo ai quay lại được.

**Điều có thể làm A thất bại:** việc kỹ thuật kéo dài quá ngân sách và trở thành lý do để không học. Vì vậy trước cổng tối đa 3 ngày, thiếu thời gian thì bỏ việc 9, 10; riêng Next 16 dừng ở 2 ngày, chưa xong thì hoãn và báo lại.

## 4. Danh sách việc

Nguồn: **KT** = soát kỹ thuật 25/12; **TN** = trải nghiệm 25/12; **Cũ** = việc còn lại của vòng 14/12; **Mới** = phát hiện khi viết báo cáo này.

### Làm ngay

| # | Việc | Lý do | Công | Nguồn |
|---|---|---|---|---|
| 1 | **Chủ app:** xuất file sao lưu trên từng máy **trước**, rồi mới đồng bộ. Máy đã bật: "Đồng bộ ngay". Máy đầu tiên chưa bật: "Bật đồng bộ"; các máy sau nhập **cùng mã đó**. Cất mã ở ngoài trình duyệt | Rủi ro mất dữ liệu lớn nhất; làm được trong vài phút | 0,1 | KT 2 |
| 2 | **Chủ app:** **không** đổi `DB_USERDATA` ngày 01/01; đặt trần chi tiêu ở OpenCode | Bỏ dự định ngày 21/12 là đổi tay cả hai vai về A: dữ liệu sẽ bị tách đôi. Xem ghi chú dưới bảng | 0,1 | KT 2, 7 |
| 3 | Luôn giữ bản đồng bộ của 3 **ngày** gần nhất có lưu, dù đã quá 7 ngày | Rẻ, và phòng lúc nghỉ dài rồi quay lại. B mới chỉ có bản thử nên chưa có gì bị mất | 0,25 | KT 4 |
| 4 | Next 15.5.29 lên 15.5.31, chạy lại test | Rẻ, có 5 mục mức cao. [SL] Xếp thấp hơn mức P0 của KT: app không dùng Server Action, không tự vận hành máy chủ, middleware chỉ giới hạn lượt gọi. Chưa soát từng mục | 0,25 | KT 1 |
| 5 | Bỏ nhịp đồng bộ lặp khi tab ẩn, giãn nhịp lên 15 phút. **Giữ** lần đồng bộ lúc ẩn/hiện app | B giờ giữ cả nhật ký lẫn đồng bộ; hết hạn mức là mất cả hai | 0,25 | KT 3 |
| 6 | Mỗi lúc một banner ở Hôm nay; đồng bộ hỏng quá 1 ngày thì báo ngay tại đó | Gộp hai việc vì sửa cùng chỗ. Buổi tối là lúc app nhắc học | 0,5 | TN T6, đồng bộ |
| 7 | **Làm đầu tiên.** Rời Ôn tập khi đã chấm ít nhất 1 thẻ vẫn lưu phiên; ghi phiên cho bài Lộ trình ngữ pháp; `/stats`, `/activity` và chuỗi ngày dùng chung định nghĩa "ngày học" ở mục 2 | Đây là thước đo của cổng, đang đếm thiếu và lệch nhau giữa các trang | 0,5 | Mới, review |
| 8 | Sửa tài liệu ghi sai DB (`.env.local.example`, `CLAUDE.md`, `CONTEXT.md`); thêm `noindex` | Tránh đổi nhầm DB; bớt người lạ tìm ra app. Không chặn được người gọi thẳng API, nên vẫn cần trần chi tiêu | 0,15 | KT 2, 7 |
| 9 | Gỡ Firebase | Bớt 18 KB mỗi trang và một cảnh báo critical; làm trước Next 16 để ít thứ phải nâng | 0,25–0,5 | KT 6 |
| 10 | Xoá mã chết đã chắc: `ai-prompts`, `mastery-timeline`, `/api/admin/metrics`, `/api/exam/explain`, `ts-jest` | Như trên. `exam/explain` còn ở test, `ai-usage.ts` và script đo tốc độ, phải sửa kèm. Giữ khoá dữ liệu `masteryTimeline` trong đồng bộ | 0,25 | KT 8 |
| 11 | **Sau cổng 13/01:** lên Next 16 và ESLint 9, dừng ở 2 ngày | Có hạn chót, xem dưới. Nếu dừng app thì bỏ, chỉ giữ 15.5.31 | 1–2 | KT 5 |

Tổng: khoảng **3,6–4,9 ngày**, gồm 2,6–2,9 ngày trước cổng (việc 1–10) và 1–2 ngày sau cổng (việc 11).

**DB của đồng bộ:** [Đo, phiên chính] Production có `DB_USERDATA`, không có `USERDATA_FAILOVER`, nên tự chuyển DB đang tắt. [SL, chắc] Bản thử đã ghi vào B, vậy `DB_USERDATA=b` và đồng bộ không tự quay về A ngày 01/01. Đề xuất giữ ở B.

**Hạn Next 15:** đã kiểm lại [trang hỗ trợ của Next.js](https://nextjs.org/support-policy) ngày 25/12. Hạn gốc 21/10/2026 đã được gia hạn; bản vá bảo mật cho Next 15 còn tới **31/01/2027**. Mục tiêu là xong ngày 18/01, để dư gần hai tuần. App không ngừng chạy sau hạn, chỉ không còn bản vá.

### Làm sau khi có điều kiện

| Việc | Điều kiện | Công | Nguồn |
|---|---|---|---|
| 3.9 Ghi âm, nghe lại khi ôn thẻ | Đạt cổng 13/01 | 0,5–1 | Cũ |
| Thẻ Việt sang Anh "Nói ra được" | Dùng 3.9 từ 4/7 ngày | 4–6 | Cũ |
| Nhóm nhỏ khi học: báo "Ngày mai có 1 câu", nút Huỷ cạnh nút Gieo, báo Dịch quá hạn, câu mô tả ở `/speak`, trang 404 tiếng Việt | Đạt cổng, hoặc bạn gặp phải khi dùng | 0,5 | TN, Cũ |
| Gợi ý roleplay che câu của AI | Có phiên roleplay thật | 0,25 | TN |
| Đố nhanh: câu sai có đổi lịch ôn không | Có dùng Đố nhanh. Trước mắt coi là luyện thêm | 0,1–0,5 | TN |
| Menu desktop khuất 8 mục | Bạn học trên laptop | 0,25 | TN T3, Cũ |
| Mở được thêm trang khi không có mạng | Bạn học lúc không có mạng | 0,1–0,25 | TN T1, Cũ |
| Lật thẻ mới gọi AI 2 lần | Nhật ký cho thấy có gieo từ đều | 0,5 | TN T5, Cũ |
| Tương phản, nhãn cho trình đọc màn hình | Đạt cổng; bắt buộc trước hướng D | 0,5–1 | TN T7, Cũ |
| Bắt mở khoá trước khi gọi AI | Nhật ký có lượt gọi AI lạ; bắt buộc trước hướng D | 0,5 | KT 7 |
| Tải biểu đồ khi cần; gộp `/exam/mistakes` vào `/mistakes` | Có số cho thấy các trang này được dùng | 0,75 | KT 8 |
| Kiểm đề và đáp án AI | Có người đăng ký thi. Khi đó xếp lên đầu, trên cả 3.9 | 1–2 | Cũ |
| Báo khi ghi nhật ký thất bại | Số liệu lại có khoảng trống khó hiểu | 0,25 | TN |

### Không làm

| Việc | Lý do |
|---|---|
| Đưa đồng bộ về DB A, bật `USERDATA_FAILOVER` | A dùng chung với một app khác; dữ liệu dễ bị chia đôi |
| Tailwind 4, TypeScript 7, Jest 30, openai 7 | Tốn công, người học không thấy khác |
| Xoá khoảng 21 hàm lẻ, gộp `/activity` với `/diary` | Lợi ích nhỏ, chưa soát kỹ. `/activity` đang là thước đo |
| Tài khoản, DB trả phí, thông báo đẩy, onboarding, module hay ngôn ngữ mới | Chưa có người dùng cần tới |

## 5. Kế hoạch 30 ngày (26/12–24/01)

| Ngày | Chủ app | Người làm mã |
|---|---|---|
| **26–28/12** | Việc 1. Đồng ý hoặc sửa định nghĩa "ngày học". Đếm mốc nền. Cài lịch nhắc `.ics`. Trả lời mục 6 | **Việc 7 trước**, rồi 3, 4, 5 |
| 29/12–04/01 | Việc 2. Dùng app như bình thường, không cần cố | Việc 6, 8. Từ 01/01 đọc nhật ký ở DB A |
| 05–12/01 | Dùng app; thử đồng bộ và mic trên điện thoại thật | Việc 9, 10 nếu còn trong 3 ngày |
| **13/01: chốt cổng** | Đếm kỳ 14/12–12/01, tách trước và sau 26/12, chọn dòng ở mục 2 | Không làm gì thêm trước khi có kết quả |
| 14–18/01 | Từ 4 ngày trở lên: thử bản Next 16 trên điện thoại thật rồi đồng ý phát hành | Từ 4 ngày trở lên: việc 11, dừng ở 2 ngày. 0–3 ngày: chờ 24/01 |
| 14–23/01 | Nhánh 4–11: phép thử 10 ngày. Nhánh 0–3: ghi lý do không mở app | Nhánh đạt: làm 3.9 từ 19/01. Nhánh khác: không thêm tính năng |
| **24/01: chốt hướng** | Xem ngày học 26/12–24/01, chọn A, B, C hoặc dừng | Cập nhật tiến độ |
| 25–31/01 | Nhánh đạt: dùng 3.9 đủ 7 ngày rồi mới xét thẻ Việt sang Anh | Dự phòng cho Next 16, **hạn cuối 31/01** |

## 6. Câu hỏi cho chủ app

1. App này chủ yếu để **học tiếng Anh**, hay để **tập làm sản phẩm**? Nếu là vế sau, cổng "ngày học" không phải thước đo đúng và cần đặt lại.
2. Bốn ngày qua bạn có mở app không? Nếu không thì vì sao: quên, bận, dùng công cụ khác, hay chưa cần? Người dùng thứ hai (nếu có) thì sao?
3. Có ai đăng ký thi TOEIC hay IELTS không, ngày nào?
4. Bạn học trên máy nào (iPhone, Android, laptop), ở đâu, và có chịu nói to không?

## Chưa kiểm được

- Số ngày học thật; nhật ký trước 21/12; giá trị `DB_USERDATA` mới chỉ suy ra, chưa đọc trực tiếp.
- Mic, điện thoại thật, iOS; nâng thử Next 16. Công 1–2 ngày cho Next 16 là phần chưa chắc nhất.
- Từng mục bảo mật của 15.5.31 có chạm tới app hay không.

## Bàn giao

- **Đã làm:** chốt hướng, gộp việc, kế hoạch 30 ngày trong file này. Không sửa mã, không ghi DB, không commit.
- **Chủ app:** việc 1, 2, định nghĩa "ngày học", đếm `/activity`, trả lời mục 6. Đồng ý trước khi xoá bản đồng bộ thử 25/12 ở DB B. Repo đang công khai: quyết định phần nào được đưa lên trước khi commit.
- **strategy-quality-manager:** kiểm lại bản sửa này. **strategy-progress-controller:** đưa mục 5 vào `tien-do.md`, thêm dòng T6 vào `docs/review/tien-do.md`.
- **it-fe:** việc 7, 6, 9, 10. **it-be:** việc 3, 4, 5, 8, 11; đọc nhật ký DB A từ 01/01 (chỉ đọc). **it-qa:** chạy e2e và PWA sau việc 11.
- **it-devops:** gỡ biến thừa trên Vercel (danh sách ở KT mục 3); tách app khác khỏi DB A; xoá bản đồng bộ thử sau khi chủ app đồng ý. Không gấp, nằm ngoài tổng công.
