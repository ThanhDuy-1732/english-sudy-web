import { summarizeAiUse } from "./ai-usage";
import { track } from "./track";

// Routes may run for minutes (maxDuration 300); the learner should not be left waiting that long.
const QUICK_MS = 40_000;
const SLOW_MS = 120_000;
// Long generations and grading.
const SLOW = ["/api/generate-words", "/api/generate-batch", "/api/generate-reading", "/api/write/", "/api/exam/", "/api/speech/", "/api/speak/", "/api/grammar-generate", "/api/vocab/context", "/api/translate/image"];

/** Tells /admin what the request was for (a summary, see ai-usage.ts). Best effort: never throws, never delays the caller. */
async function logUse(url: string, init: RequestInit, path: string, res?: Response): Promise<void> {
  try {
    const body: unknown = typeof init.body === "string" ? JSON.parse(init.body) : null;
    // Only generated words are read back; other responses (some are streams) are left alone.
    const data: unknown = res?.ok && url === "/api/generate-words" ? await res.clone().json() : undefined;
    const use = summarizeAiUse(url, body, path, data);
    if (use) track("use", use.name, { ok: res?.ok ?? false, input: use.input, output: use.output });
  } catch {
    // not worth failing a lesson over
  }
}

/** fetch for AI routes: gives up after a while, and fails with a message that can be shown as is. */
export async function aiFetch(url: string, init: RequestInit, ms = SLOW.some((route) => url.startsWith(route)) ? SLOW_MS : QUICK_MS): Promise<Response> {
  const controller = new AbortController();
  let timedOut = false;
  // Left running after the response on purpose: it also covers a body that never finishes.
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, ms);
  const cancel = () => controller.abort();
  if (init.signal?.aborted) cancel();
  else init.signal?.addEventListener("abort", cancel, { once: true });
  // Read now: the learner may be on another page by the time the answer arrives.
  const path = typeof window === "undefined" ? "" : window.location.pathname;
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    void logUse(url, init, path, res);
    return res;
  } catch (error) {
    clearTimeout(timer);
    // The caller cancelled: let it see its own abort.
    if (init.signal?.aborted) throw error;
    void logUse(url, init, path);
    throw new Error(timedOut ? "Quá lâu không có phản hồi. Vui lòng thử lại." : "Không kết nối được. Kiểm tra mạng rồi thử lại.");
  }
}
