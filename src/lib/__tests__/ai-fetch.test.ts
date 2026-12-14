import { aiFetch } from "../ai-fetch";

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
});

test("a network failure reads in Vietnamese", async () => {
  global.fetch = jest.fn().mockRejectedValue(new TypeError("Failed to fetch")) as unknown as typeof fetch;
  await expect(aiFetch("/api/lookup", {})).rejects.toThrow("Không kết nối được");
});
