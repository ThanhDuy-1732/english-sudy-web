import { fireEvent, render, screen } from "@testing-library/react";
import GrammarContent from "../GrammarContent";
import { getSentenceCards } from "@/lib/sentence-cards";

jest.mock("next/link", () => ({ __esModule: true, default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));

const TOPIC = {
  id: "tenses", name: "Tenses",
  rules: [{ id: "be", name: "To be", formula: "S + am/is/are", explanation: "States.", examples: ["I am a student.", "She is here."] }],
};

beforeEach(() => localStorage.clear());

test("+ Ôn tập adds the example with its rule, and a second tap takes it out", () => {
  render(<GrammarContent topic={TOPIC} />);
  const add = screen.getByRole("button", { name: "Thêm vào ôn tập: I am a student." });
  fireEvent.click(add);
  expect(getSentenceCards()).toMatchObject([{ sentence: "I am a student.", ruleName: "To be", formula: "S + am/is/are", topicName: "Tenses" }]);
  const remove = screen.getByRole("button", { name: "Bỏ khỏi ôn tập: I am a student." });
  expect(remove).toHaveAttribute("aria-pressed", "true");
  expect(remove).toHaveTextContent("✓ Ôn tập");
  fireEvent.click(remove);
  expect(getSentenceCards()).toEqual([]);
});

test("shows examples already in the deck as added", () => {
  render(<GrammarContent topic={TOPIC} />);
  fireEvent.click(screen.getByRole("button", { name: "Thêm vào ôn tập: She is here." }));
  const { unmount } = render(<GrammarContent topic={TOPIC} />);
  expect(screen.getAllByRole("button", { name: "Bỏ khỏi ôn tập: She is here." })).toHaveLength(2);
  unmount();
});
