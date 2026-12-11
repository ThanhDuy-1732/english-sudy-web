import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { WordJobProvider, useWordJob } from "../WordJobContext";
import { getBank } from "@/lib/word-bank";
import { getJob } from "@/lib/word-job";

const fetchWithProvider = jest.fn();
jest.mock("@/lib/useApiFetch", () => ({ useApiFetch: () => ({ fetchWithProvider }) }));

const WORDS = Array.from({ length: 20 }, (_, i) => ({ word: `word${i}`, meaning: `nghĩa ${i}` }));

// Started from a click, as in the app: a job started during mount would look like one left over from a reload.
function Start() {
  const { startJob } = useWordJob();
  return <button onClick={() => startJob("TOEIC", 20, ["en"], "B2")}>start</button>;
}

beforeEach(() => {
  localStorage.clear();
  fetchWithProvider.mockReset().mockResolvedValue({ ok: true, json: async () => WORDS, headers: new Headers() });
});

test("a job for a CEFR level asks for that level, tags its words, and counts only them", async () => {
  localStorage.setItem("wordBank", JSON.stringify([{ word: "old", meaning: "", topic: "TOEIC", createdAt: "2026-11-01T00:00:00.000Z" }]));
  await act(async () => {
    render(<WordJobProvider><Start /></WordJobProvider>);
  });
  fireEvent.click(screen.getByRole("button", { name: "start" }));
  await waitFor(() => expect(getJob()?.status).toBe("done"));
  expect(getJob()?.level).toBe("B2");
  expect(fetchWithProvider.mock.calls[0][1]).toMatchObject({ topic: "TOEIC", level: "B2" });
  expect(getBank().filter((w) => w.level === "B2")).toHaveLength(20);
  // One batch was enough: the level-less "old" word did not count toward the 20.
  expect(fetchWithProvider).toHaveBeenCalledTimes(1);
});
