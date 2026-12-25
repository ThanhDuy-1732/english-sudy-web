import { readStored } from "./safe-json";
import { answerTokens } from "./answer-match";
import { LANG_INFO, isLearnLang, type LearnLang } from "./languages";

// Translator languages: the learner's languages plus Vietnamese as a source/target.
export type TranslateLang = "vi" | LearnLang;

export const TRANSLATE_LANGS: TranslateLang[] = ["vi", "en", "zh", "ja", "ko"];

export const TRANSLATE_INFO: Record<
  TranslateLang,
  { label: string; native: string; short: string; voice: string; htmlLang: string }
> = {
  vi: { label: "Tiếng Việt", native: "Tiếng Việt", short: "VI", voice: "vi-VN", htmlLang: "vi" },
  en: LANG_INFO.en,
  zh: LANG_INFO.zh,
  ja: LANG_INFO.ja,
  ko: LANG_INFO.ko,
};

export function isTranslateLang(value: unknown): value is TranslateLang {
  return typeof value === "string" && (TRANSLATE_LANGS as string[]).includes(value);
}

export type Tone = "casual" | "polite" | "formal";

export const TONES: { tone: Tone; label: string }[] = [
  { tone: "casual", label: "Thân mật" },
  { tone: "polite", label: "Lịch sự" },
  { tone: "formal", label: "Trang trọng" },
];

export interface TranslationResult {
  tone: Tone;
  text: string;
  reading?: string; // IPA for English, pinyin / kana / romanization for zh, ja, ko
  note: string;
  example?: string; // only for a single word or short phrase
  exampleVi?: string;
}

export interface Translation {
  detected: TranslateLang;
  vietnamese: string;
  results: TranslationResult[];
}

const TONE_INDEX = new Map(TONES.map((entry, index) => [entry.tone, index]));

/** Keeps known tones in TONES order, at most one per tone; drops empty texts. */
export function parseTranslation(raw: unknown): Translation | null {
  if (!raw || typeof raw !== "object") return null;
  const { detected, vietnamese, results } = raw as {
    detected?: unknown;
    vietnamese?: unknown;
    results?: unknown;
  };
  if (!isTranslateLang(detected) || typeof vietnamese !== "string" || !Array.isArray(results)) {
    return null;
  }

  const byTone = new Map<Tone, TranslationResult>();
  for (const item of results) {
    if (!item || typeof item !== "object") continue;
    const { tone, text, reading, note, example, exampleVi } = item as Record<string, unknown>;
    if (typeof tone !== "string" || !TONE_INDEX.has(tone as Tone)) continue;
    if (typeof text !== "string" || text.trim() === "") continue;
    const key = tone as Tone;
    if (byTone.has(key)) continue;
    byTone.set(key, {
      tone: key,
      text: text.trim(),
      ...(typeof reading === "string" && reading.trim() !== "" ? { reading: reading.trim() } : {}),
      note: typeof note === "string" ? note : "",
      ...(typeof example === "string" && example.trim() !== "" ? { example: example.trim() } : {}),
      ...(typeof example === "string" && example.trim() !== "" && typeof exampleVi === "string" && exampleVi.trim() !== ""
        ? { exampleVi: exampleVi.trim() }
        : {}),
    });
  }

  const ordered = TONES.map(({ tone }) => byTone.get(tone)).filter(
    (result): result is TranslationResult => Boolean(result)
  );
  return ordered.length > 0 ? { detected, vietnamese, results: ordered } : null;
}

export interface TranslatePair {
  from: TranslateLang | "auto";
  to: TranslateLang;
}

export const TRANSLATE_PAIR_KEY = "translatePair";
// Source "auto": typing in the target language then gets a "same language" warning instead of a paraphrase.
const DEFAULT_PAIR: TranslatePair = { from: "auto", to: "en" };

export function getTranslatePair(): TranslatePair {
  const stored = readStored<Partial<TranslatePair> | null>(TRANSLATE_PAIR_KEY, null);
  const from = stored && (stored.from === "auto" || isTranslateLang(stored.from)) ? stored.from : DEFAULT_PAIR.from;
  const to = stored && isTranslateLang(stored.to) ? stored.to : DEFAULT_PAIR.to;
  return { from, to };
}

export function setTranslatePair(pair: TranslatePair): boolean {
  if (typeof window === "undefined") return false;
  try {
    localStorage.setItem(TRANSLATE_PAIR_KEY, JSON.stringify(pair));
    return true;
  } catch {
    return false;
  }
}

export interface HistoryEntry {
  id: string;
  from: TranslateLang | "auto";
  to: TranslateLang;
  text: string;
  translation: Translation;
  at: string;
}

export const TRANSLATION_HISTORY_KEY = "translationHistory";
const HISTORY_LIMIT = 20;

function isValidEntry(entry: unknown): entry is HistoryEntry {
  if (!entry || typeof entry !== "object") return false;
  const item = entry as HistoryEntry;
  if (typeof item.id !== "string" || typeof item.text !== "string" || item.text === "") return false;
  if (typeof item.at !== "string") return false;
  if (!(item.from === "auto" || isTranslateLang(item.from))) return false;
  if (!isTranslateLang(item.to)) return false;
  const translation = item.translation;
  if (!translation || typeof translation !== "object") return false;
  return (
    isTranslateLang(translation.detected) &&
    typeof translation.vietnamese === "string" &&
    Array.isArray(translation.results)
  );
}

export function getHistory(): HistoryEntry[] {
  return readStored<HistoryEntry[]>(TRANSLATION_HISTORY_KEY, []).filter(isValidEntry);
}

/** Newest first, keeps HISTORY_LIMIT entries, and replaces an entry with the same id or the same text + target. */
export function addHistory(entry: HistoryEntry): void {
  if (typeof window === "undefined") return;
  const list = getHistory().filter((item) => item.id !== entry.id && !(item.text === entry.text && item.to === entry.to));
  list.unshift({ ...entry });
  try {
    localStorage.setItem(TRANSLATION_HISTORY_KEY, JSON.stringify(list.slice(0, HISTORY_LIMIT)));
  } catch {
    // Storage full or blocked: the history is a convenience, not data.
  }
}

export const MAX_TRANSLATE_CHARS = 1000;

/** Longest source worth a flashcard: words for en/ko, characters for zh/ja. Longer text is too hard to review. */
const MAX_SEED = { en: 6, ko: 6, zh: 10, ja: 10 } as const;

export const isSeedable = (text: string, lang: LearnLang) => {
  const size = answerTokens(text, lang).length;
  return size > 0 && size <= MAX_SEED[lang];
};

/**
 * Text another app shared into /translate (manifest share_target). Apps put the selection in `text` or `title`
 * and often append the page link; links alone are not worth translating, so they are dropped.
 */
export function sharedText(params: URLSearchParams): string {
  const strip = (value: string | null) => (value ?? "").replace(/https?:\/\/\S+/g, "").trim();
  return strip(params.get("text")) || strip(params.get("title"));
}

const WHISPER_NAMES: Record<string, TranslateLang> = {
  vietnamese: "vi",
  english: "en",
  chinese: "zh",
  japanese: "ja",
  korean: "ko",
};

/** Whisper reports the language as an English name ("korean"); codes are accepted too. */
export function whisperLang(name: unknown): TranslateLang | null {
  if (typeof name !== "string") return null;
  const key = name.trim().toLowerCase();
  return WHISPER_NAMES[key] ?? (isTranslateLang(key) ? key : null);
}

export interface ImageLine {
  text: string;
  translation: string;
  /** Reading of the translation (pinyin, kana, romanization) when the target is zh/ja/ko. */
  reading?: string;
}

export interface ImageTranslation {
  detected: TranslateLang | null;
  lines: ImageLine[];
}

/** Keeps lines that have both the original and the translation; null when none remain. */
export function parseImageTranslation(raw: unknown): ImageTranslation | null {
  if (!raw || typeof raw !== "object") return null;
  const { detected, lines } = raw as { detected?: unknown; lines?: unknown };
  if (!Array.isArray(lines)) return null;
  const kept: ImageLine[] = [];
  for (const item of lines) {
    if (!item || typeof item !== "object") continue;
    const { text, translation, reading } = item as Record<string, unknown>;
    if (typeof text !== "string" || typeof translation !== "string") continue;
    if (!text.trim() || !translation.trim()) continue;
    kept.push({
      text: text.trim(),
      translation: translation.trim(),
      ...(typeof reading === "string" && reading.trim() ? { reading: reading.trim() } : {}),
    });
  }
  return kept.length > 0 ? { detected: isTranslateLang(detected) ? detected : null, lines: kept } : null;
}

export interface ConversationPair {
  me: TranslateLang;
  them: TranslateLang;
}

export const CONVERSATION_PAIR_KEY = "conversationPair";

export function getConversationPair(): ConversationPair {
  const stored = readStored<Partial<ConversationPair> | null>(CONVERSATION_PAIR_KEY, null);
  const me = stored && isTranslateLang(stored.me) ? stored.me : "vi";
  const them = stored && isTranslateLang(stored.them) && stored.them !== me ? stored.them : me === "en" ? "vi" : "en";
  return { me, them };
}

export function setConversationPair(pair: ConversationPair): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CONVERSATION_PAIR_KEY, JSON.stringify(pair));
  } catch {
    // Storage full or blocked: the pair is only a convenience.
  }
}
