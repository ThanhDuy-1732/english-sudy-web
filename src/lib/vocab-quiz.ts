import { answersMatch } from "./answer-match";
import { LEARN_LANGS, langOf, type LearnLang } from "./languages";
import type { LearnedWord } from "./storage";

export interface MCQQuestion { type: "mcq"; word: string; meaning: string; options: string[]; answer: string }

/** A quiz runs in one language: questions and distractors all come from that language's saved words. */
export function quizWords(words: LearnedWord[], lang: LearnLang = "en"): LearnedWord[] {
  return words.filter((w) => langOf(w) === lang);
}

/** Learning languages with enough saved words (4: one answer and three distractors) to run a quiz, in app order. */
export function quizLanguages(words: LearnedWord[], learning: LearnLang[]): LearnLang[] {
  return LEARN_LANGS.filter((lang) => learning.includes(lang) && quizWords(words, lang).length >= 4);
}

/** Meaning question with up to 3 distractors; each option appears once, so a word sharing the answer's meaning can't be a second right answer. */
export function buildMCQ(word: LearnedWord, allWords: LearnedWord[]): MCQQuestion {
  const seen = new Set([word.meaning]);
  const distractors: string[] = [];
  for (const w of [...allWords].sort(() => Math.random() - 0.5)) {
    if (w.word === word.word || !w.meaning || seen.has(w.meaning)) continue;
    seen.add(w.meaning);
    distractors.push(w.meaning);
    if (distractors.length === 3) break;
  }
  const options = [...distractors, word.meaning].sort(() => Math.random() - 0.5);
  return { type: "mcq", word: word.word, meaning: word.meaning, options, answer: word.meaning };
}

export type QuizKind = "meaning" | "listen" | "recall";
export interface QuickQuestion { kind: QuizKind; word: LearnedWord; options: string[] }

const KINDS: QuizKind[] = ["meaning", "listen", "recall"];

/** Words for one round: due ones first, then the hardest to remember (FSRS difficulty, then mastery); ties are random. */
export function pickWords(words: LearnedWord[], now = new Date(), count = 10): LearnedWord[] {
  const nowIso = now.toISOString();
  const isDue = (w: LearnedWord) => Number((w.nextReviewAt ?? nowIso) <= nowIso);
  return words
    .filter((w) => w.meaning)
    .sort(() => Math.random() - 0.5)
    .sort((a, b) => isDue(b) - isDue(a) || (b.difficulty ?? 5) - (a.difficulty ?? 5) || (a.mastery ?? 0) - (b.mastery ?? 0))
    .slice(0, count);
}

/** Kinds take turns; `allWords` supplies the wrong options. A device that can't read aloud gets recall instead of listening. */
export function buildRound(words: LearnedWord[], allWords: LearnedWord[], canSpeak: boolean): QuickQuestion[] {
  return words.map((word, i) => {
    const kind = KINDS[i % KINDS.length] === "listen" && !canSpeak ? "recall" : KINDS[i % KINDS.length];
    return { kind, word, options: kind === "meaning" ? buildMCQ(word, allWords).options : [] };
  });
}

/** Choosing matches the meaning; typing matches the word. From a meaning alone, any saved word with that meaning counts. */
export function isCorrect(question: QuickQuestion, answer: string, allWords: LearnedWord[], lang: LearnLang): boolean {
  const { kind, word } = question;
  if (kind === "meaning") return answer === word.meaning;
  const accepted = kind === "recall" ? [word, ...allWords.filter((w) => w.meaning === word.meaning)] : [word];
  return accepted.some((w) => answersMatch(answer, w.word, lang, w.reading));
}
