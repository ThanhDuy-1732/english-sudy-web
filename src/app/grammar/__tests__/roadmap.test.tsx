import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import GrammarQuizPage from "../quiz/page";
import RoadmapLessonPage from "../roadmap/[lesson]/page";
import GrammarRoadmapPage from "../roadmap/page";
import { getSessions } from "@/lib/sessions";
import { awardStars, getLessonTheory, getStars, ROADMAP, saveLessonTheory } from "@/lib/grammar-roadmap";

jest.mock("next/link", () => ({ __esModule: true, default: ({ children, href, className }: { children: React.ReactNode; href: string; className?: string }) => <a href={href} className={className}>{children}</a> }));
const lesson = ROADMAP[0];
jest.mock("next/navigation", () => ({ useParams: () => ({ lesson: "a1-to-be-subject-pronouns" }) }));

const RULE = { id: "be", name: "Am, is, are", formula: "I am / you are / he is", explanation: "Use be for states.", examples: ["I am a student."] };
const original = global.fetch;
beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});
afterEach(() => { global.fetch = original; });

test("roadmap lists the level's lessons with stars and points at the next lesson", async () => {
  awardStars(lesson.id, 2);
  render(<GrammarRoadmapPage />);
  // Lesson 2 is both the "Học tiếp" card and a row of the list.
  expect(await screen.findAllByText(ROADMAP[1].title)).toHaveLength(2);
  expect(screen.getByText(/Học tiếp · A1/).closest("a")).toHaveAttribute("href", `/grammar/roadmap/${ROADMAP[1].id}`);
  expect(screen.getByLabelText("2 trên 3 sao")).toHaveTextContent("★★☆");
  expect(screen.getByRole("link", { name: /Làm bài vượt cấp A1/ })).toHaveAttribute("href", "/grammar/quiz?level=A1");
  fireEvent.click(screen.getByRole("radio", { name: "B1" }));
  expect(screen.getByText(/B1 · Trung cấp/)).toBeInTheDocument();
});

test("a lesson writes its theory once with AI and keeps it", async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ id: "x", rules: [RULE] }) });
  const view = render(<RoadmapLessonPage />);
  expect(await screen.findByText("Am, is, are")).toBeInTheDocument();
  expect(JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body).request).toContain("CEFR A1");
  expect(getLessonTheory(lesson.id)?.rules).toEqual([RULE]);
  view.unmount();

  render(<RoadmapLessonPage />);
  expect(await screen.findByText("Am, is, are")).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("link", { name: /Khó/ })).toHaveAttribute("href", `/grammar/quiz?lesson=${lesson.id}&d=3`);
});

test("a failed theory request shows a retry", async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: false, json: async () => ({}) });
  render(<RoadmapLessonPage />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Không tạo được lý thuyết");
});

test("a lesson quiz passed at 80% earns its stars; fill questions take typed answers", async () => {
  saveLessonTheory({ id: lesson.id, name: lesson.title, rules: [RULE] });
  window.history.replaceState(null, "", `/grammar/quiz?lesson=${lesson.id}&d=2`);
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ type: "fill", question: "She ___ here.", answer: "is" }) });
  render(<GrammarQuizPage />);

  for (let i = 0; i < 10; i++) {
    const input = await screen.findByLabelText("Câu trả lời");
    fireEvent.change(input, { target: { value: i < 8 ? " IS " : "are" } });
    fireEvent.click(screen.getByRole("button", { name: "Kiểm tra" }));
    fireEvent.click(screen.getByRole("button", { name: i === 9 ? "Xem kết quả" : "Tiếp theo" }));
  }
  expect(await screen.findByRole("status")).toHaveTextContent("Qua mức Vừa");
  expect(getStars()[lesson.id]).toBe(2);
  const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
  expect(body).toMatchObject({ topic: lesson.title, subRule: "Am, is, are", level: "A1", difficulty: "medium" });
});

test("a failed level test does not mark the level", async () => {
  window.history.replaceState(null, "", "/grammar/quiz?level=A1");
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ type: "mcq", question: "Pick", options: ["a", "b"], answer: "a" }) });
  render(<GrammarQuizPage />);
  for (let i = 0; i < 15; i++) {
    await waitFor(() => expect(screen.getByRole("button", { name: "b" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "b" }));
    fireEvent.click(screen.getByRole("button", { name: i === 14 ? "Xem kết quả" : "Tiếp theo" }));
  }
  expect(await screen.findByRole("status")).toHaveTextContent("Chưa vượt bậc A1");
  expect(localStorage.getItem("grammarRoadmap")).toBeNull();
});

test("reading a lesson for a minute is recorded; a glance is not", () => {
  jest.useFakeTimers();
  try {
    saveLessonTheory({ id: lesson.id, name: lesson.title, rules: [RULE] });
    const glance = render(<RoadmapLessonPage />);
    act(() => { jest.advanceTimersByTime(20_000); });
    glance.unmount();
    expect(getSessions()).toEqual([]);

    const { unmount } = render(<RoadmapLessonPage />);
    act(() => { jest.advanceTimersByTime(61_000); });
    unmount();
    expect(getSessions()).toHaveLength(1);
    expect(getSessions()[0]).toMatchObject({ type: "grammar", metadata: { lessonId: lesson.id }, finishedAt: expect.any(String) });
  } finally {
    jest.useRealTimers();
  }
});
