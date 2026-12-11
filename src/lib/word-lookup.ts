import { asArray } from "./safe-json";

/** "Tra từ": an English word explained for one goal (IELTS, TOEIC or everyday speech). Shared by /api/lookup and /lookup. */

export const LOOKUP_MODES = ["ielts", "toeic", "speaking"] as const;
export type LookupMode = (typeof LOOKUP_MODES)[number];
export const isLookupMode = (value: unknown): value is LookupMode =>
  typeof value === "string" && (LOOKUP_MODES as readonly string[]).includes(value);

export const MODE_INFO: Record<LookupMode, { label: string; lead: string; contexts: string[] }> = {
  ielts: {
    label: "IELTS",
    lead: "Cách dùng trong Writing Task 1, Task 2 và Speaking, kèm câu mẫu band cao.",
    contexts: ["Writing Task 1", "Writing Task 2", "Speaking"],
  },
  toeic: {
    label: "TOEIC",
    lead: "Nghĩa trong công việc, email và cuộc họp, họ từ để làm Part 5–6.",
    contexts: ["Email & thư công việc", "Họp & văn phòng", "Part 5–6 (từ loại)"],
  },
  speaking: {
    label: "Giao tiếp",
    lead: "Cách người bản xứ nói hằng ngày, cụm hay đi kèm và mức trang trọng.",
    contexts: ["Hội thoại hằng ngày", "Cụm & thành ngữ hay dùng", "Trang trọng hay thân mật"],
  },
};

export interface LookupUsage { context: string; note: string; example: string; translation: string }
export interface LookupResult {
  word: string;
  partOfSpeech: string;
  ipa: { uk?: string; us?: string };
  meaning: string;
  level?: string;
  usages: LookupUsage[];
  collocations: string[];
  /** Other forms of the word (TOEIC Part 5–6), e.g. { form: "decision", pos: "noun" }. */
  wordFamily: { form: string; pos: string }[];
  mistakes: { wrong: string; right: string; note: string }[];
  synonyms: string[];
}

export const MAX_WORD_CHARS = 60;

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
// Models sometimes repeat an item; the page keys lists by their text, so keep the first of each.
const uniq = <T,>(items: T[], key: (item: T) => string) => items.filter((x, i) => items.findIndex((y) => key(y) === key(x)) === i);
const strings = (v: unknown) => uniq(asArray<unknown>(v).map(str).filter(Boolean), (x) => x.toLowerCase());

/** Shapes a model reply into a LookupResult; null when it has no meaning or no usable example. */
export function toLookupResult(raw: unknown): LookupResult | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const ipa = (r.ipa && typeof r.ipa === "object" ? r.ipa : {}) as Record<string, unknown>;
  const usages = asArray<Record<string, unknown>>(r.usages)
    .map((u) => ({ context: str(u?.context), note: str(u?.note), example: str(u?.example), translation: str(u?.translation) }))
    .filter((u) => u.example);
  const result: LookupResult = {
    word: str(r.word),
    partOfSpeech: str(r.partOfSpeech),
    ipa: { uk: str(ipa.uk) || undefined, us: str(ipa.us) || undefined },
    meaning: str(r.meaning),
    level: str(r.level) || undefined,
    usages,
    collocations: strings(r.collocations),
    wordFamily: asArray<Record<string, unknown>>(r.wordFamily)
      .map((f) => ({ form: str(f?.form), pos: str(f?.pos) })).filter((f) => f.form),
    mistakes: asArray<Record<string, unknown>>(r.mistakes)
      .map((m) => ({ wrong: str(m?.wrong), right: str(m?.right), note: str(m?.note) })).filter((m) => m.wrong && m.right),
    synonyms: strings(r.synonyms),
  };
  result.wordFamily = uniq(result.wordFamily, (f) => `${f.form}-${f.pos}`);
  result.mistakes = uniq(result.mistakes, (m) => m.wrong);
  return result.word && result.meaning && usages.length > 0 ? result : null;
}

// --- History (this device) ---------------------------------------------------

const HISTORY_KEY = "lookupHistory";
const HISTORY_MAX = 20;
export interface LookupEntry { id: string; mode: LookupMode; result: LookupResult; at: string }

export const lookupId = (mode: LookupMode, word: string) => `${mode}:${word.trim().toLowerCase()}`;

export function getLookupHistory(): LookupEntry[] {
  if (typeof window === "undefined") return [];
  try { return asArray<LookupEntry>(JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]")); } catch { return []; }
}

export function findLookup(mode: LookupMode, word: string): LookupEntry | undefined {
  const id = lookupId(mode, word);
  return getLookupHistory().find((e) => e.id === id);
}

/** Newest first; a repeat lookup moves to the top. */
export function saveLookup(mode: LookupMode, query: string, result: LookupResult): void {
  const id = lookupId(mode, query);
  const entry: LookupEntry = { id, mode, result, at: new Date().toISOString() };
  const rest = getLookupHistory().filter((e) => e.id !== id);
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify([entry, ...rest].slice(0, HISTORY_MAX))); } catch { /* storage full */ }
}
