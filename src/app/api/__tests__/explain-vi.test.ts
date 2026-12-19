/** @jest-environment node */
import { NextRequest } from "next/server";
import { EXPLAIN_VI } from "@/lib/explain-vi";
import { STATIC_GRAMMAR_TOPICS } from "@/lib/grammar-data";

jest.mock("@/lib/ai-tasks", () => ({ callTask: jest.fn(), streamTask: jest.fn() }));
const { callTask, streamTask } = jest.requireMock("@/lib/ai-tasks");

const scenario = { aiRole: "clerk", userRole: "guest", goal: "check in" };
const open = { question: "Q", userAnswer: "a", correctAnswer: "b" };

// Every answer to "why is this wrong" reaches a Vietnamese learner, so every such prompt must ask for Vietnamese.
test.each([
  ["write/grade", { kind: "ielts_task2", prompt: "P", content: "He go to school." }],
  ["speech/grade", { task: { prompt: "P" }, transcript: "He go to school.", durationSec: 5 }],
  ["speak/roleplay", { scenario, history: [], userText: "I has a booking" }],
  ["exam/explain", open],
  ["exam/grade-open", open],
  ["exam/generate-item", { kind: "TOEIC", part: "RC5", level: 3 }],
  ["exam/generate-item", { kind: "IELTS", part: "READ_P1", level: 3 }],
  ["grammar-generate", { request: "present simple" }],
])("%s asks the AI to explain in Vietnamese", async (route, body) => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  callTask.mockReset().mockRejectedValue(new Error("stop after the prompt"));
  streamTask.mockReset().mockRejectedValue(new Error("stop after the prompt"));
  const { POST } = await import(`../${route}/route`);
  const res = await POST(new NextRequest(`http://localhost/api/${route}`, { method: "POST", body: JSON.stringify(body) })).catch(() => null);
  await res?.text().catch(() => {}); // the grading routes call the AI while streaming
  const call = [...callTask.mock.calls, ...streamTask.mock.calls][0];
  expect(call[0].prompt).toContain(EXPLAIN_VI);
});

test("built-in grammar rules are explained in Vietnamese, with English examples", () => {
  for (const rule of STATIC_GRAMMAR_TOPICS.flatMap((topic) => topic.rules)) {
    expect(rule.explanation).toMatch(/[ăâđêôơưàáảãạèéẻẽẹìíỉĩịòóỏõọùúủũụ]/);
    expect(rule.examples.join(" ")).not.toMatch(/[ăâđêôơư]/);
  }
});
