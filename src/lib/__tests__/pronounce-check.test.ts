import { checkPronunciation } from "../pronounce-check";

test("bỏ qua hoa/thường và dấu câu của Whisper", () => {
  expect(checkPronunciation("tomato", " Tomato. ", "en")).toEqual({ parts: [{ text: "tomato", ok: true }], allOk: true });
});

test("đánh dấu từ sai trong cụm từ", () => {
  const result = checkPronunciation("I think so", "I sink so.", "en");
  expect(result.parts).toEqual([
    { text: "i", ok: true },
    { text: "think", ok: false },
    { text: "so", ok: true },
  ]);
  expect(result.allOk).toBe(false);
});

test("từ lặp chỉ đúng bằng số lần nghe được", () => {
  expect(checkPronunciation("very very good", "very good", "en").parts.map((part) => part.ok)).toEqual([true, false, true]);
});

test("tiếng Trung/Nhật so từng chữ, tiếng Hàn so từng từ", () => {
  expect(checkPronunciation("谢谢", "谢谢。", "zh").allOk).toBe(true);
  expect(checkPronunciation("学习", "学校", "zh").parts).toEqual([
    { text: "学", ok: true },
    { text: "习", ok: false },
  ]);
  expect(checkPronunciation("ありがとう", "ありがとう！", "ja").allOk).toBe(true);
  expect(checkPronunciation("감사합니다", "감사합니다.", "ko").allOk).toBe(true);
});

test("không có chữ nào thì không tính là đúng", () => {
  expect(checkPronunciation("...", "...", "en").allOk).toBe(false);
});
