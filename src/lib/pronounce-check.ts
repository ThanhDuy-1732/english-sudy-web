import type { LearnLang } from "./languages";

export interface CheckedPart {
  text: string;
  ok: boolean;
}

/** Case, width and punctuation never count; zh/ja are compared character by character (no spaces between words). */
function tokens(text: string, lang: LearnLang): string[] {
  const clean = text.normalize("NFKC").toLowerCase().replace(/[\p{P}\p{S}]/gu, " ");
  if (lang === "zh" || lang === "ja") return Array.from(clean.replace(/\s+/g, ""));
  return clean.split(/\s+/).filter(Boolean);
}

/**
 * Marks each part of `target` the transcript `heard` contains. It checks what Whisper understood, not single
 * sounds or stress.
 * ponytail: order-free multiset match; switch to an LCS alignment if learners repeat words in long phrases.
 * Whisper may write zh in traditional or ja in kana where the target has kanji: those read as wrong.
 */
export function checkPronunciation(target: string, heard: string, lang: LearnLang): { parts: CheckedPart[]; allOk: boolean } {
  const left = new Map<string, number>();
  for (const token of tokens(heard, lang)) left.set(token, (left.get(token) ?? 0) + 1);
  const parts = tokens(target, lang).map((text) => {
    const count = left.get(text) ?? 0;
    if (count > 0) left.set(text, count - 1);
    return { text, ok: count > 0 };
  });
  return { parts, allOk: parts.length > 0 && parts.every((part) => part.ok) };
}
