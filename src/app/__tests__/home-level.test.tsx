import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HomePage from "../page";
import { getBank } from "@/lib/word-bank";
import { markLevelPassed } from "@/lib/grammar-roadmap";

const fetchWithProvider = jest.fn();
jest.mock("@/lib/useApiFetch", () => ({ useApiFetch: () => ({ fetchWithProvider }) }));
jest.mock("@/components/WordBankPanel", () => ({ WordBankPanel: ({ level }: { level?: string }) => <p>bulk panel {level ?? "any"}</p> }));
jest.mock("@/components/FlashcardGrid", () => ({ __esModule: true, default: ({ words }: { words: { word: string; level?: string }[] }) => <ul>{words.map((w) => <li key={w.word} data-level={w.level}>{w.word}</li>)}</ul> }));

const WORDS = ["abundant", "benevolent", "candid", "diligent", "eloquent"].map((word) => ({ word, meaning: word }));

beforeEach(() => {
  localStorage.clear();
  fetchWithProvider.mockReset().mockResolvedValue({ ok: true, json: async () => WORDS });
});

test("a chosen level is sent to the AI, tagged on bank words, remembered, and passed to bulk pre-generation", async () => {
  render(<HomePage />);
  expect(screen.getByText("bulk panel any")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: "C1" }));
  expect(screen.getByText("bulk panel C1")).toBeInTheDocument();
  expect(localStorage.getItem("wordLevel")).toBe("C1");

  fireEvent.click(screen.getByRole("button", { name: "Gieo 5 từ mới" }));
  expect(await screen.findByText("eloquent")).toBeInTheDocument();
  expect(fetchWithProvider.mock.calls[0][1]).toMatchObject({ topic: "Daily Communication", level: "C1" });
  expect(getBank().every((w) => w.level === "C1")).toBe(true);
  // The cards carry the level on to "Gieo vào vườn".
  expect(screen.getByText("eloquent")).toHaveAttribute("data-level", "C1");
  expect(screen.getByText(/Bậc C1/)).toBeInTheDocument();
});

test("Mọi bậc sends no level", async () => {
  localStorage.setItem("wordLevel", "A2");
  render(<HomePage />);
  await waitFor(() => expect(screen.getByRole("radio", { name: "A2" })).toHaveAttribute("aria-checked", "true"));
  fireEvent.click(screen.getByRole("radio", { name: "Mọi bậc" }));
  fireEvent.click(screen.getByRole("button", { name: "Gieo 5 từ mới" }));
  await screen.findByText("eloquent");
  expect(fetchWithProvider.mock.calls[0][1]).not.toHaveProperty("level");
  expect(localStorage.getItem("wordLevel")).toBeNull();
});

test("offers the grammar roadmap level while new words are of any level", async () => {
  markLevelPassed("A1");
  markLevelPassed("A2");
  render(<HomePage />);
  fireEvent.click(await screen.findByRole("button", { name: "Học từ bậc B1" }));
  expect(screen.getByRole("radio", { name: "B1" })).toHaveAttribute("aria-checked", "true");
  expect(localStorage.getItem("wordLevel")).toBe("B1");
  // Once a level is chosen the offer goes away.
  expect(screen.queryByRole("button", { name: /Học từ bậc/ })).not.toBeInTheDocument();
});

test("no offer without grammar progress", () => {
  render(<HomePage />);
  expect(screen.queryByRole("button", { name: /Học từ bậc/ })).not.toBeInTheDocument();
});
