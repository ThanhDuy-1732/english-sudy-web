import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import StatsPage from "../page";

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("learnedWords", JSON.stringify([{ word: "negotiate", meaning: "đàm phán", topic: "TOEIC", example: "We negotiate.", learnedAt: "2026-07-16T00:00:00.000Z", mastery: 3 }]));
});

test("renders analytics page and populated summary", async () => {
  render(<StatsPage />);
  expect(screen.getByRole("heading", { name: "Thống kê học tập" })).toBeInTheDocument();
  await waitFor(() => expect(screen.getByText("TOEIC")).toBeInTheDocument());
  expect(screen.getByText("Mastery trung bình")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Lịch học tập" })).toBeInTheDocument();
});

test("average mastery follows the language filter", async () => {
  localStorage.setItem(
    "learnedWords",
    JSON.stringify([
      { word: "negotiate", meaning: "đàm phán", topic: "TOEIC", example: "", learnedAt: "2026-07-16T00:00:00.000Z", mastery: 4 },
      { word: "学生", meaning: "học sinh", topic: "TOEIC", example: "", learnedAt: "2026-07-16T00:00:00.000Z", mastery: 1, lang: "zh" },
    ])
  );
  render(<StatsPage />);
  expect(await screen.findByText("2.5/5")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: "中文" }));
  expect(screen.getByText("1/5")).toBeInTheDocument();
});

test("study days come from study sessions, not from days with saved words", async () => {
  const at = (ago: number) => new Date(Date.now() - ago * 86_400_000).toISOString();
  const session = (ago: number, type: string) => ({ id: `${type}${ago}`, type, startedAt: at(ago), finishedAt: at(ago), durationSeconds: 60 });
  localStorage.setItem("learnedWords", JSON.stringify([{ word: "a", meaning: "", topic: "", example: "", learnedAt: at(3) }]));
  localStorage.setItem("learningSessions", JSON.stringify([session(0, "review"), session(1, "grammar"), session(2, "translation")]));
  render(<StatsPage />);
  const label = await screen.findByText("Ngày học trong 30 ngày");
  expect(label.nextElementSibling).toHaveTextContent(/^2$/);
});
