import { recordDeletion } from "./deletions";
import { asArray } from "./safe-json";
import type { LearnLang } from "./languages";
import { fsrs, type FsrsState, type Quality } from "./srs";

/**
 * Sentences kept for spaced repetition: grammar examples ("+ Ôn tập"; back = the rule it shows) and
 * corrections from roleplay and writing ("Lưu để ôn"; front = the wrong sentence, back = `ruleName`, the fixed one). Scheduled with the same FSRS as words.
 * Stored as a list of records with `id` and `updatedAt`, so backup/sync merge them item by item.
 */
export interface SentenceCard {
  id: string;
  sentence: string;
  topicId: string;
  topicName: string;
  ruleId: string;
  ruleName: string;
  formula: string;
  explanation: string;
  lang?: LearnLang;            // missing = English
  createdAt: string;
  updatedAt: string;
  nextReviewAt: string;
  stability?: number;
  difficulty?: number;
  lastReviewedAt?: string;
}

export type SentenceSource = Pick<SentenceCard, "sentence" | "topicId" | "topicName" | "ruleId" | "ruleName" | "formula" | "explanation" | "lang">;

const CORRECTION = "correction";

export interface Correction { original: string; fixed: string; note: string }

/** Card for a sentence the learner got wrong and its fix. */
export function correctionSource(topicId: string, topicName: string, c: Correction, lang: LearnLang = "en"): SentenceSource {
  return {
    sentence: c.original, topicId, topicName, ruleId: CORRECTION, ruleName: c.fixed, formula: "", explanation: c.note,
    ...(lang === "en" ? {} : { lang }),
  };
}

export const isCorrection = (card: Pick<SentenceCard, "ruleId">) => card.ruleId === CORRECTION;

const KEY = "sentenceCards";
const DAY_MS = 86_400_000;

export const sentenceCardId = (topicId: string, ruleId: string, sentence: string) =>
  `${topicId}/${ruleId}/${sentence.trim()}`;

export function getSentenceCards(): SentenceCard[] {
  if (typeof window === "undefined") return [];
  try { return asArray<SentenceCard>(JSON.parse(localStorage.getItem(KEY) ?? "[]")); } catch { return []; }
}

const write = (cards: SentenceCard[]) => localStorage.setItem(KEY, JSON.stringify(cards));

export function hasSentenceCard(id: string): boolean {
  return getSentenceCards().some((c) => c.id === id);
}

/** Adds the sentence (first review tomorrow, like a new word); no-op if it is already in the deck. */
export function addSentenceCard(source: SentenceSource, now = new Date()): SentenceCard {
  const id = sentenceCardId(source.topicId, source.ruleId, source.sentence);
  const existing = getSentenceCards().find((c) => c.id === id);
  if (existing) return existing;
  const at = now.toISOString();
  const card: SentenceCard = {
    ...source, sentence: source.sentence.trim(), id, createdAt: at, updatedAt: at,
    nextReviewAt: new Date(now.getTime() + DAY_MS).toISOString(),
  };
  write([...getSentenceCards(), card]);
  recordDeletion(KEY, id, false);
  return card;
}

export function removeSentenceCard(id: string): void {
  write(getSentenceCards().filter((c) => c.id !== id));
  recordDeletion(KEY, id);
}

export function getDueSentenceCards(now = new Date()): SentenceCard[] {
  const at = now.toISOString();
  return getSentenceCards().filter((c) => c.nextReviewAt <= at);
}

/** Records a review. quality: 0 = Quên, 3 = Khó, 4 = Được, 5 = Dễ. */
export function reviewSentenceCard(id: string, quality: Quality, now = new Date()): void {
  write(getSentenceCards().map((c) => {
    if (c.id !== id) return c;
    const prev: FsrsState | undefined =
      c.stability !== undefined && c.difficulty !== undefined && c.lastReviewedAt
        ? { stability: c.stability, difficulty: c.difficulty, lastReviewedAt: c.lastReviewedAt }
        : undefined;
    const next = fsrs(prev, quality, now);
    return {
      ...c,
      stability: next.stability,
      difficulty: next.difficulty,
      lastReviewedAt: next.lastReviewedAt,
      nextReviewAt: next.nextReviewAt,
      updatedAt: now.toISOString(),
    };
  }));
}
