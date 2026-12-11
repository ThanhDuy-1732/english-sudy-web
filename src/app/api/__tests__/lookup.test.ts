/**
 * @jest-environment node
 */

import { NextRequest } from "next/server";
import { callTask } from "@/lib/ai-tasks";
import { POST } from "../lookup/route";

jest.mock("@/lib/ai-tasks", () => ({ callTask: jest.fn() }));
const mockCall = callTask as jest.MockedFunction<typeof callTask>;

const post = (body: Record<string, unknown>) =>
  POST(new NextRequest("http://localhost/api/lookup", { method: "POST", body: JSON.stringify(body) }));

const REPLY = {
  word: "decide", partOfSpeech: "verb", ipa: { uk: "/dɪˈsaɪd/", us: "/dɪˈsaɪd/" }, meaning: "quyết định", level: "A2",
  usages: [{ context: "Email", note: "Dùng trong thư", example: "We decided to postpone the meeting.", translation: "Chúng tôi quyết định hoãn họp." }],
  collocations: ["decide on"], wordFamily: [{ form: "decision", pos: "noun" }], mistakes: [], synonyms: ["choose"],
};

beforeEach(() => mockCall.mockReset().mockResolvedValue({ text: JSON.stringify(REPLY), providerId: "p" } as never));

test.each([
  ["ielts", "Writing Task 2"],
  ["toeic", "Part 5–6"],
  ["speaking", "Hội thoại hằng ngày"],
])("%s mode asks for its own contexts and returns IPA with examples", async (mode, context) => {
  const res = await post({ word: "decide", mode });
  expect(res.status).toBe(200);
  expect(mockCall.mock.calls[0][0].prompt).toContain(context);
  await expect(res.json()).resolves.toMatchObject({ ipa: { uk: "/dɪˈsaɪd/" }, usages: [{ example: "We decided to postpone the meeting." }] });
});

test("rejects a missing word, a long word and an unknown mode", async () => {
  expect((await post({ word: " ", mode: "ielts" })).status).toBe(400);
  expect((await post({ word: "x".repeat(61), mode: "ielts" })).status).toBe(400);
  expect((await post({ word: "decide", mode: "toString" })).status).toBe(400);
  expect(mockCall).not.toHaveBeenCalled();
});

test("503 when the reply has no usable example", async () => {
  mockCall.mockResolvedValue({ text: JSON.stringify({ ...REPLY, usages: [{ example: "" }] }), providerId: "p" } as never);
  expect((await post({ word: "decide", mode: "toeic" })).status).toBe(503);
});
