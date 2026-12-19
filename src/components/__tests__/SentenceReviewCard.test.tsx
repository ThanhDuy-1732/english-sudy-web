import { fireEvent, render, screen } from "@testing-library/react";
import SentenceReviewCard from "../SentenceReviewCard";
import { addSentenceCard, correctionSource } from "@/lib/sentence-cards";

test("a saved correction asks for the fix and reveals it", () => {
  localStorage.clear();
  const card = addSentenceCard(correctionSource("roleplay", "Khám bệnh", { original: "我是去", fixed: "我去", note: "Bỏ 是" }, "zh"));
  render(<SentenceReviewCard card={card} onReviewed={() => {}} />);
  expect(screen.getByText("我是去")).toHaveAttribute("lang", "zh-CN");
  expect(screen.queryByText("我去")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Câu này sửa thế nào?" }));
  expect(screen.getByText("我去")).toHaveAttribute("lang", "zh-CN");
  expect(screen.getByText("Bỏ 是")).toBeInTheDocument();
});
