import { act, fireEvent, render, screen } from "@testing-library/react";
import RoleplayPage from "../page";
import { saveSpeaking } from "@/lib/speech/speaking-storage";
import { speakText } from "@/lib/speech-voice";
import { getSentenceCards } from "@/lib/sentence-cards";
import { getSessions } from "@/lib/sessions";

jest.mock("next/navigation", () => ({ useParams: () => ({ id: "hotel" }), useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@/lib/speech/speaking-storage", () => ({ saveSpeaking: jest.fn() }));
jest.mock("@/lib/speech-voice", () => ({ ...jest.requireActual("@/lib/speech-voice"), speakText: jest.fn() }));
jest.mock("@/components/MicButton", () => ({
  MicButton: ({ onText }: { onText: (t: string, l: null) => void }) => <button onClick={() => onText("I has a booking", null)}>mic</button>,
}));

const REPLY = {
  reply: "Welcome!", goalAchieved: false, suggestedReplies: ["Is it possible to check in early?"],
  correction: { original: "I has a booking", fixed: "I have a booking", note: "Dùng have với I" },
};
const ok = (data: unknown) => ({ ok: true, json: async () => data });
const click = (name: string) => act(async () => { fireEvent.click(screen.getByRole("button", { name })); });
const type = (value: string) => fireEvent.change(screen.getByRole("textbox"), { target: { value } });
const bodyOf = (call: number) => JSON.parse((global.fetch as jest.Mock).mock.calls[call][1].body);

beforeEach(() => {
  Element.prototype.scrollIntoView = jest.fn(); // not in jsdom
  localStorage.clear();
  jest.clearAllMocks();
  global.fetch = jest.fn().mockResolvedValue(ok(REPLY));
});

test("the mic fills the box without sending; a spoken turn has its reply read aloud, a typed one does not", async () => {
  render(<RoleplayPage />);
  await click("mic");
  expect(screen.getByRole("textbox")).toHaveValue("I has a booking");
  expect(global.fetch).not.toHaveBeenCalled();
  await click("Gửi");
  expect(speakText).toHaveBeenCalledWith("Welcome!", "en", expect.anything());
  type("Thanks");
  await click("Gửi");
  expect(speakText).toHaveBeenCalledTimes(1);
});

test("suggestions: target phrases first, then the AI's; choosing one fills the box", async () => {
  render(<RoleplayPage />);
  await click("Gợi ý");
  await click("I was wondering if");
  expect(screen.getByRole("textbox")).toHaveValue("I was wondering if");
  await click("Gửi");
  await click("Gợi ý");
  await click("Is it possible to check in early?");
  expect(screen.getByRole("textbox")).toHaveValue("Is it possible to check in early?");
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

test("a correction can be saved for review", async () => {
  render(<RoleplayPage />);
  type("I has a booking");
  await click("Gửi");
  fireEvent.click(screen.getByText("Lưu để ôn"));
  expect(getSentenceCards()).toEqual([expect.objectContaining({ sentence: "I has a booking", ruleName: "I have a booking", explanation: "Dùng have với I" })]);
  await click("Kết thúc");
  expect(screen.getByRole("button", { name: "✓ Đã lưu để ôn" })).toBeDisabled();
});

test("a failed call returns the message to the box and leaves no fake turn in the history", async () => {
  (global.fetch as jest.Mock).mockRejectedValueOnce(new Error("offline"));
  render(<RoleplayPage />);
  type("Hello");
  await click("Gửi");
  expect(screen.getByRole("alert")).toHaveTextContent("Lỗi kết nối");
  expect(screen.getByRole("textbox")).toHaveValue("Hello");
  await click("Gửi");
  expect(bodyOf(1)).toMatchObject({ history: [], userText: "Hello" });
  expect(screen.queryByRole("alert")).toBeNull();
});

test("Thử lại starts a fresh conversation with its own session", async () => {
  render(<RoleplayPage />);
  type("Hello");
  await click("Gửi");
  await click("Kết thúc");
  await click("Thử lại");
  expect(screen.queryByText("Welcome!")).toBeNull();
  expect(getSessions()).toHaveLength(2);
  type("Again");
  await click("Gửi");
  expect(bodyOf(1).history).toEqual([]);
});

test("a reply that arrives after the conversation ended does not leak into the next one", async () => {
  let resolve!: (value: unknown) => void;
  (global.fetch as jest.Mock).mockReturnValueOnce(new Promise((r) => { resolve = r; }));
  render(<RoleplayPage />);
  type("Hello");
  await click("Gửi");
  await click("Kết thúc");
  await click("Thử lại");
  await act(async () => { resolve(ok(REPLY)); });
  expect(screen.queryByText("Welcome!")).toBeNull();
  expect(screen.getByRole("textbox")).toBeEnabled();
});

test("reaching the turn limit saves the whole conversation, last reply included", async () => {
  render(<RoleplayPage />);
  for (let i = 0; i < 12 && screen.queryByRole("textbox"); i++) {
    type(`message ${i}`);
    await click("Gửi");
  }
  expect(screen.getByRole("heading", { name: "Kết thúc phiên" })).toBeInTheDocument();
  const { transcript } = (saveSpeaking as jest.Mock).mock.calls[0][0];
  expect(transcript.split("\n").at(-1)).toBe("ai: Welcome!");
  expect(transcript.match(/^user:/gm)).toHaveLength((global.fetch as jest.Mock).mock.calls.length);
});
