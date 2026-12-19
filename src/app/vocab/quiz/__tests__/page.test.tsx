import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import VocabQuizPage from "../page";
import { cancelSession, finishSession } from "@/lib/sessions";

jest.mock("@/lib/sessions", () => ({ startSession: jest.fn(() => "s1"), finishSession: jest.fn(), cancelSession: jest.fn() }));

const w = (word: string, meaning: string, lang?: string) => ({ word, meaning, example: "", topic: "TOEIC", learnedAt: "2026-11-01T00:00:00.000Z", ...(lang ? { lang } : {}) });
const en = [w("apple", "táo"), w("pear", "lê"), w("plum", "mận"), w("grape", "nho")];
const zh = [w("苹果", "quả táo", "zh"), w("梨", "quả lê", "zh"), w("李子", "quả mận", "zh"), w("葡萄", "quả nho", "zh")];

beforeEach(() => { localStorage.clear(); jest.clearAllMocks(); });

const seed = (words: unknown[], langs?: string[]) => {
  localStorage.setItem("learnedWords", JSON.stringify(words));
  if (langs) localStorage.setItem("learningLanguages", JSON.stringify(langs));
};
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const type = (value: string) => {
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value } });
  fireEvent.keyDown(input, { key: "Enter" });
};
/** Answers whatever question is on screen; returns the word asked. */
function answer(words: ReturnType<typeof w>[], right: boolean): string {
  const prompt = screen.getByTestId("prompt").textContent!;
  const target = words.find((x) => x.word === prompt || x.meaning === prompt)!;
  if (screen.queryByRole("textbox")) type(right ? target.word : "sai");
  else click(screen.getAllByRole("button").map((b) => b.textContent!).find((t) => words.some((x) => x.meaning === t) && (t === target.meaning) === right)!);
  return target.word;
}

test("english only: no language selector", async () => {
  seed(en);
  render(<VocabQuizPage />);
  await waitFor(() => expect(screen.getByRole("button", { name: "Bắt đầu" })).toBeEnabled());
  expect(screen.queryByRole("radiogroup", { name: "Ngôn ngữ" })).toBeNull();
});

test("choosing 中文 quizzes Chinese words", async () => {
  seed([...en, ...zh], ["en", "zh"]);
  render(<VocabQuizPage />);
  fireEvent.click(await screen.findByRole("radio", { name: "中文" }));
  click("Bắt đầu");
  expect(screen.getByTestId("prompt")).toHaveAttribute("lang", "zh-CN");
  const options = screen.getAllByRole("button").map((b) => b.textContent).filter((t) => t?.startsWith("quả "));
  expect(options).toHaveLength(4);
});

test("a full round shows the score and missed words, records the session, and retries only the misses", async () => {
  seed(en);
  render(<VocabQuizPage />);
  await screen.findByRole("button", { name: "Bắt đầu" });
  click("Bắt đầu");
  let missed = "";
  for (let i = 0; i < 4; i++) {
    const word = answer(en, i !== 0);
    if (i === 0) missed = word;
    click(i === 3 ? "Xem kết quả" : "Tiếp theo");
  }
  expect(screen.getByText("3/4")).toBeInTheDocument();
  expect(screen.getByRole("listitem")).toHaveTextContent(missed);
  expect(finishSession).toHaveBeenCalledWith("s1", { totalItems: 4, correctItems: 3 });
  click("Làm lại 1 từ sai");
  expect(screen.getByText("1/1")).toBeInTheDocument();
});

test("Japanese typed answers accept the kana reading", async () => {
  const ja = [["学生", "がくせい"], ["先生", "せんせい"], ["学校", "がっこう"], ["友達", "ともだち"]].map(([word, reading]) => ({ ...w(word, "nghĩa " + word, "ja"), reading }));
  seed(ja, ["ja"]);
  render(<VocabQuizPage />);
  await screen.findByRole("button", { name: "Bắt đầu" });
  click("Bắt đầu");
  answer(ja, true);
  click("Tiếp theo");
  // jsdom has no speech synthesis, so question 2 asks for the word from its meaning.
  const target = ja.find((x) => x.meaning === screen.getByTestId("prompt").textContent)!;
  type(target.reading);
  expect(screen.getByRole("status")).toHaveTextContent("Đúng!");
});

test("leaving mid-round drops the session", async () => {
  seed(en);
  const { unmount } = render(<VocabQuizPage />);
  await screen.findByRole("button", { name: "Bắt đầu" });
  click("Bắt đầu");
  unmount();
  expect(cancelSession).toHaveBeenCalledWith("s1");
});

test("a Chinese-only learner with too few Chinese words is not quizzed in English", async () => {
  seed([...en, zh[0], zh[1]], ["zh"]);
  render(<VocabQuizPage />);
  expect(await screen.findByRole("button", { name: "Cần ít nhất 4 từ" })).toBeDisabled();
});
