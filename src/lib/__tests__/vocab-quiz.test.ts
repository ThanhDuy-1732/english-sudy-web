import { buildMCQ, buildRound, isCorrect, pickWords, quizLanguages, quizWords } from "../vocab-quiz";

const w = (word: string, meaning: string, lang?: "en" | "zh") => ({ word, meaning, example: "", topic: "TOEIC", learnedAt: "2026-11-01T00:00:00.000Z", ...(lang ? { lang } : {}) });

test("quizWords filters by language (English by default)", () => {
  const all = [w("student", "học sinh"), w("学生", "học sinh", "zh"), w("apple", "táo", "en")];
  expect(quizWords(all).map((x) => x.word)).toEqual(["student", "apple"]);
  expect(quizWords(all, "zh").map((x) => x.word)).toEqual(["学生"]);
});

test("quizLanguages needs 4 words in a learning language (languages without saved words are not offered)", () => {
  const zh = ["一", "二", "三", "四"].map((x) => w(x, x, "zh"));
  const en = ["a", "b", "c"].map((x) => w(x, x));
  expect(quizLanguages([...zh, ...en], ["en", "zh", "ja"])).toEqual(["zh"]);
  expect(quizLanguages([...zh, ...en, w("d", "d")], ["en", "zh"])).toEqual(["en", "zh"]);
});

test("buildMCQ never offers the answer's meaning twice", () => {
  const all = [w("student", "học sinh"), w("pupil", "học sinh"), w("apple", "táo"), w("pear", "lê"), w("plum", "mận")];
  for (let i = 0; i < 20; i++) {
    const q = buildMCQ(all[0], all);
    expect(q.options.filter((o) => o === "học sinh")).toHaveLength(1);
    expect(new Set(q.options).size).toBe(q.options.length);
  }
});

const NOW = new Date("2026-12-18T00:00:00.000Z");
const due = "2026-12-01T00:00:00.000Z";
const later = "2027-01-01T00:00:00.000Z";

test("pickWords: due words first, then hard ones, capped, skipping words without a meaning", () => {
  const all = [
    { ...w("easy", "dễ"), nextReviewAt: later, difficulty: 2 },
    { ...w("hard", "khó"), nextReviewAt: later, difficulty: 9 },
    { ...w("due", "đến hạn"), nextReviewAt: due, difficulty: 1 },
    { ...w("blank", ""), nextReviewAt: due },
  ];
  expect(pickWords(all, NOW).map((x) => x.word)).toEqual(["due", "hard", "easy"]);
  expect(pickWords(all, NOW, 2).map((x) => x.word)).toEqual(["due", "hard"]);
});

test("buildRound rotates the three kinds; without speech, listening becomes recall", () => {
  const all = ["a", "b", "c", "d"].map((x) => w(x, "nghĩa " + x));
  expect(buildRound(all, all, true).map((q) => q.kind)).toEqual(["meaning", "listen", "recall", "meaning"]);
  expect(buildRound(all, all, false).map((q) => q.kind)).toEqual(["meaning", "recall", "recall", "meaning"]);
});

test("isCorrect: recall accepts another saved word with the same meaning, listening does not", () => {
  const all = [w("student", "học sinh"), w("pupil", "học sinh"), w("apple", "táo"), w("pear", "lê")];
  const [, listen, recall] = buildRound([all[2], all[0], all[0]], all, true);
  expect(isCorrect(recall, " Pupil ", all, "en")).toBe(true);
  expect(isCorrect(listen, "pupil", all, "en")).toBe(false);
  expect(isCorrect(listen, "Student.", all, "en")).toBe(true);
});
