/**
 * @jest-environment node
 */

import { NextRequest } from "next/server";
import { callTask } from "@/lib/ai-tasks";
import { POST } from "../pronounce/route";

jest.mock("@/lib/ai-tasks", () => ({ callTask: jest.fn() }));
const mockCallTask = callTask as jest.MockedFunction<typeof callTask>;

const post = (body: Record<string, unknown>) =>
  POST(new NextRequest("http://localhost/api/pronounce", { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }));

beforeEach(() => mockCallTask.mockReset());

test("tiếng Anh trả IPA Anh Anh và Anh Mỹ", async () => {
  mockCallTask.mockResolvedValue({ text: '{"uk": "/ˈʃedjuːl/", "us": "/ˈskedʒuːl/"}', providerId: "groq" });
  const res = await post({ text: "schedule", lang: "en" });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ uk: "/ˈʃedjuːl/", us: "/ˈskedʒuːl/" });
});

test("tiếng Trung chỉ trả reading", async () => {
  mockCallTask.mockResolvedValue({ text: '{"reading": "nǐ hǎo", "uk": "x"}', providerId: "groq" });
  const res = await post({ text: "你好", lang: "zh" });
  expect(await res.json()).toEqual({ reading: "nǐ hǎo" });
});

test("chặn đầu vào sai, AI trả rỗng thì 503", async () => {
  expect((await post({ text: "", lang: "en" })).status).toBe(400);
  expect((await post({ text: "a".repeat(201), lang: "en" })).status).toBe(400);
  expect((await post({ text: "hi", lang: "vi" })).status).toBe(400);
  mockCallTask.mockResolvedValue({ text: "{}", providerId: "groq" });
  expect((await post({ text: "hi", lang: "en" })).status).toBe(503);
  expect(mockCallTask).toHaveBeenCalledTimes(1);
});
