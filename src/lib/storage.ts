import { recordDeletion } from "./deletions";
import { langOf, type LearnLang } from "./languages";
import type { CefrLevel } from "./cefr";
export interface LearnedWord {
  word: string;
  meaning: string;
  example: string;
  topic: string;
  learnedAt: string;
  updatedAt?: string;
  nextReviewAt?: string;
  reviewInterval?: number;
  mastery?: number;
  synonyms?: string[];
  antonyms?: string[];
  // Language of the word; missing means English (words saved before multi-language)
  lang?: LearnLang;
  reading?: string;            // IPA for en, pinyin / kana / romanization for zh, ja, ko
  conceptId?: string;          // same meaning in other languages, generated together
  level?: CefrLevel;           // CEFR level, when the word came with one (a level picked on "/", or "Tra từ")
  // FSRS memory state (src/lib/srs.ts)
  stability?: number;          // days until recall drops to 90%
  difficulty?: number;         // 1–10
  lastReviewedAt?: string;     // ISO
  // Legacy SM-2 fields, read once to convert old cards to FSRS
  easiness?: number;
  repetitions?: number;
}

/** Set updatedAt to now on a word object (use on every user-initiated mutation). */
export function touch<T extends { updatedAt?: string }>(obj: T): T {
  return { ...obj, updatedAt: new Date().toISOString() };
}

const KEY = "learnedWords";

export function getLearnedWords(): LearnedWord[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LearnedWord[]) : [];
  } catch {
    return [];
  }
}

/** Identity of a saved or bank word: the same characters in two languages (学生 zh / ja) are different words. */
export function wordKey(lang: LearnLang, word: string): string {
  return `${lang}:${word.trim().toLowerCase()}`;
}

export function saveLearnedWord(entry: LearnedWord): boolean {
  const words = getLearnedWords();
  const key = wordKey(langOf(entry), entry.word);
  if (words.some((w) => wordKey(langOf(w), w.word) === key)) return false;

  const withDefaults: LearnedWord = touch({
    reviewInterval: 1,
    mastery: 0,
    nextReviewAt: new Date(Date.now() + 86400000).toISOString(),
    ...entry,
  });
  localStorage.setItem(KEY, JSON.stringify([...words, withDefaults]));
  return true;
}

/** Merges `patch` into a saved word (e.g. a transcription fetched later); false when the word is gone. */
export function updateLearnedWord(lang: LearnLang, word: string, patch: Partial<LearnedWord>): boolean {
  const words = getLearnedWords();
  const key = wordKey(lang, word);
  const index = words.findIndex((w) => wordKey(langOf(w), w.word) === key);
  if (index < 0) return false;
  words[index] = touch({ ...words[index], ...patch });
  localStorage.setItem(KEY, JSON.stringify(words));
  return true;
}

export function deleteLearnedWord(word: string, lang: LearnLang = "en"): void {
  // Same key as saveLearnedWord: case and surrounding spaces don't make a different word.
  const key = wordKey(lang, word);
  const words = getLearnedWords().filter((entry) => wordKey(langOf(entry), entry.word) !== key);
  localStorage.setItem(KEY, JSON.stringify(words));
  recordDeletion(KEY, key);
}

/**
 * Records a review with FSRS. quality: 0 = Quên, 3 = Khó, 4 = Được, 5 = Dễ.
 * Cards scheduled by the old SM-2 code are converted on their first FSRS review.
 */
export function reviewWord(word: string, quality: 0 | 3 | 4 | 5, now = new Date(), lang: LearnLang = "en"): void {
  // Lazy import keeps storage.ts free of a circular import with srs.ts (which imports the LearnedWord type).
  const { fsrs, fsrsStateOf, stabilityToMastery } = require("./srs") as typeof import("./srs");
  const key = wordKey(lang, word);
  const words = getLearnedWords().map((w) => {
    if (wordKey(langOf(w), w.word) !== key) return w;
    const next = fsrs(fsrsStateOf(w), quality, now);
    return touch({
      ...w,
      stability: next.stability,
      difficulty: next.difficulty,
      lastReviewedAt: next.lastReviewedAt,
      reviewInterval: next.intervalDays,
      nextReviewAt: next.nextReviewAt,
      mastery: stabilityToMastery(next.stability),
    });
  });
  localStorage.setItem(KEY, JSON.stringify(words));
}

/** Due words, in every language unless `langs` narrows it. */
export function getWordsForReview(langs?: LearnLang[]): LearnedWord[] {
  const now = new Date().toISOString();
  return getLearnedWords().filter((w) => (w.nextReviewAt ?? now) <= now && (!langs || langs.includes(langOf(w))));
}
