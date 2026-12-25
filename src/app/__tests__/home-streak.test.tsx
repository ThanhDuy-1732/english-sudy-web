import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import HomePage from "../page";

const fetchWithProvider = jest.fn();
jest.mock("@/lib/useApiFetch", () => ({ useApiFetch: () => ({ fetchWithProvider }) }));
jest.mock("@/components/WordBankPanel", () => ({ WordBankPanel: () => null }));

beforeEach(() => localStorage.clear());

test("the streak is the same one /today shows: days with a study session", async () => {
  const day = (ago: number) => {
    const at = new Date(Date.now() - ago * 86_400_000).toISOString();
    return { id: String(ago), type: "review", startedAt: at, finishedAt: at };
  };
  localStorage.setItem("learningSessions", JSON.stringify([day(1), day(2), day(3)]));
  render(<HomePage />);
  await waitFor(() => expect(screen.getByText("Chuỗi ngày tưới vườn", { exact: false })).toHaveTextContent("3"));
});

test("a slow word request can be cancelled, without an error", async () => {
  fetchWithProvider.mockImplementation((_url, _body, init: RequestInit) => new Promise((_, reject) => init.signal!.addEventListener("abort", () => reject(new Error("aborted")))));
  render(<HomePage />);
  fireEvent.click(screen.getByRole("button", { name: "Gieo 5 từ mới" }));
  fireEvent.click(await screen.findByRole("button", { name: "Huỷ" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Gieo 5 từ mới" })).toBeEnabled());
  expect(screen.queryByRole("alert")).toBeNull();
});
