import { fireEvent, render, screen } from "@testing-library/react";
import LookupPage from "../page";
import { getLearnedWords } from "@/lib/storage";

const REPLY = {
  word: "deadline", partOfSpeech: "noun", ipa: { uk: "/ˈdedlaɪn/", us: "/ˈdedˌlaɪn/" }, meaning: "hạn chót", level: "B1",
  usages: [{ context: "Email & thư công việc", note: "Hay gặp", example: "The deadline is Friday.", translation: "Hạn chót là thứ Sáu." }],
  collocations: ["meet a deadline"], wordFamily: [], mistakes: [{ wrong: "reach the deadline", right: "meet the deadline", note: "Collocation" }], synonyms: ["due date"],
};

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => REPLY });
});

test("looks a word up in the chosen mode, shows IPA and examples, saves it, and reuses the cached answer", async () => {
  render(<LookupPage />);
  fireEvent.click(screen.getByRole("radio", { name: "TOEIC" }));
  fireEvent.change(screen.getByLabelText("Từ cần tra"), { target: { value: "deadline" } });
  fireEvent.click(screen.getByRole("button", { name: "Tra" }));

  expect(await screen.findByText("The deadline is Friday.")).toBeInTheDocument();
  expect(screen.getByText("/ˈdedlaɪn/")).toBeInTheDocument();
  expect(screen.getByText("/ˈdedˌlaɪn/")).toBeInTheDocument();
  expect(screen.getByText("meet the deadline")).toBeInTheDocument();
  expect(JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body)).toEqual({ word: "deadline", mode: "toeic" });

  fireEvent.click(screen.getByRole("button", { name: "Gieo vào vườn" }));
  expect(getLearnedWords()).toMatchObject([{ word: "deadline", meaning: "hạn chót", topic: "TOEIC", example: "The deadline is Friday.", level: "B1" }]);

  fireEvent.click(screen.getByRole("button", { name: /deadline\s*TOEIC/ }));
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

test("shows the server's error", async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "Không tra được lúc này. Vui lòng thử lại." }) });
  render(<LookupPage />);
  fireEvent.change(screen.getByLabelText("Từ cần tra"), { target: { value: "x" } });
  fireEvent.click(screen.getByRole("button", { name: "Tra" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Không tra được");
});

test("a slow lookup can be cancelled, without an error", async () => {
  global.fetch = jest.fn((_url, init: RequestInit) => new Promise((_, reject) => init.signal!.addEventListener("abort", () => reject(new Error("aborted"))))) as unknown as typeof fetch;
  render(<LookupPage />);
  fireEvent.change(screen.getByLabelText("Từ cần tra"), { target: { value: "deadline" } });
  fireEvent.click(screen.getByRole("button", { name: "Tra" }));
  fireEvent.click(await screen.findByRole("button", { name: "Huỷ" }));
  expect(await screen.findByRole("button", { name: "Tra" })).toBeEnabled();
  expect(screen.queryByRole("alert")).toBeNull();
});
