import { sendGAEvent } from "@next/third-parties/google";
import { finishSession, startSession } from "../sessions";
import { track } from "../analytics";

jest.mock("@next/third-parties/google", () => ({ sendGAEvent: jest.fn() }));

const env = process.env as Record<string, string | undefined>;
const sent = sendGAEvent as jest.Mock;

beforeEach(() => {
  localStorage.clear();
  env.NODE_ENV = "production";
  env.NEXT_PUBLIC_GA_ID = "G-TEST";
});
afterEach(() => {
  env.NODE_ENV = "test";
  delete env.NEXT_PUBLIC_GA_ID;
});

test("sends nothing without a GA id or outside production", () => {
  delete env.NEXT_PUBLIC_GA_ID;
  track("writing_submit");
  env.NEXT_PUBLIC_GA_ID = "G-TEST";
  env.NODE_ENV = "development";
  track("writing_submit");
  expect(sent).not.toHaveBeenCalled();
});

test("a finished exam sends the session and its score, once", () => {
  const id = startSession("exam", { part: "RC5" });
  finishSession(id, { totalItems: 8, correctItems: 6 });
  finishSession(id, { totalItems: 8, correctItems: 6 });
  expect(sent.mock.calls).toEqual([
    ["event", "study_session_complete", { activity: "exam", duration_seconds: 0, total_items: 8, correct_items: 6 }],
    ["event", "exam_submit", { exam: "RC5", score: 75, total_items: 8, correct_items: 6 }],
  ]);
});

test("an exam left without a result is not a submit", () => {
  finishSession(startSession("exam", { mode: "mock" }));
  expect(sent.mock.calls.map((call) => call[1])).toEqual(["study_session_complete"]);
});

test("speaking and writing sessions send their own event", () => {
  finishSession(startSession("speaking", { mode: "ielts", part: "p2" }));
  finishSession(startSession("writing", { taskId: "custom" }));
  expect(sent).toHaveBeenCalledWith("event", "speaking_attempt", { mode: "ielts" });
  expect(sent).toHaveBeenCalledWith("event", "writing_submit", { task_id: "custom" });
});
