import { AI_USE_LABEL, summarizeAiUse } from "../ai-usage";

test("random words keep the generated words", () => {
  expect(summarizeAiUse("/api/generate-words", { topic: "Random", level: "B1" }, "/", [{ word: "harvest" }, { word: "borrow" }]))
    .toEqual({ name: "words-random", input: "B1", output: "harvest, borrow" });
  expect(summarizeAiUse("/api/generate-words", { topic: "Food" }, "/", { concepts: [{ words: { en: { word: "rice" }, ja: { word: "米" } } }] }))
    .toEqual({ name: "words", input: "Food", output: "rice, 米" });
});

test("short translations are kept, long ones only as a length", () => {
  expect(summarizeAiUse("/api/translate", { text: "xin chào", from: "vi", to: "en" }, "/translate")).toEqual({ name: "translate", input: "xin chào", output: "vi → en" });
  expect(summarizeAiUse("/api/translate", { text: "a".repeat(201), from: "en", to: "vi" }, "/translate")!.input).toBe("(đoạn dài 201 ký tự)");
});

test.each([
  ["/api/translate", { text: "SECRET", from: "vi", to: "en" }, "/translate/conversation"],
  ["/api/write/grade", { kind: "ielts_task2", prompt: "SECRET", content: "SECRET text", chartData: "SECRET" }, "/write/custom"],
  ["/api/write/model-answer", { kind: "ielts_task2", prompt: "SECRET" }, "/write/result/1"],
  ["/api/write/chart", { image: "SECRET" }, "/write/custom"],
  ["/api/speech/grade", { task: { prompt: "SECRET" }, transcript: "SECRET", durationSec: 45.2 }, "/speak/ielts/part1"],
  ["/api/speak/roleplay", { scenario: "SECRET", history: ["SECRET"], userText: "SECRET" }, "/speak/roleplay/cafe"],
  ["/api/exam/grade-open", { question: "SECRET", userAnswer: "SECRET" }, "/write/rewrite/1"],
  ["/api/grade-sentence", { word: "run", sentence: "SECRET" }, "/vocab"],
  ["/api/translate/image", { image: "SECRET", to: "vi" }, "/translate"],
])("%s never stores private text", (url, body, path) => {
  const use = summarizeAiUse(url, body, path)!;
  expect(AI_USE_LABEL[use.name]).toBeTruthy();
  expect(JSON.stringify(use)).not.toContain("SECRET");
});

test("essays and speech keep the task and the size", () => {
  expect(summarizeAiUse("/api/write/grade", { kind: "ielts_task2", content: "one two three" }, "/write/task/t2-01")).toEqual({ name: "write-grade", input: "ielts_task2 · t2-01", output: "3 từ" });
});

test("unlisted routes are not logged", () => {
  expect(summarizeAiUse("/api/providers/test", {}, "/settings")).toBeNull();
});
