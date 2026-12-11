/**
 * @jest-environment node
 */

import { NextRequest } from "next/server";
import { callTask } from "@/lib/ai-tasks";
import { POST } from "../grammar-exercise/route";

jest.mock("@/lib/ai-tasks", () => ({ callTask: jest.fn() }));
const mockCall = callTask as jest.MockedFunction<typeof callTask>;

const post = (body: Record<string, unknown>) =>
  POST(new NextRequest("http://localhost/api/grammar-exercise", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  mockCall.mockReset().mockResolvedValue({ text: '{"type":"fill","question":"She ___ here.","answer":"is"}', providerId: "p" } as never);
});

test("adds the CEFR level and difficulty to the prompt", async () => {
  const res = await post({ topic: "To be", subRule: "Am/is/are", level: "A1", difficulty: "hard" });
  expect(res.status).toBe(200);
  const { prompt } = mockCall.mock.calls[0][0];
  expect(prompt).toContain("CEFR A1 learner");
  expect(prompt).toContain("Difficulty: hard");
});

test("ignores unknown level and difficulty values", async () => {
  await post({ topic: "To be", subRule: "Am/is/are", level: "Z9", difficulty: "toString" });
  const { prompt } = mockCall.mock.calls[0][0];
  expect(prompt).not.toContain("CEFR");
  expect(prompt).not.toContain("Difficulty:");
});
