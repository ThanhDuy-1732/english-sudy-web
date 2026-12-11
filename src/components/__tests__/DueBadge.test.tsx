import { render, screen } from "@testing-library/react";
import { DueBadge } from "../DueBadge";

beforeEach(() => localStorage.clear());

test("counts due words and due grammar sentences together", () => {
  localStorage.setItem("learnedWords", JSON.stringify([
    { word: "one", meaning: "một", example: "", topic: "TOEIC", learnedAt: "2026-07-01T00:00:00.000Z", nextReviewAt: "2026-07-02T00:00:00.000Z" },
  ]));
  localStorage.setItem("sentenceCards", JSON.stringify([
    { id: "a", sentence: "I am here.", nextReviewAt: "2026-07-02T00:00:00.000Z", updatedAt: "2026-07-01T00:00:00.000Z" },
    { id: "b", sentence: "Later.", nextReviewAt: "2999-01-01T00:00:00.000Z", updatedAt: "2026-07-01T00:00:00.000Z" },
  ]));
  render(<DueBadge />);
  expect(screen.getByTitle("2 thẻ đến hạn")).toHaveTextContent("2");
});
