import { render, screen } from "@testing-library/react";
import StudyReminder from "../StudyReminder";
import { studyNudge } from "@/lib/reminders";

jest.mock("@/lib/reminders", () => ({ studyNudge: jest.fn(), snoozeStudyNudge: jest.fn() }));
jest.mock("@/lib/profile", () => ({ getProfile: () => ({ reminderTime: "20:00" }) }));
const mockNudge = studyNudge as jest.MockedFunction<typeof studyNudge>;

test("names due words and due grammar sentences and links to review", async () => {
  mockNudge.mockReturnValue({ dueWords: 3, dueSentences: 2, streak: 0 });
  render(<StudyReminder />);
  expect(await screen.findByText("3 từ và 2 câu ngữ pháp")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Ôn tập ngay" })).toHaveAttribute("href", "/review");
});

test("sentences alone still send the learner to review", async () => {
  mockNudge.mockReturnValue({ dueWords: 0, dueSentences: 1, streak: 0 });
  render(<StudyReminder />);
  expect(await screen.findByText("1 câu ngữ pháp")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Ôn tập ngay" })).toBeInTheDocument();
});
