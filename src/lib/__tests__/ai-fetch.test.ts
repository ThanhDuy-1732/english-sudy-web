import { aiFetch } from "../ai-fetch";
import { track } from "../track";

jest.mock("../track", () => ({ track: jest.fn() }));
beforeEach(() => (track as jest.Mock).mockClear());

const hang = () => jest.fn((_url: string, init: RequestInit) => new Promise((_, reject) => init.signal!.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })))));

afterEach(() => jest.useRealTimers());

test("gives up with a Vietnamese message when the server never answers", async () => {
  jest.useFakeTimers();
  global.fetch = hang() as unknown as typeof fetch;
  const request = aiFetch("/api/lookup", {}, 40_000);
  const outcome = expect(request).rejects.toThrow("Quá lâu");
  jest.advanceTimersByTime(40_000);
  await outcome;
});

test("the caller's own cancel stays an AbortError", async () => {
  global.fetch = hang() as unknown as typeof fetch;
  const controller = new AbortController();
  const request = aiFetch("/api/lookup", { signal: controller.signal });
  controller.abort();
  await expect(request).rejects.toMatchObject({ name: "AbortError" });
  expect(track).not.toHaveBeenCalled();
});

test("a network failure reads in Vietnamese", async () => {
  global.fetch = jest.fn().mockRejectedValue(new TypeError("Failed to fetch")) as unknown as typeof fetch;
  await expect(aiFetch("/api/lookup", {})).rejects.toThrow("Không kết nối được");
});

test("logs a summary and leaves the response readable", async () => {
  const words = [{ word: "harvest" }];
  const res = { ok: true, clone: () => ({ json: async () => words }), json: async () => words };
  global.fetch = jest.fn().mockResolvedValue(res) as unknown as typeof fetch;
  expect(await (await aiFetch("/api/generate-words", { body: JSON.stringify({ topic: "Random" }) })).json()).toEqual(words);
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(track).toHaveBeenCalledWith("use", "words-random", { ok: true, input: "", output: "harvest" });
});
